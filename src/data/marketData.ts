import type { CheckpointEvent, IndexMonthly, MonthKey, StockDefinition } from '../types/game';

/** Generate all 252 MonthKeys from 2005-01 to 2025-12 */
export const ALL_MONTHS: MonthKey[] = [];
for (let y = 2005; y <= 2025; y++) {
  for (let m = 1; m <= 12; m++) {
    ALL_MONTHS.push(`${y}-${String(m).padStart(2, '0')}` as MonthKey);
  }
}

export function formatYmJa(ym: MonthKey): string {
  const [y, m] = ym.split('-');
  return `${y}年${Number(m)}月`;
}

export function getMonthNumber(ym: MonthKey): number {
  return Number(ym.split('-')[1]);
}

export function addMonths(ym: MonthKey, delta: number): MonthKey {
  const idx = ALL_MONTHS.indexOf(ym);
  if (idx === -1) return ALL_MONTHS[0];
  const next = Math.max(0, Math.min(ALL_MONTHS.length - 1, idx + delta));
  return ALL_MONTHS[next];
}

/** Deterministic PRNG for smooth realistic monthly interpolation between historical anchor points */
function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1; // -1 .. 1
}

function interpolateSeries(
  anchors: Record<string, number>,
  seedBase: number,
  volatility: number,
  roundStep = 10
): Record<string, number> {
  const sortedKeys = Object.keys(anchors).sort();
  const result: Record<string, number> = {};

  for (let i = 0; i < ALL_MONTHS.length; i++) {
    const ym = ALL_MONTHS[i];
    if (ym < sortedKeys[0] || ym > sortedKeys[sortedKeys.length - 1]) continue;

    if (anchors[ym] !== undefined) {
      result[ym] = anchors[ym];
      continue;
    }

    // Find surrounding anchors
    let prevKey = sortedKeys[0];
    let nextKey = sortedKeys[sortedKeys.length - 1];
    for (let k = 0; k < sortedKeys.length - 1; k++) {
      if (sortedKeys[k] <= ym && ym <= sortedKeys[k + 1]) {
        prevKey = sortedKeys[k];
        nextKey = sortedKeys[k + 1];
        break;
      }
    }

    const pIdx = ALL_MONTHS.indexOf(prevKey as MonthKey);
    const nIdx = ALL_MONTHS.indexOf(nextKey as MonthKey);
    const t = nIdx === pIdx ? 0 : (i - pIdx) / (nIdx - pIdx);
    const base = anchors[prevKey] * (1 - t) + anchors[nextKey] * t;
    // Fade noise near anchor endpoints
    const envelope = Math.sin(t * Math.PI);
    const noise = seededNoise(seedBase + i * 3.17) * volatility * envelope;
    const raw = Math.max(roundStep, base * (1 + noise));
    result[ym] = Math.round(raw / roundStep) * roundStep;
  }

  return result;
}

// Historical anchor trajectories for the 4 major indices (2005-2025)
const NIKKEI_SERIES = interpolateSeries(
  {
    '2005-01': 11390,
    '2006-04': 16910,
    '2007-06': 18140,
    '2008-08': 13070,
    '2008-09': 11260,
    '2009-02': 7570,
    '2010-04': 11060,
    '2011-03': 9760,
    '2012-10': 8930,
    '2013-05': 13770,
    '2015-06': 20240,
    '2015-08': 18890,
    '2016-06': 15580,
    '2018-09': 24120,
    '2019-12': 23660,
    '2020-03': 18920,
    '2021-02': 28970,
    '2022-06': 26390,
    '2023-06': 33190,
    '2024-03': 40370,
    '2024-08': 38650,
    '2025-12': 42800,
  },
  101,
  0.035,
  10
);

const TOPIX_SERIES = interpolateSeries(
  {
    '2005-01': 1146,
    '2006-04': 1716,
    '2007-06': 1775,
    '2008-09': 1087,
    '2009-02': 756,
    '2011-03': 869,
    '2012-10': 742,
    '2015-06': 1630,
    '2016-06': 1246,
    '2018-09': 1817,
    '2020-03': 1403,
    '2021-09': 2030,
    '2022-06': 1871,
    '2023-06': 2289,
    '2024-03': 2769,
    '2024-08': 2712,
    '2025-12': 2980,
  },
  202,
  0.032,
  1
);

const DOW_SERIES = interpolateSeries(
  {
    '2005-01': 10490,
    '2007-10': 13930,
    '2008-09': 10850,
    '2009-02': 7060,
    '2011-03': 12320,
    '2013-12': 16580,
    '2015-08': 16530,
    '2016-06': 17930,
    '2018-09': 26460,
    '2020-03': 21920,
    '2021-12': 36340,
    '2022-06': 30780,
    '2023-12': 37690,
    '2024-08': 41560,
    '2025-12': 44900,
  },
  303,
  0.03,
  10
);

const NASDAQ_SERIES = interpolateSeries(
  {
    '2005-01': 2062,
    '2007-10': 2859,
    '2008-09': 2091,
    '2009-02': 1378,
    '2011-03': 2781,
    '2013-12': 4177,
    '2015-08': 4777,
    '2016-06': 4843,
    '2018-09': 8046,
    '2020-03': 7700,
    '2021-11': 15538,
    '2022-06': 11029,
    '2023-12': 15011,
    '2024-08': 17714,
    '2025-12': 20450,
  },
  404,
  0.04,
  1
);

export const INDICES_DATA: Record<string, IndexMonthly> = Object.fromEntries(
  ALL_MONTHS.map((ym) => [
    ym,
    {
      ym,
      nikkei: NIKKEI_SERIES[ym],
      topix: TOPIX_SERIES[ym],
      dow: DOW_SERIES[ym],
      nasdaq: NASDAQ_SERIES[ym],
    },
  ])
);

export const STOCKS_DATA: StockDefinition[] = [
  {
    code: '6758',
    name: 'ソニーグループ',
    sector: '電気機器',
    icon: '🎮',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.01,
    splits: [{ ym: '2024-10', ratio: 5 }],
    prices: interpolateSeries(
      {
        '2005-01': 3950,
        '2007-05': 6700,
        '2008-09': 3180,
        '2009-02': 1620,
        '2012-11': 820,
        '2015-04': 3750,
        '2018-09': 6950,
        '2020-03': 6400,
        '2021-12': 14450,
        '2024-09': 13900,
        '2024-10': 2820,
        '2025-12': 3650,
      },
      1001,
      0.06,
      10
    ),
  },
  {
    code: '7203',
    name: 'トヨタ自動車',
    sector: '輸送用機器',
    icon: '🚗',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.028,
    splits: [{ ym: '2021-10', ratio: 5 }],
    prices: interpolateSeries(
      {
        '2005-01': 4050,
        '2007-02': 8250,
        '2008-09': 4350,
        '2009-02': 3050,
        '2011-03': 3350,
        '2015-03': 8400,
        '2018-09': 7100,
        '2020-03': 6500,
        '2021-09': 10000,
        '2021-10': 2000,
        '2024-03': 3790,
        '2024-08': 2750,
        '2025-12': 3150,
      },
      1002,
      0.05,
      10
    ),
  },
  {
    code: '7974',
    name: '任天堂',
    sector: 'その他製品',
    icon: '🕹️',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.026,
    splits: [{ ym: '2022-10', ratio: 10 }],
    prices: interpolateSeries(
      {
        '2005-01': 11800,
        '2007-10': 70500,
        '2008-09': 42800,
        '2012-07': 8500,
        '2016-07': 27800,
        '2018-01': 48500,
        '2020-03': 41700,
        '2021-05': 68500,
        '2022-09': 58500,
        '2022-10': 6050,
        '2024-08': 8100,
        '2025-12': 10800,
      },
      1003,
      0.075,
      10
    ),
  },
  {
    code: '9984',
    name: 'ソフトバンクG',
    sector: '情報・通信',
    icon: '📡',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.006,
    splits: [{ ym: '2019-06', ratio: 2 }],
    prices: interpolateSeries(
      {
        '2005-01': 1550,
        '2006-01': 4500,
        '2008-09': 1620,
        '2009-02': 1080,
        '2013-12': 9200,
        '2018-09': 11400,
        '2019-05': 10200,
        '2019-06': 5150,
        '2020-03': 3800,
        '2021-03': 9350,
        '2022-06': 5240,
        '2024-07': 11400,
        '2024-08': 8450,
        '2025-12': 10200,
      },
      1004,
      0.09,
      10
    ),
  },
  {
    code: '4751',
    name: 'サイバーエージェント',
    sector: 'サービス業',
    icon: '📱',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: 'マザーズ' },
      { fromYm: '2014-09', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [9],
    dividendYieldAnnual: 0.014,
    splits: [{ ym: '2021-04', ratio: 4 }],
    prices: interpolateSeries(
      {
        '2005-01': 980,
        '2006-01': 2600,
        '2008-09': 1280,
        '2009-02': 650,
        '2014-09': 2450,
        '2018-06': 6500,
        '2020-03': 4200,
        '2021-03': 7800,
        '2021-04': 2050,
        '2023-06': 1050,
        '2025-12': 1250,
      },
      1005,
      0.08,
      10
    ),
  },
  {
    code: '9983',
    name: 'ファーストリテイリング',
    sector: '小売業',
    icon: '👕',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [2, 8],
    dividendYieldAnnual: 0.009,
    splits: [{ ym: '2023-03', ratio: 3 }],
    prices: interpolateSeries(
      {
        '2005-01': 7200,
        '2008-09': 11800,
        '2012-10': 17500,
        '2015-07': 58000,
        '2016-06': 27500,
        '2020-03': 44200,
        '2021-02': 104000,
        '2023-02': 82500,
        '2023-03': 28800,
        '2024-08': 46500,
        '2025-12': 52000,
      },
      1006,
      0.06,
      10
    ),
  },
  {
    code: '6861',
    name: 'キーエンス',
    sector: '電気機器',
    icon: '🤖',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.005,
    splits: [{ ym: '2019-11', ratio: 2 }],
    prices: interpolateSeries(
      {
        '2005-01': 22500,
        '2008-09': 20500,
        '2009-02': 15200,
        '2015-06': 65000,
        '2019-10': 72000,
        '2019-11': 37500,
        '2020-03': 34800,
        '2021-09': 72500,
        '2022-06': 46400,
        '2024-08': 68500,
        '2025-12': 71200,
      },
      1007,
      0.055,
      10
    ),
  },
  {
    code: '8306',
    name: '三菱UFJ FG',
    sector: '銀行業',
    icon: '🏦',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.036,
    prices: interpolateSeries(
      {
        '2005-01': 980,
        '2006-04': 1850,
        '2008-09': 860,
        '2009-02': 440,
        '2012-06': 350,
        '2015-06': 880,
        '2020-03': 405,
        '2022-06': 730,
        '2023-12': 1210,
        '2024-07': 1760,
        '2024-08': 1540,
        '2025-12': 2050,
      },
      1008,
      0.055,
      5
    ),
  },
  {
    code: '8035',
    name: '東京エレクトロン',
    sector: '電気機器',
    icon: '💻',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.022,
    splits: [{ ym: '2023-04', ratio: 3 }],
    prices: interpolateSeries(
      {
        '2005-01': 5900,
        '2007-06': 9200,
        '2008-09': 4600,
        '2009-02': 3200,
        '2015-06': 8100,
        '2018-03': 21500,
        '2020-03': 20400,
        '2021-12': 66200,
        '2023-03': 48000,
        '2023-04': 15900,
        '2024-03': 39500,
        '2024-08': 26000,
        '2025-12': 29800,
      },
      1009,
      0.075,
      10
    ),
  },
  {
    code: '6920',
    name: 'レーザーテック',
    sector: '電気機器',
    icon: '🔬',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: 'JASDAQ' },
      { fromYm: '2012-12', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [6, 12],
    dividendYieldAnnual: 0.008,
    prices: interpolateSeries(
      {
        '2005-01': 280,
        '2008-09': 190,
        '2012-12': 420,
        '2017-12': 1600,
        '2020-03': 5400,
        '2021-12': 35200,
        '2022-06': 16100,
        '2024-05': 43500,
        '2024-08': 28500,
        '2025-12': 22000,
      },
      1010,
      0.1,
      10
    ),
  },
  {
    code: '4755',
    name: '楽天グループ',
    sector: 'サービス業',
    icon: '🛍️',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: 'ヘラクレス' },
      { fromYm: '2010-10', label: 'JASDAQ' },
      { fromYm: '2013-12', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [12],
    dividendYieldAnnual: 0.005,
    prices: interpolateSeries(
      {
        '2005-01': 920,
        '2006-01': 1250,
        '2008-09': 510,
        '2013-12': 1560,
        '2015-04': 2250,
        '2020-03': 830,
        '2021-03': 1340,
        '2023-06': 495,
        '2024-08': 960,
        '2025-12': 1120,
      },
      1011,
      0.08,
      5
    ),
  },
  {
    code: '4661',
    name: 'オリエンタルランド',
    sector: 'サービス業',
    icon: '🏰',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.004,
    splits: [{ ym: '2023-04', ratio: 5 }],
    prices: interpolateSeries(
      {
        '2005-01': 1750,
        '2008-09': 1620,
        '2011-03': 1680,
        '2015-03': 9200,
        '2019-12': 14800,
        '2020-03': 13800,
        '2023-03': 22500,
        '2023-04': 4650,
        '2024-01': 5600,
        '2025-12': 3900,
      },
      1012,
      0.045,
      10
    ),
  },
  {
    code: '6098',
    name: 'リクルートHD',
    sector: 'サービス業',
    icon: '💼',
    listedYm: '2014-10',
    marketHistory: [
      { fromYm: '2014-10', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.005,
    prices: interpolateSeries(
      {
        '2014-10': 1150,
        '2017-12': 2800,
        '2020-03': 2790,
        '2021-11': 7600,
        '2022-06': 3990,
        '2024-08': 9100,
        '2025-12': 11200,
      },
      1013,
      0.065,
      10
    ),
  },
  {
    code: '4385',
    name: 'メルカリ',
    sector: '情報・通信',
    icon: '📦',
    listedYm: '2018-06',
    marketHistory: [
      { fromYm: '2018-06', label: 'マザーズ' },
      { fromYm: '2022-04', label: 'グロース' },
      { fromYm: '2022-06', label: 'プライム' },
    ],
    dividendMonths: [],
    dividendYieldAnnual: 0,
    prices: interpolateSeries(
      {
        '2018-06': 4700,
        '2019-08': 2500,
        '2020-03': 2100,
        '2021-11': 7100,
        '2022-06': 1950,
        '2023-08': 3500,
        '2024-08': 2450,
        '2025-12': 2600,
      },
      1014,
      0.095,
      10
    ),
  },
  {
    code: '9205',
    name: '旧日本航空',
    sector: '空運業',
    icon: '✈️',
    listedYm: '2005-01',
    delisted: {
      ym: '2010-02',
      reason: 'bankruptcy',
      message: '会社更生法適用申請により上場廃止！保有株の価値が0円になりました…',
    },
    marketHistory: [{ fromYm: '2005-01', label: '東証一部' }],
    dividendMonths: [3],
    dividendYieldAnnual: 0,
    prices: interpolateSeries(
      {
        '2005-01': 310,
        '2007-06': 260,
        '2008-09': 220,
        '2009-09': 140,
        '2009-12': 67,
        '2010-01': 3,
      },
      1015,
      0.07,
      1
    ),
  },
  {
    code: '6502',
    name: '東芝',
    sector: '電気機器',
    icon: '⚡',
    listedYm: '2005-01',
    delisted: {
      ym: '2023-12',
      reason: 'tob',
      buyoutPrice: 4620,
      message: '国内連合によるTOB成立！1株 4,620円で強制現金化されました！',
    },
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2017-08', label: '東証二部' },
      { fromYm: '2021-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.015,
    prices: interpolateSeries(
      {
        '2005-01': 4400,
        '2007-07': 11200,
        '2008-09': 4800,
        '2015-05': 4300,
        '2015-12': 2400,
        '2017-02': 1950,
        '2020-03': 2400,
        '2021-06': 4800,
        '2023-11': 4600,
      },
      1016,
      0.08,
      10
    ),
  },
  {
    code: '4581',
    name: '大正製薬HD',
    sector: '医薬品',
    icon: '💊',
    listedYm: '2011-10',
    delisted: {
      ym: '2024-04',
      reason: 'mbo',
      buyoutPrice: 8620,
      message: 'MBO成立により上場廃止！プレミアム価格 8,620円で強制現金化！',
    },
    marketHistory: [
      { fromYm: '2011-10', label: '東証一部' },
      { fromYm: '2022-04', label: 'スタンダード' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.018,
    prices: interpolateSeries(
      {
        '2011-10': 6100,
        '2015-06': 8300,
        '2018-09': 13400,
        '2020-03': 6600,
        '2023-10': 5550,
        '2023-12': 8600,
        '2024-03': 8620,
      },
      1017,
      0.05,
      10
    ),
  },
  {
    code: '4063',
    name: '信越化学工業',
    sector: '化学',
    icon: '🧪',
    listedYm: '2005-01',
    marketHistory: [
      { fromYm: '2005-01', label: '東証一部' },
      { fromYm: '2022-04', label: 'プライム' },
    ],
    dividendMonths: [3, 9],
    dividendYieldAnnual: 0.02,
    splits: [{ ym: '2023-04', ratio: 5 }],
    prices: interpolateSeries(
      {
        '2005-01': 4100,
        '2007-06': 8600,
        '2008-09': 5200,
        '2012-06': 4100,
        '2018-01': 12900,
        '2020-03': 10700,
        '2023-03': 20500,
        '2023-04': 4150,
        '2024-03': 6550,
        '2025-12': 5950,
      },
      1018,
      0.05,
      10
    ),
  },
];

export const STOCK_MAP: Record<string, StockDefinition> = Object.fromEntries(
  STOCKS_DATA.map((s) => [s.code, s])
);

export const CHECKPOINT_EVENTS: CheckpointEvent[] = [
  {
    id: 'lehman_2008_09',
    ym: '2008-09',
    title: 'リーマンショック',
    description: '米リーマン・ブラザーズが経営破綻！世界同時株安と信用収縮が市場を襲う…',
    portfolioShockPct: -0.14,
    cashShock: -600000,
  },
  {
    id: 'tohoku_2011_03',
    ym: '2011-03',
    title: '東日本大震災',
    description: '未曾有の大震災が発生。サプライチェーン寸断と先行き不透明感で急落…',
    portfolioShockPct: -0.11,
    cashShock: -400000,
  },
  {
    id: 'china_2015_08',
    ym: '2015-08',
    title: 'チャイナショック',
    description: '人民元切り下げと中国株急落をきっかけに世界市場が連鎖安！',
    portfolioShockPct: -0.09,
    cashShock: -350000,
  },
  {
    id: 'brexit_2016_06',
    ym: '2016-06',
    title: 'ブレグジット・ショック',
    description: '英国のEU離脱決定で急激な円高・株安が同時進行！',
    portfolioShockPct: -0.08,
    cashShock: -300000,
  },
  {
    id: 'corona_2020_03',
    ym: '2020-03',
    title: 'コロナショック',
    description: '世界的なパンデミックと都市封鎖で市場はパニック売りに…',
    portfolioShockPct: -0.13,
    cashShock: -500000,
  },
  {
    id: 'rate_shock_2022_06',
    ym: '2022-06',
    title: '米急激利上げ・円安ショック',
    description: 'FRBの大幅利上げでグロース株を中心に強烈な逆風が吹く！',
    portfolioShockPct: -0.09,
    cashShock: -350000,
  },
  {
    id: 'reiwa_bm_2024_08',
    ym: '2024-08',
    title: '令和のブラックマンデー',
    description: '日銀利上げと米景気減速懸念で日経平均が過去最大の下げ幅を記録！',
    portfolioShockPct: -0.11,
    cashShock: -450000,
  },
];

export const CHECKPOINT_BY_YM: Record<string, CheckpointEvent> = Object.fromEntries(
  CHECKPOINT_EVENTS.map((ev) => [ev.ym, ev])
);

export const MONTHLY_NEWS_HEADLINES: Record<string, string> = {
  '2005-09': '郵政解散総選挙で与党圧勝！海外勢の日本株買いが加速！',
  '2006-01': 'ライブドア・ショック発生、新興市場に激しい売り注文！',
  '2007-08': '米サブプライムローン問題が表面化、金融市場に警戒感。',
  '2008-09': '【速報】米リーマン破綻！兜町にパニック売りが殺到中！',
  '2009-03': '日経平均バブル後安値圏から反発の兆し、底打ちなるか？',
  '2010-02': '旧日本航空が上場廃止、企業再生の荒波が続く。',
  '2010-10': '大証ヘラクレスとJASDAQが統合、新興市場が再編！',
  '2011-03': '【速報】東日本大震災発生、東京市場は記録的な乱高下。',
  '2012-12': '政権交代と大胆な金融緩和への期待でアベノミクス相場始動！',
  '2013-04': '日銀「異次元緩和」発表！円安・株高トレンドが鮮明に！',
  '2014-10': 'リクルートHDが新規上場！大型IPOに個人投資家も注目。',
  '2015-08': '【速報】中国株急落、チャイナショックで世界同時安。',
  '2016-06': '【速報】英国EU離脱決定！為替は一時100円割れの大波乱。',
  '2018-06': 'メルカリが東証マザーズ上場！ユニコーン銘柄に熱い視線。',
  '2020-03': '【速報】コロナショック直撃！各国中央銀行が緊急緩和へ。',
  '2021-02': '日経平均30年ぶりに3万円の大台を突破！',
  '2022-04': '東証市場区分が再編！プライム・スタンダード・グロースへ移行。',
  '2022-06': '米インフレと大幅利上げ、急激な円安が日本経済を揺さぶる。',
  '2023-12': '東芝がTOB成立で上場廃止、74年の上場歴史に幕。',
  '2024-03': '日経平均が史上初の4万円突破！新NISA資金も流入中！',
  '2024-08': '【速報】日経平均が歴史的暴落、翌日には急反発の大荒れ相場！',
  '2025-06': 'AI・半導体関連と金利正常化で銘柄間の二極化が進行中！',
};

export function getMarketLabelForStock(stock: StockDefinition, ym: MonthKey): string {
  let label = stock.marketHistory[0]?.label ?? '東証';
  for (const h of stock.marketHistory) {
    if (h.fromYm <= ym) {
      label = h.label;
    }
  }
  return label;
}

export function isStockListedAt(stock: StockDefinition, ym: MonthKey): boolean {
  if (ym < stock.listedYm) return false;
  if (stock.delisted && ym >= stock.delisted.ym) return false;
  return stock.prices[ym] !== undefined;
}

export function getStockPrice(code: string, ym: MonthKey): number {
  const stock = STOCK_MAP[code];
  if (!stock) return 0;
  return stock.prices[ym] ?? 0;
}

export function getNewsForMonth(ym: MonthKey): string {
  if (MONTHLY_NEWS_HEADLINES[ym]) return MONTHLY_NEWS_HEADLINES[ym];
  const prevYm = addMonths(ym, -1);
  const curr = INDICES_DATA[ym];
  const prev = INDICES_DATA[prevYm];
  if (curr && prev && prev.nikkei > 0) {
    const diffPct = ((curr.nikkei - prev.nikkei) / prev.nikkei) * 100;
    if (diffPct >= 3) {
      return `${formatYmJa(ym)}：日経平均が前月比+${diffPct.toFixed(1)}%と力強い上昇！投資家心理が好転。`;
    }
    if (diffPct <= -3) {
      return `${formatYmJa(ym)}：日経平均が前月比${diffPct.toFixed(1)}%と軟調展開。押し目買いか様子見か。`;
    }
  }
  return `${formatYmJa(ym)}：兜町では決算と海外市場の動向を見極める展開が続いています。`;
}
