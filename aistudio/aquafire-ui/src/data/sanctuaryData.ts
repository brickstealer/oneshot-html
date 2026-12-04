export type PavilionCategory = 'all' | 'pavilions' | 'thermal' | 'acoustic';

export interface SanctuaryPavilion {
  id: string;
  index: string;
  category: Exclude<PavilionCategory, 'all'>;
  categoryLabel: string;
  waterTitle: string;
  fireTitle: string;
  waterSubtitle: string;
  fireSubtitle: string;
  waterDescription: string;
  fireDescription: string;
  waterMetric: string;
  fireMetric: string;
  area: string;
  capacity: string;
  svgKind: 'pavilion' | 'grotto' | 'rotunda' | 'pier';
  featured?: boolean;
  phaseOffset: number;
}

export interface LagoonWaypoint {
  id: string;
  label: string;
  waterName: string;
  fireName: string;
  coordinates: string;
  x: number;
  y: number;
  waterTemp: string;
  fireTemp: string;
  depthOrHeat: string;
  fireDepthOrHeat: string;
  duration: string;
  waterSummary: string;
  fireSummary: string;
  testimonialQuote: string;
  testimonialAuthor: string;
  testimonialRole: string;
}

export const PAVILION_FILTERS: { id: PavilionCategory; label: string }[] = [
  { id: 'all', label: 'Все объекты' },
  { id: 'pavilions', label: 'Павильоны' },
  { id: 'thermal', label: 'Термы' },
  { id: 'acoustic', label: 'Акустика' },
];

export const SANCTUARY_PAVILIONS: SanctuaryPavilion[] = [
  {
    id: 'nautilus-float',
    index: '01',
    category: 'pavilions',
    categoryLabel: 'Источник стихии',
    waterTitle: 'Амфора Живого Родника',
    fireTitle: 'Обсидиановая Чаша Магмы',
    waterSubtitle: 'Мшистый кувшин среди подводных водорослей',
    fireSubtitle: 'Базальтовый сосуд, переливающийся лавой',
    waterDescription:
      'Погружённый в прозрачную лагуну глиняный кувшин наполняет поверхность живыми струями и искрами брызг, а вокруг него плавно колышутся изумрудные водоросли.',
    fireDescription:
      'Обугленный вулканический сосуд раскалён добела изнутри — из его горла стекает жидкая магма, а по кромке танцуют живые языки пламени и дым.',
    waterMetric: '28,4 °C · Глубина 4,2 м',
    fireMetric: '88,0 °C · Разлом 14 м',
    area: '64 м²',
    capacity: 'До 4 гостей',
    svgKind: 'pavilion',
    featured: true,
    phaseOffset: 0.2,
  },
  {
    id: 'cenote-grotto',
    index: '02',
    category: 'thermal',
    categoryLabel: 'Термальный грот',
    waterTitle: 'Грот Нефритовых Водорослей',
    fireTitle: 'Очаг Вулканических Кристаллов',
    waterSubtitle: 'Минеральные пузырьки и живая подводная флора',
    fireSubtitle: 'Острые обсидиановые пики и пылающая купель',
    waterDescription:
      'Полупогружённая чаша окружена густыми колышущимися водорослями, сквозь которые поднимаются серебристые пузырьки родниковой воды и солнечные блики.',
    fireDescription:
      'Раскалённая базальтовая чаша среди чёрных вулканических кристаллов охвачена высоким пламенем и тёплым сухим жаром кальдеры.',
    waterMetric: '31,0 °C · pH 7,8',
    fireMetric: '43,5 °C · Влажность 74%',
    area: '42 м²',
    capacity: 'До 6 гостей',
    svgKind: 'grotto',
    phaseOffset: 1.5,
  },
  {
    id: 'harmonic-rotunda',
    index: '03',
    category: 'acoustic',
    categoryLabel: 'Акустическая заводь',
    waterTitle: 'Заводь Цветущих Кувшинок',
    fireTitle: 'Кольцо Поющего Пламени',
    waterSubtitle: 'Белые лилии, капли росы и тихая рябь',
    fireSubtitle: 'Огненный вихрь и треск раскалённых углей',
    waterDescription:
      'Плавающая ротонда окружена широкими листьями кувшинок с крупными каплями воды. Каждое движение рождает мягкие круги и гармоничный плеск.',
    fireDescription:
      'Огненное кольцо с восходящей тягой превращает гул пламени и потрескивание углей в глубокий медитативный ритм живого костра.',
    waterMetric: '24 дБ · Резонанс 432 Гц',
    fireMetric: '29 дБ · Тяга 1,8 м/с',
    area: '50 м²',
    capacity: 'До 4 гостей',
    svgKind: 'rotunda',
    phaseOffset: 2.8,
  },
  {
    id: 'mirror-pier',
    index: '04',
    category: 'pavilions',
    categoryLabel: 'Открытая гладь',
    waterTitle: 'Зеркало Солнечной Каустики',
    fireTitle: 'Разлом Пылающей Лавы',
    waterSubtitle: 'Прозрачная толща воды, галька и блики света',
    fireSubtitle: 'Трещины расплавленного камня и дымный шлейф',
    waterDescription:
      'Открытая палуба вровень с кристальной водой, под которой видны речные камни, световая сетка каустики и плавающие листья кувшинок.',
    fireDescription:
      'Парящая базальтовая площадка прямо над огненными трещинами кальдеры, откуда поднимаются горячие искры и клубы вулканического дыма.',
    waterMetric: '0,12 м над водой · 360° обзор',
    fireMetric: 'Очаг 620 °C · Панорама кальдеры',
    area: '78 м²',
    capacity: 'До 8 гостей',
    svgKind: 'pier',
    featured: true,
    phaseOffset: 4.1,
  },
];

export const LAGOON_WAYPOINTS: LagoonWaypoint[] = [
  {
    id: 'lotus-bay',
    label: '01',
    waterName: 'Бухта Лотосов',
    fireName: 'Кратер Огненных Роз',
    coordinates: '14°22′N · 121°04′E',
    x: 155,
    y: 120,
    waterTemp: '27,8 °C',
    fireTemp: '76,0 °C',
    depthOrHeat: 'Глубина 3,6 м · Прозрачность 12 м',
    fireDepthOrHeat: 'Поток пара 2,1 бар · Базальтовая плита',
    duration: '90 минут',
    waterSummary:
      'Спокойная западная акватория с естественным защитным рифом. Здесь практически нет ветра, а поверхность отражает небо как отполированное стекло.',
    fireSummary:
      'Западный уступ кальдеры с мягким сухим жаром. Идеальная первая точка для постепенной адаптации тела к высокой температуре и аромату кедрового дыма.',
    testimonialQuote:
      'За два часа на воде ушла хроническая усталость после перелёта — лёгкое покачивание павильона и живые блики действуют сильнее любого спа.',
    testimonialAuthor: 'Алина Соколова',
    testimonialRole: 'Архитектор, студия «Линия Севера»',
  },
  {
    id: 'basalt-grotto',
    label: '02',
    waterName: 'Базальтовый Грот',
    fireName: 'Сердце Кальдеры',
    coordinates: '14°23′N · 121°05′E',
    x: 345,
    y: 95,
    waterTemp: '31,2 °C',
    fireTemp: '92,0 °C',
    depthOrHeat: 'Глубина 6,8 м · Подземный источник',
    fireDepthOrHeat: 'Геотермальное ядро · Пик прогрева',
    duration: '60 минут',
    waterSummary:
      'Скрытая каменная арка, куда солнечные лучи проникают под острым углом и рассыпаются бирюзовыми узорами по стенам грота.',
    fireSummary:
      'Самая горячая точка маршрута над природной трещиной. Глубокое инфракрасное тепло базальта прогревает мышцы за 15 минут без духоты.',
    testimonialQuote:
      'Контраст между прохладной лагуной и раскалённым базальтовым гротом ощущается как перезагрузка нервной системы с точностью до минуты.',
    testimonialAuthor: 'Максим Ветров',
    testimonialRole: 'Основатель дизайн-бюро FormaLab',
  },
  {
    id: 'mirror-jetty',
    label: '03',
    waterName: 'Зеркальный Причал',
    fireName: 'Мост Искр',
    coordinates: '14°21′N · 121°06′E',
    x: 425,
    y: 235,
    waterTemp: '28,5 °C',
    fireTemp: '64,0 °C',
    depthOrHeat: 'Глубина 2,4 м · Мелководный шельф',
    fireDepthOrHeat: 'Открытый очаг · Тёплый восходящий бриз',
    duration: '75 минут',
    waterSummary:
      'Протяжённый плавучий настил для неспешных прогулок босиком по тёплому тику и вечерней чайной дегустации под открытым небом.',
    fireSummary:
      'Обзорная площадка на восточной кромке, где тёплые потоки воздуха поднимают тонкие искры и открывают панораму всего заповедника.',
    testimonialQuote:
      'Редкий пример места, где инженерная точность незаметна: просто идёшь по воде, слышишь плеск и полностью теряешь ощущение города.',
    testimonialAuthor: 'Екатерина Морозова',
    testimonialRole: 'Куратор выставок, Дом Культуры',
  },
  {
    id: 'vapor-observatory',
    label: '04',
    waterName: 'Обсерватория Тишины',
    fireName: 'Башня Пепла и Пара',
    coordinates: '14°20′N · 121°04′E',
    x: 205,
    y: 255,
    waterTemp: '26,9 °C',
    fireTemp: '82,5 °C',
    depthOrHeat: 'Глубина 5,1 м · Акустическая зона',
    fireDepthOrHeat: 'Камера дымной ароматерапии · Кедр и ветивер',
    duration: '120 минут',
    waterSummary:
      'Уединённый южный остров с панорамным куполом для наблюдения за звёздами, отражающимися в тёмной воде лагуны.',
    fireSummary:
      'Вертикальная ротонда с мягким дымом гималайского кедра и тёплыми каменными лежаками для финального этапа термального ритуала.',
    testimonialQuote:
      'После двух часов в Обсерватории сон восстановился впервые за полгода. Акустика воды и света продумана до мельчайших деталей.',
    testimonialAuthor: 'Дмитрий Кравцов',
    testimonialRole: 'Композитор и саунд-дизайнер',
  },
];
