export type MonthKey = `${number}-${string}`;

export type TileType = 'trade' | 'up' | 'down' | 'card';

export type BoardArea = 'kabutocho' | 'shibuya' | 'osaka' | 'nagoya' | 'global';

export interface BoardNode {
  id: number;
  type: TileType;
  area: BoardArea;
  label?: string;
  isLandmark?: boolean;
  x: number;
  y: number;
  next: number[];
}

export interface IndexMonthly {
  ym: MonthKey;
  nikkei: number;
  topix: number;
  dow: number;
  nasdaq: number;
}

export interface MarketHistoryEntry {
  fromYm: MonthKey;
  label: string;
}

export interface StockSplit {
  ym: MonthKey;
  ratio: number;
}

export interface DelistingInfo {
  ym: MonthKey;
  reason: 'bankruptcy' | 'scandal' | 'tob' | 'mbo';
  buyoutPrice?: number;
  message: string;
}

export interface StockDefinition {
  code: string;
  name: string;
  sector: string;
  icon: string;
  listedYm: MonthKey;
  delisted?: DelistingInfo;
  marketHistory: MarketHistoryEntry[];
  dividendMonths: number[];
  dividendYieldAnnual: number;
  splits?: StockSplit[];
  prices: Record<string, number>;
}

export interface CheckpointEvent {
  id: string;
  ym: MonthKey;
  title: string;
  description: string;
  /** Additional shock applied to player's portfolio/cash if accepted */
  portfolioShockPct: number;
  cashShock: number;
}

export type CardEffectType =
  | 'checkpoint_evade'
  | 'trade_reroll'
  | 'trade_cancel'
  | 'leverage_2x'
  | 'dividend_boost'
  | 'discount_buy';

export interface CardDefinition {
  id: string;
  name: string;
  category: 'defense' | 'attack';
  rarity: 'common' | 'rare';
  maxPerGame?: number;
  description: string;
  shortEffect: string;
  effectType: CardEffectType;
  iconPath: string;
}

export interface CardInstance {
  uid: string;
  cardId: string;
}

export interface Holding {
  code: string;
  shares: number;
  avgCost: number;
  boughtYm: MonthKey;
}

export interface AssetSnapshot {
  ym: MonthKey;
  totalAssets: number;
  cash: number;
  stockValue: number;
  eventTag?: string;
}

export interface PlayerState {
  id: string;
  name: string;
  position: number;
  cash: number;
  holdings: Holding[];
  cards: CardInstance[];
  /** Remaining months for active buffs */
  leverageMonthsLeft: number;
  dividendBoostActive: boolean;
  discountBuyActive: boolean;
  /** Stats for result screen */
  tradeCount: number;
  checkpointEvadedCount: number;
  maxTotalAssets: number;
  history: AssetSnapshot[];
}

export type TradeActionType = 'BUY' | 'SELL' | 'SWAP';

export interface PendingTrade {
  action: TradeActionType;
  sellStock?: {
    code: string;
    name: string;
    marketLabel: string;
    icon: string;
    shares: number;
    unitPrice: number;
    proceeds: number;
    costBasis: number;
    realizedPnl: number;
    realizedPnlPct: number;
  };
  buyStock?: {
    code: string;
    name: string;
    marketLabel: string;
    icon: string;
    shares: number;
    unitPrice: number;
    originalUnitPrice: number;
    totalCost: number;
    discounted: boolean;
  };
  rerolledCount: number;
}

export interface ToastEvent {
  id: string;
  title: string;
  subtitle: string;
  amountText?: string;
  isPositive: boolean;
  tone: 'gold' | 'red' | 'green' | 'blue';
  iconPath?: string;
  detail?: string;
}

export type TurnPhase =
  | 'title'
  | 'idle'
  | 'rolling'
  | 'choosing_branch'
  | 'moving'
  | 'trade_modal'
  | 'event_toast'
  | 'checkpoint_modal'
  | 'result';

export interface GameConfig {
  initialCash: number;
  debtLimit: number;
  buyBudgetMin: number;
  buyBudgetMax: number;
  maxCardsInHand: number;
}

export interface GameState {
  phase: TurnPhase;
  playYears: 3 | 5 | 10;
  totalMonths: number;
  turnIndex: number; // 0 .. totalMonths - 1
  startYm: MonthKey;
  currentYm: MonthKey;
  players: PlayerState[];
  activePlayerIndex: number;
  diceValue: number | null;
  remainingSteps: number;
  branchChoices: number[];
  rareCheckpointCardIssued: boolean;
  pendingTrade: PendingTrade | null;
  pendingCheckpoint: CheckpointEvent | null;
  toastQueue: ToastEvent[];
  currentNews: string;
}
