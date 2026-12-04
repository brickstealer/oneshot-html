import {
  getPartById,
  getPartsByCategory,
  PART_CATEGORIES,
  PartCategory,
} from './catalog';

export interface OrderRequirements {
  motherboardId: string;
  cpuId: string;
  ramId: string;
  ramCount: 1 | 2;
  gpuId: string;
  coolerId: string;
  ssdId: string;
  psuId: string;
}

export interface BuildOrder {
  orderNumber: number;
  clientName: string;
  title: string;
  note: string;
  requirements: OrderRequirements;
  baseReward: number;
}

export interface MessPose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

export interface BoxItem {
  instanceId: string;
  partId: string;
  category: PartCategory;
  broken: boolean;
  installedSlot: string | null;
  messPose: MessPose;
}

const CURATED_ORDERS: Array<Omit<BuildOrder, 'orderNumber'>> = [
  {
    clientName: 'Артём К.',
    title: 'Компактный офисный и медиа ПК',
    note: 'Нужен тихий надёжный системник на LGA1700 с DDR4 и быстрым NVMe.',
    requirements: {
      motherboardId: 'mb_h610',
      cpuId: 'cpu_i3_13100',
      ramId: 'ram_ddr4_8_fury',
      ramCount: 1,
      gpuId: 'gpu_gtx1650',
      coolerId: 'cool_stock',
      ssdId: 'ssd_nv2_500',
      psuId: 'psu_450',
    },
    baseReward: 600,
  },
  {
    clientName: 'Елена М.',
    title: 'Игровой ПК Full HD (AM4)',
    note: 'Собираю компьютер для шутеров. Две планки DDR4 по 16 ГБ и RTX 3060.',
    requirements: {
      motherboardId: 'mb_b550',
      cpuId: 'cpu_r5_5600x',
      ramId: 'ram_ddr4_16_vengeance',
      ramCount: 2,
      gpuId: 'gpu_rtx3060',
      coolerId: 'cool_ak400',
      ssdId: 'ssd_980pro_1tb',
      psuId: 'psu_650',
    },
    baseReward: 800,
  },
  {
    clientName: 'Студия «Кадр»',
    title: 'Рабочая станция Intel DDR5',
    note: 'Монтаж видео и 3D-сцены: i5-14600K, RTX 4070 Super и 2 ТБ NVMe.',
    requirements: {
      motherboardId: 'mb_b760',
      cpuId: 'cpu_i5_14600k',
      ramId: 'ram_ddr5_16_crucial',
      ramCount: 2,
      gpuId: 'gpu_rtx4070s',
      coolerId: 'cool_ak400',
      ssdId: 'ssd_sn850x_2tb',
      psuId: 'psu_650',
    },
    baseReward: 950,
  },
  {
    clientName: 'Дмитрий В.',
    title: 'Киберспортивный AM5 зверь',
    note: 'Платформа AM5, подсветка RGB, мощный обдув и RX 7900 XTX с запасом по БП.',
    requirements: {
      motherboardId: 'mb_b650',
      cpuId: 'cpu_r5_7600x',
      ramId: 'ram_ddr5_32_dominator',
      ramCount: 2,
      gpuId: 'gpu_rx7900xtx',
      coolerId: 'cool_nhd15',
      ssdId: 'ssd_sn850x_2tb',
      psuId: 'psu_850',
    },
    baseReward: 1150,
  },
  {
    clientName: 'Кирилл Р.',
    title: 'Флагманский Рендер-монстр 4K',
    note: 'Максимум производительности: Ryzen 9 7950X3D, RTX 4090, СЖО и 1200W Platinum.',
    requirements: {
      motherboardId: 'mb_x670',
      cpuId: 'cpu_r9_7950x3d',
      ramId: 'ram_ddr5_32_z5',
      ramCount: 2,
      gpuId: 'gpu_rtx4090',
      coolerId: 'cool_aio240',
      ssdId: 'ssd_firecuda_4tb',
      psuId: 'psu_1200',
    },
    baseReward: 1500,
  },
  {
    clientName: 'Ольга С.',
    title: 'Топовый Intel Z790 + RTX 4080 Super',
    note: 'Нужна бело-серебристая связка с i9-14900K, СЖО и 64 ГБ DDR5.',
    requirements: {
      motherboardId: 'mb_z790',
      cpuId: 'cpu_i9_14900k',
      ramId: 'ram_ddr5_32_dominator',
      ramCount: 2,
      gpuId: 'gpu_rtx4080s',
      coolerId: 'cool_aio240',
      ssdId: 'ssd_firecuda_4tb',
      psuId: 'psu_1200',
    },
    baseReward: 1450,
  },
];

const PROCEDURAL_CLIENTS = [
  'Игорь Т.',
  'Максим Л.',
  'Анна П.',
  'ООО «Вектор»',
  'Сергей Д.',
  'Никита Ш.',
  'Марина К.',
  'Клуб «Арена»',
];

const PROCEDURAL_TITLES = [
  'Игровая сборка под 2K',
  'Рабочий ПК для графики',
  'Стриминговая станция',
  'Кастомная сборка в мастерской',
  'Ультимативный игровой стенд',
];

function seededRandom(seed: number): () => number {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateOrder(orderNumber: number): BuildOrder {
  if (orderNumber <= CURATED_ORDERS.length) {
    return {
      orderNumber,
      ...CURATED_ORDERS[orderNumber - 1],
    };
  }

  const rng = seededRandom(orderNumber * 97 + 13);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];

  const motherboards = getPartsByCategory('motherboard');
  const mb = pick(motherboards);

  const compatibleCpus = getPartsByCategory('cpu').filter(
    (c) => c.socket === mb.socket
  );
  const cpu = pick(compatibleCpus);

  const compatibleRams = getPartsByCategory('ram').filter(
    (r) => r.ramType === mb.ramType
  );
  const ram = pick(compatibleRams);
  const ramCount: 1 | 2 = rng() > 0.25 ? 2 : 1;

  const gpus = getPartsByCategory('gpu');
  const gpu = pick(gpus);

  const cpuTdp = cpu.tdp ?? 65;
  const validCoolers = getPartsByCategory('cooler').filter(
    (cl) => (cl.tdp ?? 95) >= cpuTdp
  );
  const cooler = pick(validCoolers.length ? validCoolers : getPartsByCategory('cooler'));

  const ssds = getPartsByCategory('ssd');
  const ssd = pick(ssds);

  const totalDraw = cpuTdp + (gpu.tdp ?? 150) + 120;
  const validPsus = getPartsByCategory('psu').filter(
    (p) => (p.wattage ?? 450) >= totalDraw
  );
  const psu = pick(validPsus.length ? validPsus : [getPartById('psu_1200')]);

  const complexity =
    mb.tier + cpu.tier + gpu.tier + (ramCount === 2 ? 1 : 0);

  return {
    orderNumber,
    clientName: pick(PROCEDURAL_CLIENTS),
    title: pick(PROCEDURAL_TITLES),
    note: `Клиент заказал платформу ${mb.socket} (${mb.ramType}) с ${gpu.shortLabel} и БП от ${psu.wattage}W.`,
    requirements: {
      motherboardId: mb.id,
      cpuId: cpu.id,
      ramId: ram.id,
      ramCount,
      gpuId: gpu.id,
      coolerId: cooler.id,
      ssdId: ssd.id,
      psuId: psu.id,
    },
    baseReward: 650 + complexity * 85,
  };
}

/**
 * Generates messy piles of hardware inside each of the 7 workshop boxes.
 * Guarantees the required order parts are present alongside tempting decoys.
 */
export function generateBoxInventory(order: BuildOrder): BoxItem[] {
  const rng = seededRandom(order.orderNumber * 313 + 7);
  const items: BoxItem[] = [];

  const requiredMap: Record<PartCategory, string[]> = {
    motherboard: [order.requirements.motherboardId],
    cpu: [order.requirements.cpuId],
    ram:
      order.requirements.ramCount === 2
        ? [order.requirements.ramId, order.requirements.ramId]
        : [order.requirements.ramId],
    gpu: [order.requirements.gpuId],
    cooler: [order.requirements.coolerId],
    ssd: [order.requirements.ssdId],
    psu: [order.requirements.psuId],
  };

  for (const cat of PART_CATEGORIES) {
    const allInCat = getPartsByCategory(cat);
    const reqIds = [...requiredMap[cat]];
    const decoys = allInCat
      .filter((p) => !reqIds.includes(p.id))
      .sort(() => rng() - 0.5);

    // Fill each box with 4-5 items total (or 5-6 for RAM) so boxes look full & messy
    const targetCount = cat === 'ram' ? 6 : Math.min(allInCat.length, 4);
    const chosenIds = [...reqIds];
    let dIdx = 0;
    while (chosenIds.length < targetCount && dIdx < decoys.length) {
      chosenIds.push(decoys[dIdx].id);
      dIdx++;
    }

    // Shuffle placement order inside box so required part isn't always first
    const shuffled = chosenIds
      .map((partId, idx) => ({ partId, sort: rng(), idx }))
      .sort((a, b) => a.sort - b.sort);

    shuffled.forEach((entry, i) => {
      const layer = Math.floor(i / 2);
      const col = i % 2;
      const spreadX = cat === 'motherboard' || cat === 'gpu' ? 0.08 : 0.12;
      const spreadZ = cat === 'motherboard' || cat === 'gpu' ? 0.07 : 0.1;

      items.push({
        instanceId: `${cat}_${order.orderNumber}_${i}_${entry.partId}`,
        partId: entry.partId,
        category: cat,
        broken: false,
        installedSlot: null,
        messPose: {
          x: (col === 0 ? -1 : 1) * spreadX * (0.55 + rng() * 0.55) + (rng() - 0.5) * 0.04,
          y: 0.04 + layer * 0.055 + rng() * 0.025,
          z: (rng() - 0.5) * spreadZ * 1.9,
          rx: (rng() - 0.5) * 0.34,
          ry: (rng() - 0.5) * 1.15,
          rz: (rng() - 0.5) * 0.28,
        },
      });
    });
  }

  return items;
}

export function createReplacementBoxItem(
  partId: string,
  orderNumber: number,
  serial: number
): BoxItem {
  const part = getPartById(partId);
  const rng = seededRandom(orderNumber * 997 + serial * 37);
  return {
    instanceId: `${part.category}_${orderNumber}_spare_${serial}_${partId}`,
    partId,
    category: part.category,
    broken: false,
    installedSlot: null,
    messPose: {
      x: (rng() - 0.5) * 0.14,
      y: 0.11 + rng() * 0.04,
      z: (rng() - 0.5) * 0.12,
      rx: (rng() - 0.5) * 0.25,
      ry: (rng() - 0.5) * 0.9,
      rz: (rng() - 0.5) * 0.22,
    },
  };
}
