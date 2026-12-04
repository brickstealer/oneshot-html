import {
  getPartById,
  HardwarePart,
  PartCategory,
  SLOT_LABELS,
  SlotId,
} from './catalog';
import {
  BoxItem,
  BuildOrder,
  createReplacementBoxItem,
  generateBoxInventory,
  generateOrder,
} from './orders';

export type InstalledMap = Record<SlotId, string | null>; // slot -> instanceId

export interface BreakageEvent {
  reason: string;
  penalty: number;
  brokenInstanceId: string;
  replacementAdded: boolean;
}

export interface InstallResult {
  ok: boolean;
  message: string;
  pointsDelta: number;
  breakage?: BreakageEvent;
  matchesOrder?: boolean;
}

export interface PostDiagnosticResult {
  success: boolean;
  orderMatched: boolean;
  headline: string;
  details: string[];
  criticalFailure?: 'no_power' | 'psu_overload' | 'overheat' | 'missing_part';
  penalty: number;
  estimatedDrawW: number;
  psuWattage: number;
}

export interface OrderCompletionSummary {
  orderNumber: number;
  orderTitle: string;
  baseReward: number;
  zeroDamageBonus: number;
  streakBonus: number;
  orderPenalties: number;
  netEarned: number;
  totalScore: number;
  streak: number;
}

export interface WorkshopState {
  order: BuildOrder;
  boxItems: BoxItem[];
  installed: InstalledMap;
  heldInstanceId: string | null;
  score: number;
  streak: number;
  completedOrders: number;
  brokenCount: number;
  orderPenalties: number;
  orderBrokenCount: number;
  poweredOn: boolean;
  lastPost: PostDiagnosticResult | null;
  spareSerial: number;
}

export function createEmptyInstalled(): InstalledMap {
  return {
    motherboard: null,
    cpu: null,
    ram1: null,
    ram2: null,
    gpu: null,
    cooler: null,
    ssd: null,
    psu: null,
  };
}

export function createInitialWorkshopState(orderNumber = 1): WorkshopState {
  const order = generateOrder(orderNumber);
  return {
    order,
    boxItems: generateBoxInventory(order),
    installed: createEmptyInstalled(),
    heldInstanceId: null,
    score: 0,
    streak: 0,
    completedOrders: 0,
    brokenCount: 0,
    orderPenalties: 0,
    orderBrokenCount: 0,
    poweredOn: false,
    lastPost: null,
    spareSerial: 1,
  };
}

export function startNextOrderState(
  prev: WorkshopState,
  nextOrderNumber?: number
): WorkshopState {
  const num = nextOrderNumber ?? prev.order.orderNumber + 1;
  const order = generateOrder(num);
  return {
    ...prev,
    order,
    boxItems: generateBoxInventory(order),
    installed: createEmptyInstalled(),
    heldInstanceId: null,
    orderPenalties: 0,
    orderBrokenCount: 0,
    poweredOn: false,
    lastPost: null,
  };
}

export function findBoxItem(
  state: WorkshopState,
  instanceId: string | null
): BoxItem | null {
  if (!instanceId) return null;
  return state.boxItems.find((b) => b.instanceId === instanceId) ?? null;
}

export function getInstalledPart(
  state: WorkshopState,
  slot: SlotId
): HardwarePart | null {
  const instId = state.installed[slot];
  if (!instId) return null;
  const item = findBoxItem(state, instId);
  return item ? getPartById(item.partId) : null;
}

export function slotExpectedCategory(slot: SlotId): PartCategory {
  if (slot === 'ram1' || slot === 'ram2') return 'ram';
  return slot;
}

export function isPartRequiredByOrder(
  order: BuildOrder,
  partId: string,
  slot: SlotId
): boolean {
  const r = order.requirements;
  switch (slot) {
    case 'motherboard':
      return partId === r.motherboardId;
    case 'cpu':
      return partId === r.cpuId;
    case 'ram1':
      return partId === r.ramId;
    case 'ram2':
      return r.ramCount === 2 && partId === r.ramId;
    case 'gpu':
      return partId === r.gpuId;
    case 'cooler':
      return partId === r.coolerId;
    case 'ssd':
      return partId === r.ssdId;
    case 'psu':
      return partId === r.psuId;
  }
}

export function pickItemFromBox(
  state: WorkshopState,
  instanceId: string
): { state: WorkshopState; ok: boolean; message: string } {
  const item = findBoxItem(state, instanceId);
  if (!item || item.broken || item.installedSlot) {
    return { state, ok: false, message: 'Эта деталь недоступна.' };
  }
  const part = getPartById(item.partId);
  return {
    state: {
      ...state,
      heldInstanceId: instanceId,
    },
    ok: true,
    message: `В руке: ${part.brand} ${part.model}`,
  };
}

export function returnHeldItemToBox(state: WorkshopState): WorkshopState {
  if (!state.heldInstanceId) return state;
  return {
    ...state,
    heldInstanceId: null,
  };
}

export function removeInstalledSlot(
  state: WorkshopState,
  slot: SlotId
): { state: WorkshopState; ok: boolean; message: string } {
  if (state.poweredOn) {
    return {
      state,
      ok: false,
      message: 'Сначала выключите питание ПК!',
    };
  }
  const instId = state.installed[slot];
  if (!instId) return { state, ok: false, message: 'Слот пуст.' };

  // Prevent removing motherboard while child parts are still mounted
  if (slot === 'motherboard') {
    const dependent: SlotId[] = ['cpu', 'ram1', 'ram2', 'gpu', 'cooler', 'ssd'];
    if (dependent.some((s) => state.installed[s] !== null)) {
      return {
        state,
        ok: false,
        message: 'Сначала снимите комплектующие с материнской платы.',
      };
    }
  }
  if (slot === 'cpu' && state.installed.cooler) {
    return {
      state,
      ok: false,
      message: 'Сначала снимите кулер с процессора.',
    };
  }

  const nextBoxItems = state.boxItems.map((b) =>
    b.instanceId === instId ? { ...b, installedSlot: null } : b
  );
  const nextInstalled = { ...state.installed, [slot]: null };
  const item = findBoxItem(state, instId);
  const part = item ? getPartById(item.partId) : null;

  return {
    state: {
      ...state,
      boxItems: nextBoxItems,
      installed: nextInstalled,
      heldInstanceId: state.heldInstanceId ?? instId,
      lastPost: null,
    },
    ok: true,
    message: part ? `Снято: ${part.shortLabel}` : 'Деталь снята.',
  };
}

function applyBreakage(
  state: WorkshopState,
  item: BoxItem,
  reason: string,
  penalty: number
): { state: WorkshopState; result: InstallResult } {
  let nextBoxItems = state.boxItems.map((b) =>
    b.instanceId === item.instanceId ? { ...b, broken: true } : b
  );

  // Check if the player broke a part that is needed for the current order;
  // if no unbroken copies remain in box/installed, issue a warehouse spare so orders stay completable.
  const req = state.order.requirements;
  const neededCount =
    item.partId === req.ramId
      ? req.ramCount
      : [
          req.motherboardId,
          req.cpuId,
          req.gpuId,
          req.coolerId,
          req.ssdId,
          req.psuId,
        ].includes(item.partId)
      ? 1
      : 0;

  const remainingIntact = nextBoxItems.filter(
    (b) => b.partId === item.partId && !b.broken
  ).length;

  let spareSerial = state.spareSerial;
  let replacementAdded = false;
  if (remainingIntact < neededCount) {
    spareSerial += 1;
    nextBoxItems = [
      ...nextBoxItems,
      createReplacementBoxItem(item.partId, state.order.orderNumber, spareSerial),
    ];
    replacementAdded = true;
  }

  const nextState: WorkshopState = {
    ...state,
    boxItems: nextBoxItems,
    heldInstanceId: null,
    score: Math.max(0, state.score - penalty),
    streak: 0,
    brokenCount: state.brokenCount + 1,
    orderBrokenCount: state.orderBrokenCount + 1,
    orderPenalties: state.orderPenalties + penalty,
    spareSerial,
  };

  return {
    state: nextState,
    result: {
      ok: false,
      message: replacementAdded
        ? `${reason} Штраф -${penalty}. Выдана замена в коробку.`
        : `${reason} Штраф -${penalty}.`,
      pointsDelta: -penalty,
      breakage: {
        reason,
        penalty,
        brokenInstanceId: item.instanceId,
        replacementAdded,
      },
    },
  };
}

/**
 * Attempts to insert the currently held 3D component into the chosen target slot.
 * Enforces realistic PC hardware compatibility & breakage penalties!
 */
export function attemptInstallHeldPart(
  state: WorkshopState,
  targetSlot: SlotId
): { state: WorkshopState; result: InstallResult } {
  if (state.poweredOn) {
    const heldItem = findBoxItem(state, state.heldInstanceId);
    if (heldItem) {
      return applyBreakage(
        state,
        heldItem,
        'Короткое замыкание! Нельзя вставлять детали под напряжением!',
        180
      );
    }
    return {
      state,
      result: {
        ok: false,
        message: 'Выключите питание ПК перед работой!',
        pointsDelta: 0,
      },
    };
  }

  const heldItem = findBoxItem(state, state.heldInstanceId);
  if (!heldItem) {
    return {
      state,
      result: {
        ok: false,
        message: 'Сначала возьмите комплектующее из коробки.',
        pointsDelta: 0,
      },
    };
  }

  const part = getPartById(heldItem.partId);
  const expectedCat = slotExpectedCategory(targetSlot);

  // 1. Wrong physical slot category -> jammed & damaged!
  if (part.category !== expectedCat) {
    return applyBreakage(
      state,
      heldItem,
      `Вы попытались воткнуть ${part.shortLabel} в «${SLOT_LABELS[targetSlot]}» — контакты повреждены!`,
      110
    );
  }

  // 2. Slot already occupied
  if (state.installed[targetSlot] !== null) {
    return {
      state,
      result: {
        ok: false,
        message: `Слот «${SLOT_LABELS[targetSlot]}» уже занят. Кликните по детали, чтобы снять её.`,
        pointsDelta: 0,
      },
    };
  }

  // 3. Motherboard prerequisite for board-mounted components
  const mbPart = getInstalledPart(state, 'motherboard');
  if (targetSlot !== 'motherboard' && targetSlot !== 'psu' && !mbPart) {
    return applyBreakage(
      state,
      heldItem,
      `Нет материнской платы! Деталь ${part.shortLabel} ударилась о корпус и сломалась.`,
      90
    );
  }

  // 4. Socket mismatch (CPU into wrong motherboard socket -> BENT PINS!)
  if (targetSlot === 'cpu' && mbPart && part.socket !== mbPart.socket) {
    return applyBreakage(
      state,
      heldItem,
      `Неверный сокет! ${part.shortLabel} (${part.socket}) не подходит к плате ${mbPart.socket} — погнуты ножки!`,
      150
    );
  }

  // 5. DDR generation mismatch (DDR4 into DDR5 or vice versa -> NOTCH SNAP!)
  if (
    (targetSlot === 'ram1' || targetSlot === 'ram2') &&
    mbPart &&
    part.ramType !== mbPart.ramType
  ) {
    return applyBreakage(
      state,
      heldItem,
      `Неверный ключ ОЗУ! ${part.ramType} не входит в слот ${mbPart.ramType} — планка треснула!`,
      120
    );
  }

  // 6. Cooler requires CPU installed first
  if (targetSlot === 'cooler' && !state.installed.cpu) {
    return applyBreakage(
      state,
      heldItem,
      'Кулер поставлен без процессора — повреждена рамка сокета!',
      80
    );
  }

  // Successful physical installation!
  const matchesOrder = isPartRequiredByOrder(state.order, part.id, targetSlot);
  const pointsDelta = matchesOrder ? 100 : 25;

  const nextBoxItems = state.boxItems.map((b) =>
    b.instanceId === heldItem.instanceId
      ? { ...b, installedSlot: targetSlot }
      : b
  );
  const nextInstalled: InstalledMap = {
    ...state.installed,
    [targetSlot]: heldItem.instanceId,
  };

  return {
    state: {
      ...state,
      boxItems: nextBoxItems,
      installed: nextInstalled,
      heldInstanceId: null,
      score: state.score + pointsDelta,
      lastPost: null,
    },
    result: {
      ok: true,
      message: matchesOrder
        ? `Установлено: ${part.brand} ${part.model} (+${pointsDelta})`
        : `Установлено: ${part.shortLabel} (но клиент заказывал другую модель)`,
      pointsDelta,
      matchesOrder,
    },
  };
}

export function calculateSystemDrawW(state: WorkshopState): number {
  const cpu = getInstalledPart(state, 'cpu');
  const gpu = getInstalledPart(state, 'gpu');
  const mb = getInstalledPart(state, 'motherboard');
  const ram1 = getInstalledPart(state, 'ram1');
  const ram2 = getInstalledPart(state, 'ram2');
  const ssd = getInstalledPart(state, 'ssd');
  return (
    (mb ? 45 : 0) +
    (cpu?.tdp ?? 0) +
    (gpu?.tdp ?? 0) +
    (ram1 ? 10 : 0) +
    (ram2 ? 10 : 0) +
    (ssd ? 8 : 0) +
    25
  );
}

/**
 * Simulates pressing the Power Button on the 3D PC Case.
 * Runs electrical, thermal, POST, and client-order verification.
 */
export function runPowerTest(state: WorkshopState): {
  state: WorkshopState;
  post: PostDiagnosticResult;
  completion?: OrderCompletionSummary;
} {
  const psu = getInstalledPart(state, 'psu');
  const mb = getInstalledPart(state, 'motherboard');
  const cpu = getInstalledPart(state, 'cpu');
  const ram1 = getInstalledPart(state, 'ram1');
  const ram2 = getInstalledPart(state, 'ram2');
  const gpu = getInstalledPart(state, 'gpu');
  const cooler = getInstalledPart(state, 'cooler');
  const ssd = getInstalledPart(state, 'ssd');

  const estimatedDrawW = calculateSystemDrawW(state);
  const psuWattage = psu?.wattage ?? 0;

  if (!psu) {
    const post: PostDiagnosticResult = {
      success: false,
      orderMatched: false,
      headline: 'НЕТ ПИТАНИЯ',
      details: ['Блок питания не установлен. Компьютер не реагирует на кнопку.'],
      criticalFailure: 'no_power',
      penalty: 0,
      estimatedDrawW,
      psuWattage: 0,
    };
    return { state: { ...state, poweredOn: false, lastPost: post }, post };
  }

  // Missing critical boot parts
  const missing: string[] = [];
  if (!mb) missing.push('Материнская плата');
  if (!cpu) missing.push('Процессор (CPU)');
  if (!ram1 && !ram2) missing.push('Оперативная память (RAM)');
  if (!gpu) missing.push('Видеокарта (GPU)');
  if (!ssd) missing.push('Накопитель NVMe SSD');

  if (missing.length > 0) {
    const post: PostDiagnosticResult = {
      success: false,
      orderMatched: false,
      headline: 'ОШИБКА POST',
      details: [
        'Спикер: 3 длинных гудка — не хватает компонентов:',
        ...missing.map((m) => `• ${m}`),
      ],
      criticalFailure: 'missing_part',
      penalty: 0,
      estimatedDrawW,
      psuWattage,
    };
    return { state: { ...state, poweredOn: false, lastPost: post }, post };
  }

  // Thermal safety check: no cooler or cooler TDP way below CPU TDP
  if (!cooler) {
    const penalty = 150;
    const post: PostDiagnosticResult = {
      success: false,
      orderMatched: false,
      headline: 'ПЕРЕГРЕВ CPU 105°C!',
      details: [
        'Запуск без охлаждения процессора! Сработала аварийная защита.',
        `Штраф за перегрев: -${penalty} баллов.`,
      ],
      criticalFailure: 'overheat',
      penalty,
      estimatedDrawW,
      psuWattage,
    };
    return {
      state: {
        ...state,
        poweredOn: false,
        score: Math.max(0, state.score - penalty),
        streak: 0,
        orderPenalties: state.orderPenalties + penalty,
        orderBrokenCount: state.orderBrokenCount + 1,
        brokenCount: state.brokenCount + 1,
        lastPost: post,
      },
      post,
    };
  }

  if ((cooler.tdp ?? 95) < (cpu!.tdp ?? 65)) {
    const penalty = 90;
    const post: PostDiagnosticResult = {
      success: false,
      orderMatched: false,
      headline: 'ТРОТТЛИНГ / ПЕРЕГРЕВ',
      details: [
        `Кулер ${cooler.shortLabel} (${cooler.tdp}W) не справляется с ${cpu!.shortLabel} (${cpu!.tdp}W)!`,
        `Установите более мощный кулер. Штраф -${penalty}.`,
      ],
      criticalFailure: 'overheat',
      penalty,
      estimatedDrawW,
      psuWattage,
    };
    return {
      state: {
        ...state,
        poweredOn: false,
        score: Math.max(0, state.score - penalty),
        orderPenalties: state.orderPenalties + penalty,
        lastPost: post,
      },
      post,
    };
  }

  // PSU overload check
  if (psuWattage < estimatedDrawW) {
    const penalty = 200;
    const post: PostDiagnosticResult = {
      success: false,
      orderMatched: false,
      headline: 'ПЕРЕГРУЗКА БП! ХЛОПОК!',
      details: [
        `Потребление системы ~${estimatedDrawW}W превышает БП ${psuWattage}W!`,
        `Блок питания ушёл в защиту с дымом. Штраф -${penalty}.`,
      ],
      criticalFailure: 'psu_overload',
      penalty,
      estimatedDrawW,
      psuWattage,
    };
    return {
      state: {
        ...state,
        poweredOn: false,
        score: Math.max(0, state.score - penalty),
        streak: 0,
        orderPenalties: state.orderPenalties + penalty,
        orderBrokenCount: state.orderBrokenCount + 1,
        brokenCount: state.brokenCount + 1,
        lastPost: post,
      },
      post,
    };
  }

  // Check exact client order compliance
  const req = state.order.requirements;
  const mismatches: string[] = [];

  if (mb!.id !== req.motherboardId) {
    mismatches.push(`Мат. плата: нужна ${getPartById(req.motherboardId).shortLabel}`);
  }
  if (cpu!.id !== req.cpuId) {
    mismatches.push(`ЦП: нужен ${getPartById(req.cpuId).shortLabel}`);
  }
  const installedRams = [ram1, ram2].filter(Boolean) as HardwarePart[];
  const matchingRamCount = installedRams.filter((r) => r.id === req.ramId).length;
  if (matchingRamCount < req.ramCount || installedRams.length !== req.ramCount) {
    mismatches.push(
      `ОЗУ: нужно ${req.ramCount}× ${getPartById(req.ramId).shortLabel}`
    );
  }
  if (gpu!.id !== req.gpuId) {
    mismatches.push(`Видеокарта: нужна ${getPartById(req.gpuId).shortLabel}`);
  }
  if (cooler.id !== req.coolerId) {
    mismatches.push(`Кулер: нужен ${getPartById(req.coolerId).shortLabel}`);
  }
  if (ssd!.id !== req.ssdId) {
    mismatches.push(`NVMe SSD: нужен ${getPartById(req.ssdId).shortLabel}`);
  }
  if (psu.id !== req.psuId) {
    mismatches.push(`БП: нужен ${getPartById(req.psuId).shortLabel}`);
  }

  if (mismatches.length > 0) {
    const post: PostDiagnosticResult = {
      success: true,
      orderMatched: false,
      headline: 'POST OK — НЕ ПО ЗАКАЗУ',
      details: [
        `ПК включился (${estimatedDrawW}W / ${psuWattage}W), но клиент ждёт другие детали:`,
        ...mismatches.map((m) => `• ${m}`),
      ],
      penalty: 0,
      estimatedDrawW,
      psuWattage,
    };
    return {
      state: { ...state, poweredOn: true, lastPost: post },
      post,
    };
  }

  // Full Order Success!
  const nextStreak = state.streak + 1;
  const zeroDamageBonus = state.orderBrokenCount === 0 ? 250 : 0;
  const streakBonus = (nextStreak - 1) * 100;
  const earned = state.order.baseReward + zeroDamageBonus + streakBonus;
  const totalScore = state.score + earned;

  const post: PostDiagnosticResult = {
    success: true,
    orderMatched: true,
    headline: 'POST OK · ТЕСТ ПРОЙДЕН!',
    details: [
      `CPU: ${cpu!.brand} ${cpu!.model} — 42°C OK`,
      `RAM: ${installedRams.reduce((a, b) => a + (b.ramGb ?? 0), 0)} ГБ ${mb!.ramType} OK`,
      `GPU: ${gpu!.brand} ${gpu!.model} — 3D Bench PASS`,
      `Питание: ${estimatedDrawW}W / ${psuWattage}W стабильно`,
    ],
    penalty: 0,
    estimatedDrawW,
    psuWattage,
  };

  const completion: OrderCompletionSummary = {
    orderNumber: state.order.orderNumber,
    orderTitle: state.order.title,
    baseReward: state.order.baseReward,
    zeroDamageBonus,
    streakBonus,
    orderPenalties: state.orderPenalties,
    netEarned: earned - state.orderPenalties,
    totalScore,
    streak: nextStreak,
  };

  return {
    state: {
      ...state,
      poweredOn: true,
      score: totalScore,
      streak: nextStreak,
      completedOrders: state.completedOrders + 1,
      lastPost: post,
    },
    post,
    completion,
  };
}

export interface AutoplayAction {
  type: 'remove_wrong' | 'pick_and_install' | 'power_test';
  slot?: SlotId;
  boxCategory?: PartCategory;
  instanceId?: string;
}

/**
 * Pure deterministic planner for the real-time 3D Autoplay mode.
 * Computes the next physical action (remove wrong part, pick required part from messy box & install, or press Power).
 */
export function planNextAutoplayAction(state: WorkshopState): AutoplayAction | null {
  const req = state.order.requirements;

  // Ordered assembly sequence just like a real PC technician!
  const planSlots: Array<{ slot: SlotId; requiredPartId: string; cat: PartCategory }> = [
    { slot: 'motherboard', requiredPartId: req.motherboardId, cat: 'motherboard' },
    { slot: 'cpu', requiredPartId: req.cpuId, cat: 'cpu' },
    { slot: 'ssd', requiredPartId: req.ssdId, cat: 'ssd' },
    { slot: 'ram1', requiredPartId: req.ramId, cat: 'ram' },
    ...(req.ramCount === 2
      ? [{ slot: 'ram2' as SlotId, requiredPartId: req.ramId, cat: 'ram' as PartCategory }]
      : []),
    { slot: 'cooler', requiredPartId: req.coolerId, cat: 'cooler' },
    { slot: 'psu', requiredPartId: req.psuId, cat: 'psu' },
    { slot: 'gpu', requiredPartId: req.gpuId, cat: 'gpu' },
  ];

  // If a wrong part is occupying a slot (e.g. user manually put a wrong GPU or extra ram2), remove it first
  const allSlots: SlotId[] = [
    'gpu',
    'cooler',
    'ram2',
    'ram1',
    'ssd',
    'cpu',
    'psu',
    'motherboard',
  ];
  for (const s of allSlots) {
    const installedPart = getInstalledPart(state, s);
    if (!installedPart) continue;
    const needed = isPartRequiredByOrder(state.order, installedPart.id, s);
    if (!needed) {
      return { type: 'remove_wrong', slot: s };
    }
  }

  // Next missing required part in technician build order
  for (const step of planSlots) {
    if (state.installed[step.slot] !== null) continue;
    const candidate = state.boxItems.find(
      (b) =>
        b.partId === step.requiredPartId &&
        !b.broken &&
        b.installedSlot === null
    );
    if (candidate) {
      return {
        type: 'pick_and_install',
        slot: step.slot,
        boxCategory: step.cat,
        instanceId: candidate.instanceId,
      };
    }
  }

  return { type: 'power_test' };
}

export interface ChecklistRow {
  slot: SlotId;
  label: string;
  requiredName: string;
  requiredSpec: string;
  category: PartCategory;
  status: 'empty' | 'matched' | 'wrong';
  installedName?: string;
}

export function getOrderChecklist(state: WorkshopState): ChecklistRow[] {
  const r = state.order.requirements;
  const rows: Array<{ slot: SlotId; partId: string; cat: PartCategory }> = [
    { slot: 'motherboard', partId: r.motherboardId, cat: 'motherboard' },
    { slot: 'cpu', partId: r.cpuId, cat: 'cpu' },
    { slot: 'ram1', partId: r.ramId, cat: 'ram' },
    ...(r.ramCount === 2
      ? [{ slot: 'ram2' as SlotId, partId: r.ramId, cat: 'ram' as PartCategory }]
      : []),
    { slot: 'ssd', partId: r.ssdId, cat: 'ssd' },
    { slot: 'cooler', partId: r.coolerId, cat: 'cooler' },
    { slot: 'gpu', partId: r.gpuId, cat: 'gpu' },
    { slot: 'psu', partId: r.psuId, cat: 'psu' },
  ];

  return rows.map((row) => {
    const reqPart = getPartById(row.partId);
    const inst = getInstalledPart(state, row.slot);
    let status: 'empty' | 'matched' | 'wrong' = 'empty';
    if (inst) {
      status = inst.id === reqPart.id ? 'matched' : 'wrong';
    }
    return {
      slot: row.slot,
      label: SLOT_LABELS[row.slot],
      requiredName: `${reqPart.brand} ${reqPart.model}`,
      requiredSpec: reqPart.specSummary,
      category: row.cat,
      status,
      installedName: inst ? `${inst.brand} ${inst.model}` : undefined,
    };
  });
}
