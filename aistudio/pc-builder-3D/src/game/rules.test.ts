import test from 'node:test';
import assert from 'node:assert/strict';
import { HARDWARE_CATALOG } from './catalog';
import {
  attemptInstallHeldPart,
  createInitialWorkshopState,
  pickItemFromBox,
  planNextAutoplayAction,
  removeInstalledSlot,
  runPowerTest,
  startNextOrderState,
} from './rules';

test('catalog contains a wide variety of components across all 7 categories', () => {
  assert.ok(HARDWARE_CATALOG.length >= 35, 'should have >= 35 components');
  const categories = new Set(HARDWARE_CATALOG.map((p) => p.category));
  assert.equal(categories.size, 7);
});

test('wrong CPU socket breaks pins, deducts penalty, and issues spare if required', () => {
  let state = createInitialWorkshopState(1); // Order 1 needs mb_h610 (LGA1700)
  state = { ...state, score: 500 };

  const mbItem = state.boxItems.find((b) => b.partId === 'mb_h610')!;
  state = pickItemFromBox(state, mbItem.instanceId).state;
  const mbRes = attemptInstallHeldPart(state, 'motherboard');
  assert.equal(mbRes.result.ok, true);
  state = mbRes.state;

  // Inject an AM4 CPU into box for test determinism
  const wrongCpu = {
    instanceId: 'test_am4_cpu',
    partId: 'cpu_r5_5600x',
    category: 'cpu' as const,
    broken: false,
    installedSlot: null,
    messPose: { x: 0, y: 0.05, z: 0, rx: 0, ry: 0, rz: 0 },
  };
  state = { ...state, boxItems: [...state.boxItems, wrongCpu] };
  state = pickItemFromBox(state, wrongCpu.instanceId).state;

  const scoreBefore = state.score;
  const res = attemptInstallHeldPart(state, 'cpu');
  assert.equal(res.result.ok, false);
  assert.ok(res.result.breakage);
  assert.equal(res.result.breakage!.penalty, 150);
  assert.equal(res.state.score, scoreBefore - 150);
  assert.equal(res.state.brokenCount, 1);
  assert.equal(res.state.installed.cpu, null);
});

test('wrong DDR generation cracks RAM stick and applies penalty', () => {
  let state = createInitialWorkshopState(1); // LGA1700 DDR4 board
  state = { ...state, score: 500 };

  const mbItem = state.boxItems.find((b) => b.partId === 'mb_h610')!;
  state = pickItemFromBox(state, mbItem.instanceId).state;
  state = attemptInstallHeldPart(state, 'motherboard').state;

  const ddr5Stick = {
    instanceId: 'test_ddr5',
    partId: 'ram_ddr5_16_crucial',
    category: 'ram' as const,
    broken: false,
    installedSlot: null,
    messPose: { x: 0, y: 0.05, z: 0, rx: 0, ry: 0, rz: 0 },
  };
  state = { ...state, boxItems: [...state.boxItems, ddr5Stick] };
  state = pickItemFromBox(state, ddr5Stick.instanceId).state;

  const res = attemptInstallHeldPart(state, 'ram1');
  assert.equal(res.result.ok, false);
  assert.equal(res.result.breakage?.penalty, 120);
  assert.equal(res.state.brokenCount, 1);
});

test('jamming GPU into PSU slot breaks component with penalty', () => {
  let state = createInitialWorkshopState(1);
  state = { ...state, score: 400 };
  const gpuItem = state.boxItems.find((b) => b.category === 'gpu')!;
  state = pickItemFromBox(state, gpuItem.instanceId).state;
  const res = attemptInstallHeldPart(state, 'psu');
  assert.equal(res.result.ok, false);
  assert.equal(res.result.breakage?.penalty, 110);
});

test('autoplay planner completes an entire order from empty case to POST success and next order', () => {
  let state = createInitialWorkshopState(2); // Order 2 has 2x RAM sticks

  let steps = 0;
  let completed = false;
  while (steps < 25) {
    steps++;
    const action = planNextAutoplayAction(state);
    assert.ok(action, 'planner must return an action');

    if (action.type === 'remove_wrong' && action.slot) {
      state = removeInstalledSlot(state, action.slot).state;
      state = { ...state, heldInstanceId: null };
    } else if (action.type === 'pick_and_install' && action.instanceId && action.slot) {
      const picked = pickItemFromBox(state, action.instanceId);
      assert.equal(picked.ok, true);
      const installed = attemptInstallHeldPart(picked.state, action.slot);
      assert.equal(installed.result.ok, true);
      assert.equal(installed.result.matchesOrder, true);
      state = installed.state;
    } else if (action.type === 'power_test') {
      const tested = runPowerTest(state);
      assert.equal(tested.post.success, true);
      assert.equal(tested.post.orderMatched, true);
      assert.ok(tested.completion);
      assert.equal(tested.completion!.zeroDamageBonus, 250);
      assert.ok(tested.state.score >= 1500);
      state = tested.state;
      completed = true;
      break;
    }
  }

  assert.equal(completed, true, 'autoplay should complete order 2 cleanly');
  const next = startNextOrderState(state);
  assert.equal(next.order.orderNumber, 3);
  assert.equal(next.installed.motherboard, null);
  assert.equal(next.score, state.score);
});

test('powering on with underpowered PSU triggers overload failure and penalty', () => {
  let state = createInitialWorkshopState(5); // Order 5: 7950X3D + RTX 4090
  state = { ...state, score: 1000 };

  // Install all required parts except use 450W PSU
  const installById = (partId: string, slot: keyof typeof state.installed) => {
    let item = state.boxItems.find(
      (b) => b.partId === partId && !b.broken && !b.installedSlot
    );
    if (!item) {
      item = {
        instanceId: `force_${slot}_${partId}`,
        partId,
        category: slot === 'ram1' || slot === 'ram2' ? 'ram' : slot,
        broken: false,
        installedSlot: null,
        messPose: { x: 0, y: 0.05, z: 0, rx: 0, ry: 0, rz: 0 },
      };
      state = { ...state, boxItems: [...state.boxItems, item] };
    }
    state = pickItemFromBox(state, item.instanceId).state;
    const res = attemptInstallHeldPart(state, slot);
    assert.equal(res.result.ok, true, res.result.message);
    state = res.state;
  };

  const r = state.order.requirements;
  installById(r.motherboardId, 'motherboard');
  installById(r.cpuId, 'cpu');
  installById(r.ramId, 'ram1');
  installById(r.ramId, 'ram2');
  installById(r.ssdId, 'ssd');
  installById(r.coolerId, 'cooler');
  installById(r.gpuId, 'gpu');
  installById('psu_450', 'psu');

  const tested = runPowerTest(state);
  assert.equal(tested.post.success, false);
  assert.equal(tested.post.criticalFailure, 'psu_overload');
  assert.equal(tested.post.penalty, 200);
});
