import test from 'node:test';
import assert from 'node:assert/strict';
import { DeskPhysicsWorld } from './physics';
import { DESK_TOP_Y } from './deskCatalog';

test('props stay stably resting on the desk without falling through', () => {
  const sim = new DeskPhysicsWorld();
  for (let i = 0; i < 60; i++) {
    sim.step(1 / 60);
  }
  const mug = sim.getTransform('mug');
  assert.ok(mug);
  assert.ok(mug.y >= DESK_TOP_Y - 0.02, `Expected mug on desk, got y=${mug.y}`);
  assert.equal(sim.isPropOffDesk('mug'), false);
});

test('throwing an item off the desk drops it onto the floor and reset restores it', () => {
  const sim = new DeskPhysicsWorld();
  sim.throwOffDesk('mug', 0, 1);
  for (let i = 0; i < 150; i++) {
    sim.step(1 / 60);
  }
  const fallen = sim.getTransform('mug');
  assert.ok(fallen);
  assert.equal(sim.isPropOffDesk('mug'), true);
  assert.ok(fallen.y < DESK_TOP_Y - 0.25, `Expected mug on floor, got y=${fallen.y}`);

  sim.resetProp('mug');
  for (let i = 0; i < 30; i++) {
    sim.step(1 / 60);
  }
  assert.equal(sim.isPropOffDesk('mug'), false);
});

test('tossing an item into the trash bin moves it toward the trash bin X coordinate', () => {
  const sim = new DeskPhysicsWorld();
  sim.tossIntoTrash('soda');
  for (let i = 0; i < 120; i++) {
    sim.step(1 / 60);
  }
  const pos = sim.getTransform('soda');
  assert.ok(pos);
  assert.ok(pos.x < -0.7, `Expected soda near trash bin on left (x < -0.7), got x=${pos.x}`);
  assert.equal(sim.isPropOffDesk('soda'), true);
});
