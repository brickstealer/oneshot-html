export type PartCategory =
  | 'motherboard'
  | 'cpu'
  | 'ram'
  | 'gpu'
  | 'cooler'
  | 'ssd'
  | 'psu';

export type SlotId =
  | 'motherboard'
  | 'cpu'
  | 'ram1'
  | 'ram2'
  | 'gpu'
  | 'cooler'
  | 'ssd'
  | 'psu';

export type SocketType = 'LGA1700' | 'AM4' | 'AM5';
export type RamType = 'DDR4' | 'DDR5';
export type CoolerStyle = 'stock' | 'tower' | 'dual_tower' | 'aio';

export interface PartVisual {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  pcbColor?: string;
  fanCount?: number;
  rgb?: boolean;
  coolerStyle?: CoolerStyle;
  lengthFactor?: number;
}

export interface HardwarePart {
  id: string;
  category: PartCategory;
  brand: string;
  model: string;
  shortLabel: string;
  socket?: SocketType;
  ramType?: RamType;
  ramGb?: number;
  tdp?: number;
  wattage?: number;
  capacityGb?: number;
  tier: 1 | 2 | 3 | 4;
  specSummary: string;
  visual: PartVisual;
}

export const CATEGORY_META: Record<
  PartCategory,
  { label: string; short: string; boxTitle: string; accent: string }
> = {
  motherboard: {
    label: 'Материнские платы',
    short: 'Материнки',
    boxTitle: 'МАТЕРИНКИ',
    accent: '#38bdf8',
  },
  cpu: {
    label: 'Процессоры',
    short: 'ЦП',
    boxTitle: 'ПРОЦЕССОРЫ',
    accent: '#f59e0b',
  },
  ram: {
    label: 'Оперативная память',
    short: 'ОЗУ',
    boxTitle: 'ОЗУ / RAM',
    accent: '#34d399',
  },
  gpu: {
    label: 'Видеокарты',
    short: 'Видеокарты',
    boxTitle: 'ВИДЕОКАРТЫ',
    accent: '#f43f5e',
  },
  cooler: {
    label: 'Охлаждение ЦП',
    short: 'Кулеры',
    boxTitle: 'КУЛЕРЫ',
    accent: '#60a5fa',
  },
  ssd: {
    label: 'Накопители NVMe',
    short: 'NVMe SSD',
    boxTitle: 'SSD NVMe',
    accent: '#a78bfa',
  },
  psu: {
    label: 'Блоки питания',
    short: 'БП',
    boxTitle: 'БЛОКИ ПИТАНИЯ',
    accent: '#fb923c',
  },
};

export const PART_CATEGORIES: PartCategory[] = [
  'motherboard',
  'cpu',
  'ram',
  'gpu',
  'cooler',
  'ssd',
  'psu',
];

export const SLOT_LABELS: Record<SlotId, string> = {
  motherboard: 'Лоток мат. платы (ATX)',
  cpu: 'Сокет процессора',
  ram1: 'Слот ОЗУ A2',
  ram2: 'Слот ОЗУ B2',
  gpu: 'Слот PCIe x16',
  cooler: 'Крепление кулера ЦП',
  ssd: 'Слот M.2 NVMe',
  psu: 'Отсек блока питания',
};

export const SLOT_SHORT_LABELS: Record<SlotId, string> = {
  motherboard: 'Мат. плата',
  cpu: 'Сокет ЦП',
  ram1: 'ОЗУ A2',
  ram2: 'ОЗУ B2',
  ssd: 'M.2 SSD',
  cooler: 'Кулер ЦП',
  gpu: 'PCIe Видео',
  psu: 'Отсек БП',
};

export const HARDWARE_CATALOG: HardwarePart[] = [
  // ==================== MOTHERBOARDS (6) ====================
  {
    id: 'mb_h610',
    category: 'motherboard',
    brand: 'ASUS',
    model: 'PRIME H610M-K',
    shortLabel: 'H610M LGA1700',
    socket: 'LGA1700',
    ramType: 'DDR4',
    tier: 1,
    specSummary: 'LGA1700 · DDR4 · H610',
    visual: {
      primaryColor: '#1e242c',
      secondaryColor: '#94a3b8',
      accentColor: '#38bdf8',
      pcbColor: '#18212b',
    },
  },
  {
    id: 'mb_b760',
    category: 'motherboard',
    brand: 'MSI',
    model: 'PRO B760M-A',
    shortLabel: 'B760M LGA1700',
    socket: 'LGA1700',
    ramType: 'DDR5',
    tier: 2,
    specSummary: 'LGA1700 · DDR5 · B760',
    visual: {
      primaryColor: '#22272e',
      secondaryColor: '#cbd5e1',
      accentColor: '#e2e8f0',
      pcbColor: '#1b1f26',
    },
  },
  {
    id: 'mb_z790',
    category: 'motherboard',
    brand: 'GIGABYTE',
    model: 'Z790 AORUS ELITE',
    shortLabel: 'Z790 AORUS',
    socket: 'LGA1700',
    ramType: 'DDR5',
    tier: 4,
    specSummary: 'LGA1700 · DDR5 · Z790',
    visual: {
      primaryColor: '#14171c',
      secondaryColor: '#374151',
      accentColor: '#f97316',
      pcbColor: '#111419',
      rgb: true,
    },
  },
  {
    id: 'mb_b550',
    category: 'motherboard',
    brand: 'MSI',
    model: 'MAG B550 TOMAHAWK',
    shortLabel: 'B550 AM4',
    socket: 'AM4',
    ramType: 'DDR4',
    tier: 2,
    specSummary: 'AM4 · DDR4 · B550',
    visual: {
      primaryColor: '#1c1f24',
      secondaryColor: '#52525b',
      accentColor: '#22c55e',
      pcbColor: '#161b1e',
    },
  },
  {
    id: 'mb_b650',
    category: 'motherboard',
    brand: 'ASUS',
    model: 'ROG STRIX B650E-F',
    shortLabel: 'B650E AM5',
    socket: 'AM5',
    ramType: 'DDR5',
    tier: 3,
    specSummary: 'AM5 · DDR5 · B650E',
    visual: {
      primaryColor: '#18181b',
      secondaryColor: '#3f3f46',
      accentColor: '#ef4444',
      pcbColor: '#141518',
      rgb: true,
    },
  },
  {
    id: 'mb_x670',
    category: 'motherboard',
    brand: 'ASRock',
    model: 'X670E TAICHI',
    shortLabel: 'X670E AM5',
    socket: 'AM5',
    ramType: 'DDR5',
    tier: 4,
    specSummary: 'AM5 · DDR5 · X670E',
    visual: {
      primaryColor: '#16181d',
      secondaryColor: '#64748b',
      accentColor: '#eab308',
      pcbColor: '#12141a',
      rgb: true,
    },
  },

  // ==================== CPUS (7) ====================
  {
    id: 'cpu_i3_13100',
    category: 'cpu',
    brand: 'Intel',
    model: 'Core i3-13100F',
    shortLabel: 'i3-13100F',
    socket: 'LGA1700',
    tdp: 65,
    tier: 1,
    specSummary: 'LGA1700 · 4 ядра · 65W',
    visual: {
      primaryColor: '#cbd5e1',
      secondaryColor: '#0284c7',
      accentColor: '#38bdf8',
      pcbColor: '#0f766e',
    },
  },
  {
    id: 'cpu_i5_14600k',
    category: 'cpu',
    brand: 'Intel',
    model: 'Core i5-14600K',
    shortLabel: 'i5-14600K',
    socket: 'LGA1700',
    tdp: 125,
    tier: 2,
    specSummary: 'LGA1700 · 14 ядер · 125W',
    visual: {
      primaryColor: '#d4dce6',
      secondaryColor: '#0369a1',
      accentColor: '#0ea5e9',
      pcbColor: '#0d6864',
    },
  },
  {
    id: 'cpu_i9_14900k',
    category: 'cpu',
    brand: 'Intel',
    model: 'Core i9-14900K',
    shortLabel: 'i9-14900K',
    socket: 'LGA1700',
    tdp: 240,
    tier: 4,
    specSummary: 'LGA1700 · 24 ядра · 240W',
    visual: {
      primaryColor: '#e2e8f0',
      secondaryColor: '#1d4ed8',
      accentColor: '#fbbf24',
      pcbColor: '#115e59',
    },
  },
  {
    id: 'cpu_r5_5600x',
    category: 'cpu',
    brand: 'AMD',
    model: 'Ryzen 5 5600X',
    shortLabel: 'R5 5600X',
    socket: 'AM4',
    tdp: 65,
    tier: 1,
    specSummary: 'AM4 · 6 ядер · 65W',
    visual: {
      primaryColor: '#cbd5e1',
      secondaryColor: '#ea580c',
      accentColor: '#fb923c',
      pcbColor: '#166534',
    },
  },
  {
    id: 'cpu_r7_5800x3d',
    category: 'cpu',
    brand: 'AMD',
    model: 'Ryzen 7 5800X3D',
    shortLabel: 'R7 5800X3D',
    socket: 'AM4',
    tdp: 105,
    tier: 3,
    specSummary: 'AM4 · 8 ядер · 105W',
    visual: {
      primaryColor: '#d1d5db',
      secondaryColor: '#dc2626',
      accentColor: '#f97316',
      pcbColor: '#14532d',
    },
  },
  {
    id: 'cpu_r5_7600x',
    category: 'cpu',
    brand: 'AMD',
    model: 'Ryzen 5 7600X',
    shortLabel: 'R5 7600X',
    socket: 'AM5',
    tdp: 105,
    tier: 2,
    specSummary: 'AM5 · 6 ядер · 105W',
    visual: {
      primaryColor: '#d6dbe0',
      secondaryColor: '#f97316',
      accentColor: '#fb923c',
      pcbColor: '#15803d',
    },
  },
  {
    id: 'cpu_r9_7950x3d',
    category: 'cpu',
    brand: 'AMD',
    model: 'Ryzen 9 7950X3D',
    shortLabel: 'R9 7950X3D',
    socket: 'AM5',
    tdp: 170,
    tier: 4,
    specSummary: 'AM5 · 16 ядер · 170W',
    visual: {
      primaryColor: '#e5e7eb',
      secondaryColor: '#b91c1c',
      accentColor: '#f59e0b',
      pcbColor: '#065f46',
    },
  },

  // ==================== RAM MODULES (6) ====================
  {
    id: 'ram_ddr4_8_fury',
    category: 'ram',
    brand: 'Kingston',
    model: 'FURY Beast 8GB DDR4',
    shortLabel: '8GB DDR4',
    ramType: 'DDR4',
    ramGb: 8,
    tier: 1,
    specSummary: 'DDR4 · 8 ГБ · 3200 МГц',
    visual: {
      primaryColor: '#1f2937',
      secondaryColor: '#4b5563',
      accentColor: '#e5e7eb',
      pcbColor: '#111827',
    },
  },
  {
    id: 'ram_ddr4_16_vengeance',
    category: 'ram',
    brand: 'Corsair',
    model: 'Vengeance 16GB DDR4',
    shortLabel: '16GB DDR4',
    ramType: 'DDR4',
    ramGb: 16,
    tier: 2,
    specSummary: 'DDR4 · 16 ГБ · 3600 МГц',
    visual: {
      primaryColor: '#18181b',
      secondaryColor: '#3f3f46',
      accentColor: '#facc15',
      pcbColor: '#0f172a',
    },
  },
  {
    id: 'ram_ddr4_16_trident',
    category: 'ram',
    brand: 'G.SKILL',
    model: 'Trident Z RGB 16GB DDR4',
    shortLabel: '16GB DDR4 RGB',
    ramType: 'DDR4',
    ramGb: 16,
    tier: 3,
    specSummary: 'DDR4 · 16 ГБ · 4000 RGB',
    visual: {
      primaryColor: '#94a3b8',
      secondaryColor: '#1e293b',
      accentColor: '#38bdf8',
      pcbColor: '#111827',
      rgb: true,
    },
  },
  {
    id: 'ram_ddr5_16_crucial',
    category: 'ram',
    brand: 'Crucial',
    model: 'Pro 16GB DDR5',
    shortLabel: '16GB DDR5',
    ramType: 'DDR5',
    ramGb: 16,
    tier: 2,
    specSummary: 'DDR5 · 16 ГБ · 5600 МГц',
    visual: {
      primaryColor: '#27272a',
      secondaryColor: '#52525b',
      accentColor: '#60a5fa',
      pcbColor: '#111827',
    },
  },
  {
    id: 'ram_ddr5_32_dominator',
    category: 'ram',
    brand: 'Corsair',
    model: 'Dominator 32GB DDR5',
    shortLabel: '32GB DDR5',
    ramType: 'DDR5',
    ramGb: 32,
    tier: 3,
    specSummary: 'DDR5 · 32 ГБ · 6000 RGB',
    visual: {
      primaryColor: '#e2e8f0',
      secondaryColor: '#94a3b8',
      accentColor: '#fb923c',
      pcbColor: '#1e293b',
      rgb: true,
    },
  },
  {
    id: 'ram_ddr5_32_z5',
    category: 'ram',
    brand: 'G.SKILL',
    model: 'Trident Z5 32GB DDR5',
    shortLabel: '32GB DDR5 Z5',
    ramType: 'DDR5',
    ramGb: 32,
    tier: 4,
    specSummary: 'DDR5 · 32 ГБ · 6400 RGB',
    visual: {
      primaryColor: '#334155',
      secondaryColor: '#0f172a',
      accentColor: '#f43f5e',
      pcbColor: '#090d16',
      rgb: true,
    },
  },

  // ==================== GPUS (7) ====================
  {
    id: 'gpu_gtx1650',
    category: 'gpu',
    brand: 'NVIDIA',
    model: 'GTX 1650 Compact',
    shortLabel: 'GTX 1650',
    tdp: 75,
    tier: 1,
    specSummary: '4 ГБ · 75W · 1 вентилятор',
    visual: {
      primaryColor: '#272b33',
      secondaryColor: '#4b5563',
      accentColor: '#84cc16',
      fanCount: 1,
      lengthFactor: 0.62,
    },
  },
  {
    id: 'gpu_rtx3060',
    category: 'gpu',
    brand: 'NVIDIA',
    model: 'RTX 3060 Twin Edge',
    shortLabel: 'RTX 3060',
    tdp: 170,
    tier: 2,
    specSummary: '12 ГБ · 170W · 2 вент.',
    visual: {
      primaryColor: '#1f242d',
      secondaryColor: '#64748b',
      accentColor: '#22c55e',
      fanCount: 2,
      lengthFactor: 0.78,
    },
  },
  {
    id: 'gpu_rx6700xt',
    category: 'gpu',
    brand: 'AMD',
    model: 'RX 6700 XT Pulse',
    shortLabel: 'RX 6700 XT',
    tdp: 230,
    tier: 2,
    specSummary: '12 ГБ · 230W · 2 вент.',
    visual: {
      primaryColor: '#1c1917',
      secondaryColor: '#44403c',
      accentColor: '#ef4444',
      fanCount: 2,
      lengthFactor: 0.84,
    },
  },
  {
    id: 'gpu_rtx4070s',
    category: 'gpu',
    brand: 'NVIDIA',
    model: 'RTX 4070 Super FE',
    shortLabel: 'RTX 4070 S',
    tdp: 220,
    tier: 3,
    specSummary: '12 ГБ · 220W · Титан',
    visual: {
      primaryColor: '#181b20',
      secondaryColor: '#a8a29e',
      accentColor: '#f8fafc',
      fanCount: 2,
      lengthFactor: 0.85,
      rgb: true,
    },
  },
  {
    id: 'gpu_rx7900xtx',
    category: 'gpu',
    brand: 'AMD',
    model: 'RX 7900 XTX Nitro+',
    shortLabel: 'RX 7900 XTX',
    tdp: 355,
    tier: 4,
    specSummary: '24 ГБ · 355W · 3 вент.',
    visual: {
      primaryColor: '#cbd5e1',
      secondaryColor: '#334155',
      accentColor: '#f43f5e',
      fanCount: 3,
      lengthFactor: 0.98,
      rgb: true,
    },
  },
  {
    id: 'gpu_rtx4080s',
    category: 'gpu',
    brand: 'NVIDIA',
    model: 'RTX 4080 Super Aero',
    shortLabel: 'RTX 4080 S',
    tdp: 320,
    tier: 4,
    specSummary: '16 ГБ · 320W · 3 вент.',
    visual: {
      primaryColor: '#e2e8f0',
      secondaryColor: '#94a3b8',
      accentColor: '#38bdf8',
      fanCount: 3,
      lengthFactor: 0.96,
      rgb: true,
    },
  },
  {
    id: 'gpu_rtx4090',
    category: 'gpu',
    brand: 'NVIDIA',
    model: 'RTX 4090 ROG Strix',
    shortLabel: 'RTX 4090',
    tdp: 450,
    tier: 4,
    specSummary: '24 ГБ · 450W · Флагман',
    visual: {
      primaryColor: '#14161a',
      secondaryColor: '#b45309',
      accentColor: '#f59e0b',
      fanCount: 3,
      lengthFactor: 1.05,
      rgb: true,
    },
  },

  // ==================== CPU COOLERS (4) ====================
  {
    id: 'cool_stock',
    category: 'cooler',
    brand: 'Box',
    model: 'Aluminum Radial 95W',
    shortLabel: 'Бокс 95W',
    tdp: 95,
    tier: 1,
    specSummary: 'До 95W TDP · Компакт',
    visual: {
      primaryColor: '#94a3b8',
      secondaryColor: '#1e293b',
      accentColor: '#64748b',
      coolerStyle: 'stock',
    },
  },
  {
    id: 'cool_ak400',
    category: 'cooler',
    brand: 'DeepCool',
    model: 'AK400 Tower 160W',
    shortLabel: 'AK400 160W',
    tdp: 160,
    tier: 2,
    specSummary: 'До 160W TDP · Башня',
    visual: {
      primaryColor: '#cbd5e1',
      secondaryColor: '#1e293b',
      accentColor: '#14b8a6',
      coolerStyle: 'tower',
    },
  },
  {
    id: 'cool_nhd15',
    category: 'cooler',
    brand: 'Noctua',
    model: 'NH-D15 Chromax 250W',
    shortLabel: 'NH-D15 250W',
    tdp: 250,
    tier: 3,
    specSummary: 'До 250W TDP · 2 секции',
    visual: {
      primaryColor: '#1e2025',
      secondaryColor: '#92400e',
      accentColor: '#d97706',
      coolerStyle: 'dual_tower',
    },
  },
  {
    id: 'cool_aio240',
    category: 'cooler',
    brand: 'Arctic',
    model: 'Liquid Freezer 240 AIO',
    shortLabel: 'СЖО 240 AIO',
    tdp: 320,
    tier: 4,
    specSummary: 'До 320W TDP · Водянка',
    visual: {
      primaryColor: '#171b22',
      secondaryColor: '#334155',
      accentColor: '#38bdf8',
      coolerStyle: 'aio',
      rgb: true,
    },
  },

  // ==================== NVME SSDS (4) ====================
  {
    id: 'ssd_nv2_500',
    category: 'ssd',
    brand: 'Kingston',
    model: 'NV2 500GB NVMe',
    shortLabel: '500GB NV2',
    capacityGb: 500,
    tier: 1,
    specSummary: 'M.2 NVMe · 500 ГБ',
    visual: {
      primaryColor: '#1d4ed8',
      secondaryColor: '#1e293b',
      accentColor: '#60a5fa',
      pcbColor: '#1e3a8a',
    },
  },
  {
    id: 'ssd_980pro_1tb',
    category: 'ssd',
    brand: 'Samsung',
    model: '980 PRO 1TB NVMe',
    shortLabel: '1TB 980 PRO',
    capacityGb: 1000,
    tier: 2,
    specSummary: 'M.2 NVMe · 1 ТБ',
    visual: {
      primaryColor: '#18181b',
      secondaryColor: '#b45309',
      accentColor: '#f59e0b',
      pcbColor: '#111827',
    },
  },
  {
    id: 'ssd_sn850x_2tb',
    category: 'ssd',
    brand: 'WD_BLACK',
    model: 'SN850X 2TB Heatsink',
    shortLabel: '2TB SN850X',
    capacityGb: 2000,
    tier: 3,
    specSummary: 'M.2 NVMe · 2 ТБ · Рад.',
    visual: {
      primaryColor: '#141417',
      secondaryColor: '#3f3f46',
      accentColor: '#f97316',
      pcbColor: '#09090b',
    },
  },
  {
    id: 'ssd_firecuda_4tb',
    category: 'ssd',
    brand: 'Seagate',
    model: 'FireCuda 540 4TB',
    shortLabel: '4TB FireCuda',
    capacityGb: 4000,
    tier: 4,
    specSummary: 'M.2 NVMe · 4 ТБ · Gen5',
    visual: {
      primaryColor: '#334155',
      secondaryColor: '#0f172a',
      accentColor: '#f43f5e',
      pcbColor: '#0f172a',
    },
  },

  // ==================== PSUS (4) ====================
  {
    id: 'psu_450',
    category: 'psu',
    brand: 'Chieftec',
    model: 'Value 450W Bronze',
    shortLabel: '450W Bronze',
    wattage: 450,
    tier: 1,
    specSummary: '450W · 80+ Bronze',
    visual: {
      primaryColor: '#475569',
      secondaryColor: '#1e293b',
      accentColor: '#94a3b8',
    },
  },
  {
    id: 'psu_650',
    category: 'psu',
    brand: 'be quiet!',
    model: 'System Power 650W',
    shortLabel: '650W Gold',
    wattage: 650,
    tier: 2,
    specSummary: '650W · 80+ Gold',
    visual: {
      primaryColor: '#18181b',
      secondaryColor: '#27272a',
      accentColor: '#f97316',
    },
  },
  {
    id: 'psu_850',
    category: 'psu',
    brand: 'Seasonic',
    model: 'Focus GX-850W',
    shortLabel: '850W Focus',
    wattage: 850,
    tier: 3,
    specSummary: '850W · 80+ Gold Mod',
    visual: {
      primaryColor: '#1c1f26',
      secondaryColor: '#334155',
      accentColor: '#eab308',
    },
  },
  {
    id: 'psu_1200',
    category: 'psu',
    brand: 'Corsair',
    model: 'HX1200i Platinum',
    shortLabel: '1200W Plat',
    wattage: 1200,
    tier: 4,
    specSummary: '1200W · 80+ Platinum',
    visual: {
      primaryColor: '#111419',
      secondaryColor: '#1e293b',
      accentColor: '#38bdf8',
    },
  },
];

export const CATALOG_BY_ID: Record<string, HardwarePart> = Object.fromEntries(
  HARDWARE_CATALOG.map((p) => [p.id, p])
);

export function getPartById(id: string): HardwarePart {
  const part = CATALOG_BY_ID[id];
  if (!part) throw new Error(`Unknown part ID: ${id}`);
  return part;
}

export function getPartsByCategory(category: PartCategory): HardwarePart[] {
  return HARDWARE_CATALOG.filter((p) => p.category === category);
}
