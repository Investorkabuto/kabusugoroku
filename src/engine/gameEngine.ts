import { BOARD_NODE_MAP } from '../data/boardData';
import { CARD_DEFINITIONS, COMMON_CARD_IDS, RARE_CHECKPOINT_CARD_ID } from '../data/cardsData';
import {
  ALL_MONTHS,
  CHECKPOINT_BY_YM,
  INDICES_DATA,
  STOCKS_DATA,
  STOCK_MAP,
  addMonths,
  getMarketLabelForStock,
  getMonthNumber,
  getNewsForMonth,
  getStockPrice,
  isStockListedAt,
} from '../data/marketData';
import type {
  GameConfig,
  GameState,
  Holding,
  MonthKey,
  PendingTrade,
  PlayerState,
  ToastEvent,
  TradeActionType,
} from '../types/game';

export const DEFAULT_GAME_CONFIG: GameConfig = {
  initialCash: 10_000_000,
  debtLimit: -10_000_000,
  buyBudgetMin: 2_000_000,
  buyBudgetMax: 3_200_000,
  maxCardsInHand: 5,
};

let uidCounter = 1;
function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function calcStockValue(holdings: Holding[], ym: MonthKey): number {
  return holdings.reduce((sum, h) => sum + Math.round(h.shares * getStockPrice(h.code, ym)), 0);
}

export function calcTotalAssets(player: PlayerState, ym: MonthKey): number {
  return player.cash + calcStockValue(player.holdings, ym);
}

export function formatYenMan(amount: number, withSign = false): string {
  const absMan = Math.round(Math.abs(amount) / 10_000);
  const sign = amount < 0 ? '-' : withSign && amount > 0 ? '+' : '';
  return `${sign}¥${absMan.toLocaleString()}万`;
}

export function getIndexChanges(ym: MonthKey): {
  nikkei: { value: number; pct: number };
  topix: { value: number; pct: number };
  dow: { value: number; pct: number };
  nasdaq: { value: number; pct: number };
} {
  const curr = INDICES_DATA[ym] ?? INDICES_DATA[ALL_MONTHS[0]];
  const prevYm = addMonths(ym, -1);
  const prev = INDICES_DATA[prevYm] ?? curr;
  const pct = (c: number, p: number) => (p > 0 ? ((c - p) / p) * 100 : 0);
  return {
    nikkei: { value: curr.nikkei, pct: pct(curr.nikkei, prev.nikkei) },
    topix: { value: curr.topix, pct: pct(curr.topix, prev.topix) },
    dow: { value: curr.dow, pct: pct(curr.dow, prev.dow) },
    nasdaq: { value: curr.nasdaq, pct: pct(curr.nasdaq, prev.nasdaq) },
  };
}

export function createInitialGameState(playYears: 3 | 5 | 10): GameState {
  const totalMonths = playYears * 12;
  const maxStartIdx = Math.max(0, ALL_MONTHS.length - totalMonths - 1);
  const startIdx = Math.floor(Math.random() * (maxStartIdx + 1));
  const startYm = ALL_MONTHS[startIdx];

  const initialPlayer: PlayerState = {
    id: 'p1',
    name: 'プレイヤー1',
    position: 0,
    cash: DEFAULT_GAME_CONFIG.initialCash,
    holdings: [],
    cards: [
      { uid: nextUid('card'), cardId: 'trade_reroll' },
      { uid: nextUid('card'), cardId: 'dividend_boost' },
    ],
    leverageMonthsLeft: 0,
    dividendBoostActive: false,
    discountBuyActive: false,
    tradeCount: 0,
    checkpointEvadedCount: 0,
    maxTotalAssets: DEFAULT_GAME_CONFIG.initialCash,
    history: [
      {
        ym: startYm,
        totalAssets: DEFAULT_GAME_CONFIG.initialCash,
        cash: DEFAULT_GAME_CONFIG.initialCash,
        stockValue: 0,
      },
    ],
  };

  return {
    phase: 'idle',
    playYears,
    totalMonths,
    turnIndex: 0,
    startYm,
    currentYm: startYm,
    players: [initialPlayer],
    activePlayerIndex: 0,
    diceValue: null,
    remainingSteps: 0,
    branchChoices: [],
    rareCheckpointCardIssued: false,
    pendingTrade: null,
    pendingCheckpoint: null,
    toastQueue: [],
    currentNews: getNewsForMonth(startYm),
  };
}

export function getActivePlayer(state: GameState): PlayerState {
  return state.players[state.activePlayerIndex];
}

function updateActivePlayer(
  state: GameState,
  updater: (player: PlayerState) => PlayerState
): GameState {
  const players = state.players.map((p, idx) =>
    idx === state.activePlayerIndex ? updater(p) : p
  );
  return { ...state, players };
}

/** Generate a random BUY / SELL / SWAP trade proposal */
export function buildRandomTrade(
  player: PlayerState,
  ym: MonthKey,
  rerolledCount = 0
): PendingTrade {
  const listed = STOCKS_DATA.filter((s) => isStockListedAt(s, ym));
  const canBuy = player.cash - DEFAULT_GAME_CONFIG.buyBudgetMin >= DEFAULT_GAME_CONFIG.debtLimit;

  let action: TradeActionType;
  if (player.holdings.length === 0) {
    action = 'BUY';
  } else if (!canBuy) {
    action = Math.random() < 0.65 ? 'SELL' : 'SWAP';
  } else {
    const r = Math.random();
    if (r < 0.4) action = 'BUY';
    else if (r < 0.7) action = 'SELL';
    else action = 'SWAP';
  }

  let sellStock: PendingTrade['sellStock'];
  let buyStock: PendingTrade['buyStock'];

  if (action === 'SELL' || action === 'SWAP') {
    const holding = player.holdings[Math.floor(Math.random() * player.holdings.length)];
    const def = STOCK_MAP[holding.code];
    const unitPrice = getStockPrice(holding.code, ym);
    const proceeds = Math.round(holding.shares * unitPrice);
    const costBasis = Math.round(holding.shares * holding.avgCost);
    const rawPnl = proceeds - costBasis;
    const realizedPnl = player.leverageMonthsLeft > 0 ? rawPnl * 2 : rawPnl;
    const realizedPnlPct = costBasis > 0 ? (realizedPnl / costBasis) * 100 : 0;

    sellStock = {
      code: holding.code,
      name: def?.name ?? holding.code,
      marketLabel: def ? getMarketLabelForStock(def, ym) : '東証',
      icon: def?.icon ?? '📈',
      shares: holding.shares,
      unitPrice,
      proceeds,
      costBasis,
      realizedPnl,
      realizedPnlPct,
    };
  }

  if (action === 'BUY' || action === 'SWAP') {
    const excludeCode = sellStock?.code;
    const candidates = listed.filter((s) => s.code !== excludeCode);
    const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? listed[0];
    const originalUnitPrice = getStockPrice(picked.code, ym);
    const discounted = player.discountBuyActive;
    const unitPrice = discounted ? Math.max(1, Math.round(originalUnitPrice * 0.8)) : originalUnitPrice;

    const targetBudget =
      action === 'SWAP' && sellStock
        ? Math.max(DEFAULT_GAME_CONFIG.buyBudgetMin, sellStock.proceeds)
        : Math.round(
            (DEFAULT_GAME_CONFIG.buyBudgetMin +
              Math.random() * (DEFAULT_GAME_CONFIG.buyBudgetMax - DEFAULT_GAME_CONFIG.buyBudgetMin)) /
              100_000
          ) * 100_000;

    const shares = Math.max(1, Math.round(targetBudget / Math.max(1, unitPrice)));
    const totalCost = shares * unitPrice;

    buyStock = {
      code: picked.code,
      name: picked.name,
      marketLabel: getMarketLabelForStock(picked, ym),
      icon: picked.icon,
      shares,
      unitPrice,
      originalUnitPrice,
      totalCost,
      discounted,
    };
  }

  return {
    action,
    sellStock,
    buyStock,
    rerolledCount,
  };
}

/** Step player forward 1 tile (or pause for branch choice) */
export function advanceOneStep(state: GameState): GameState {
  if (state.remainingSteps <= 0) {
    return triggerTileLanding(state);
  }
  const player = getActivePlayer(state);
  const currentNode = BOARD_NODE_MAP[player.position];
  if (!currentNode) return state;

  if (currentNode.next.length > 1) {
    return {
      ...state,
      phase: 'choosing_branch',
      branchChoices: currentNode.next,
    };
  }

  const nextId = currentNode.next[0];
  const nextRemaining = state.remainingSteps - 1;
  const moved = updateActivePlayer(state, (p) => ({ ...p, position: nextId }));

  if (nextRemaining === 0) {
    return triggerTileLanding({ ...moved, remainingSteps: 0, branchChoices: [] });
  }
  return {
    ...moved,
    phase: 'moving',
    remainingSteps: nextRemaining,
    branchChoices: [],
  };
}

export function chooseBranch(state: GameState, targetNodeId: number): GameState {
  if (state.phase !== 'choosing_branch') return state;
  const nextRemaining = state.remainingSteps - 1;
  const moved = updateActivePlayer(state, (p) => ({ ...p, position: targetNodeId }));
  if (nextRemaining <= 0) {
    return triggerTileLanding({ ...moved, remainingSteps: 0, branchChoices: [] });
  }
  return {
    ...moved,
    phase: 'moving',
    remainingSteps: nextRemaining,
    branchChoices: [],
  };
}

const UP_EVENTS = [
  { title: '好決算サプライズ！', subtitle: '市場に買い注文殺到・臨時ボーナス', min: 400_000, max: 1_100_000 },
  { title: 'アナリスト強気レポート！', subtitle: '投資家心理が急改善・配当特別加算', min: 350_000, max: 900_000 },
  { title: '自社株買い発表！', subtitle: '株主還元強化で臨時キャッシュ獲得', min: 500_000, max: 1_200_000 },
];

const DOWN_EVENTS = [
  { title: '業績下方修正…', subtitle: '悪材料で臨時出費が発生', min: 300_000, max: 850_000 },
  { title: '税金・手数料の精算', subtitle: '取引コストと諸税の支払い', min: 250_000, max: 700_000 },
  { title: '海外発の悪材料ニュース', subtitle: '短期的なポジション調整で損失', min: 350_000, max: 950_000 },
];

export function triggerTileLanding(state: GameState): GameState {
  const player = getActivePlayer(state);
  const node = BOARD_NODE_MAP[player.position];
  if (!node) return advanceMonth(state);

  if (node.type === 'trade') {
    const trade = buildRandomTrade(player, state.currentYm, 0);
    return {
      ...state,
      phase: 'trade_modal',
      pendingTrade: trade,
    };
  }

  if (node.type === 'up') {
    const ev = UP_EVENTS[Math.floor(Math.random() * UP_EVENTS.length)];
    const baseAmount =
      Math.round((ev.min + Math.random() * (ev.max - ev.min)) / 50_000) * 50_000;
    const multiplier = player.leverageMonthsLeft > 0 ? 2 : 1;
    const finalAmount = baseAmount * multiplier;
    const updated = updateActivePlayer(state, (p) => ({ ...p, cash: p.cash + finalAmount }));
    const toast: ToastEvent = {
      id: nextUid('toast'),
      title: ev.title,
      subtitle: multiplier === 2 ? `${ev.subtitle}（レバレッジ2倍！）` : ev.subtitle,
      amountText: `${formatYenMan(finalAmount, true)} 入金！`,
      isPositive: true,
      tone: 'red',
      iconPath: '/assets/parts/hud/icon_arrow_up_red.svg',
    };
    return {
      ...updated,
      phase: 'event_toast',
      toastQueue: [toast],
    };
  }

  if (node.type === 'down') {
    const ev = DOWN_EVENTS[Math.floor(Math.random() * DOWN_EVENTS.length)];
    const baseAmount =
      Math.round((ev.min + Math.random() * (ev.max - ev.min)) / 50_000) * 50_000;
    const multiplier = player.leverageMonthsLeft > 0 ? 2 : 1;
    const finalAmount = baseAmount * multiplier;
    const updated = updateActivePlayer(state, (p) => ({ ...p, cash: p.cash - finalAmount }));
    const toast: ToastEvent = {
      id: nextUid('toast'),
      title: ev.title,
      subtitle: multiplier === 2 ? `${ev.subtitle}（レバレッジ2倍…）` : ev.subtitle,
      amountText: `${formatYenMan(-finalAmount, true)} 出費`,
      isPositive: false,
      tone: 'green',
      iconPath: '/assets/parts/hud/icon_arrow_down_green.svg',
    };
    return {
      ...updated,
      phase: 'event_toast',
      toastQueue: [toast],
    };
  }

  // Card tile
  if (player.cards.length >= DEFAULT_GAME_CONFIG.maxCardsInHand) {
    const toast: ToastEvent = {
      id: nextUid('toast'),
      title: 'カード満タン！',
      subtitle: `手札上限（${DEFAULT_GAME_CONFIG.maxCardsInHand}枚）のため現金ボーナスに変換`,
      amountText: '+¥30万 入金！',
      isPositive: true,
      tone: 'gold',
      iconPath: '/assets/parts/game/fx_dividend_coins.svg',
    };
    return {
      ...updateActivePlayer(state, (p) => ({ ...p, cash: p.cash + 300_000 })),
      phase: 'event_toast',
      toastQueue: [toast],
    };
  }

  // Rare checkpoint evasion card: issued AT MOST ONCE per game (~22% chance on card tile until issued)
  const shouldDropRare = !state.rareCheckpointCardIssued && Math.random() < 0.22;
  const drawnCardId = shouldDropRare
    ? RARE_CHECKPOINT_CARD_ID
    : COMMON_CARD_IDS[Math.floor(Math.random() * COMMON_CARD_IDS.length)];
  const cardDef = CARD_DEFINITIONS[drawnCardId];

  const updated = updateActivePlayer(state, (p) => ({
    ...p,
    cards: [...p.cards, { uid: nextUid('card'), cardId: drawnCardId }],
  }));

  const toast: ToastEvent = {
    id: nextUid('toast'),
    title: shouldDropRare ? '超レアカード獲得！' : 'カードゲット！',
    subtitle: `${cardDef.name}（${cardDef.category === 'defense' ? '防御' : '攻撃'}）`,
    detail: cardDef.shortEffect,
    isPositive: true,
    tone: shouldDropRare ? 'gold' : 'blue',
    iconPath: cardDef.iconPath,
  };

  return {
    ...updated,
    rareCheckpointCardIssued: state.rareCheckpointCardIssued || shouldDropRare,
    phase: 'event_toast',
    toastQueue: [toast],
  };
}

/** Confirm the pending random trade and advance the month */
export function confirmPendingTrade(state: GameState): GameState {
  const trade = state.pendingTrade;
  if (!trade) return advanceMonth(state);

  const updated = updateActivePlayer(state, (player) => {
    let cash = player.cash;
    let holdings = [...player.holdings];
    let discountBuyActive = player.discountBuyActive;

    if (trade.sellStock) {
      holdings = holdings.filter((h) => h.code !== trade.sellStock!.code);
      // Apply realized PnL (with leverage bonus/penalty if active)
      const leverageExtra =
        player.leverageMonthsLeft > 0
          ? trade.sellStock.proceeds - trade.sellStock.costBasis
          : 0;
      cash += trade.sellStock.proceeds + leverageExtra;
    }

    if (trade.buyStock) {
      cash -= trade.buyStock.totalCost;
      if (trade.buyStock.discounted) {
        discountBuyActive = false;
      }
      const existing = holdings.find((h) => h.code === trade.buyStock!.code);
      if (existing) {
        const totalShares = existing.shares + trade.buyStock.shares;
        const totalCostBasis =
          existing.shares * existing.avgCost + trade.buyStock.totalCost;
        holdings = holdings.map((h) =>
          h.code === existing.code
            ? { ...h, shares: totalShares, avgCost: totalCostBasis / totalShares }
            : h
        );
      } else {
        holdings.push({
          code: trade.buyStock.code,
          shares: trade.buyStock.shares,
          avgCost: trade.buyStock.unitPrice,
          boughtYm: state.currentYm,
        });
      }
    }

    return {
      ...player,
      cash,
      holdings,
      discountBuyActive,
      tradeCount: player.tradeCount + 1,
    };
  });

  return advanceMonth({ ...updated, pendingTrade: null });
}

/** Use trade_reroll or trade_cancel card inside trade modal */
export function useTradeCard(state: GameState, cardUid: string): GameState {
  const player = getActivePlayer(state);
  const cardInst = player.cards.find((c) => c.uid === cardUid);
  if (!cardInst || !state.pendingTrade) return state;

  const def = CARD_DEFINITIONS[cardInst.cardId];
  if (!def) return state;

  const stripped = updateActivePlayer(state, (p) => ({
    ...p,
    cards: p.cards.filter((c) => c.uid !== cardUid),
  }));

  if (def.effectType === 'trade_cancel') {
    return advanceMonth({ ...stripped, pendingTrade: null });
  }

  if (def.effectType === 'trade_reroll') {
    const newPlayer = getActivePlayer(stripped);
    const rerolled = buildRandomTrade(
      newPlayer,
      stripped.currentYm,
      state.pendingTrade.rerolledCount + 1
    );
    return {
      ...stripped,
      pendingTrade: rerolled,
    };
  }

  return state;
}

/** Use a field card (leverage_2x, dividend_boost, discount_buy) during idle phase */
export function useFieldCard(state: GameState, cardUid: string): GameState {
  if (state.phase !== 'idle') return state;
  const player = getActivePlayer(state);
  const cardInst = player.cards.find((c) => c.uid === cardUid);
  if (!cardInst) return state;
  const def = CARD_DEFINITIONS[cardInst.cardId];
  if (!def) return state;

  if (
    def.effectType !== 'leverage_2x' &&
    def.effectType !== 'dividend_boost' &&
    def.effectType !== 'discount_buy'
  ) {
    return state;
  }

  return updateActivePlayer(state, (p) => ({
    ...p,
    cards: p.cards.filter((c) => c.uid !== cardUid),
    leverageMonthsLeft:
      def.effectType === 'leverage_2x' ? p.leverageMonthsLeft + 3 : p.leverageMonthsLeft,
    dividendBoostActive:
      def.effectType === 'dividend_boost' ? true : p.dividendBoostActive,
    discountBuyActive:
      def.effectType === 'discount_buy' ? true : p.discountBuyActive,
  }));
}

/** Dismiss current toast in queue; when empty, proceed to monthly update */
export function dismissCurrentToast(state: GameState): GameState {
  const remaining = state.toastQueue.slice(1);
  if (remaining.length > 0) {
    return { ...state, toastQueue: remaining, phase: 'event_toast' };
  }
  // If we were showing post-month-advance toasts (pendingCheckpoint or next turn ready)
  if (state.pendingCheckpoint) {
    return { ...state, toastQueue: [], phase: 'checkpoint_modal' };
  }
  if (state.turnIndex >= state.totalMonths) {
    return { ...state, toastQueue: [], phase: 'result' };
  }
  // If diceValue is still set, this toast came from tile landing -> now advance month!
  if (state.diceValue !== null) {
    return advanceMonth({ ...state, toastQueue: [] });
  }
  return { ...state, toastQueue: [], phase: 'idle' };
}

/** Advance 1 month: update stock splits, dividends, delistings, checkpoints, and game end */
export function advanceMonth(state: GameState): GameState {
  const nextTurnIndex = state.turnIndex + 1;
  const nextYm = addMonths(state.currentYm, 1);
  const nextMonthNum = getMonthNumber(nextYm);
  const toasts: ToastEvent[] = [];

  let updated = updateActivePlayer(state, (player) => {
    let cash = player.cash;
    let dividendBoostActive = player.dividendBoostActive;
    const nextHoldings: Holding[] = [];

    for (const h of player.holdings) {
      const def = STOCK_MAP[h.code];
      if (!def) {
        nextHoldings.push(h);
        continue;
      }

      // 1. Check delisting
      if (def.delisted && def.delisted.ym === nextYm) {
        if (def.delisted.reason === 'tob' || def.delisted.reason === 'mbo') {
          const buyout = Math.round(h.shares * (def.delisted.buyoutPrice ?? 0));
          cash += buyout;
          toasts.push({
            id: nextUid('delist'),
            title: `${def.name} TOB/MBO成立！`,
            subtitle: def.delisted.message,
            amountText: `${formatYenMan(buyout, true)} 現金化`,
            isPositive: true,
            tone: 'gold',
            iconPath: '/assets/parts/game/fx_tob_handshake.svg',
          });
        } else {
          toasts.push({
            id: nextUid('delist'),
            title: `${def.name} 上場廃止…`,
            subtitle: def.delisted.message,
            amountText: '評価額 ¥0',
            isPositive: false,
            tone: 'green',
            iconPath: '/assets/parts/game/fx_delist_paper.svg',
          });
        }
        continue;
      }

      // 2. Check stock split
      let adjusted = h;
      const split = def.splits?.find((sp) => sp.ym === nextYm);
      if (split) {
        adjusted = {
          ...h,
          shares: h.shares * split.ratio,
          avgCost: h.avgCost / split.ratio,
        };
        toasts.push({
          id: nextUid('split'),
          title: `${def.name} 株式分割！`,
          subtitle: `1株 → ${split.ratio}株に分割されました`,
          detail: `保有株数: ${adjusted.shares.toLocaleString()}株`,
          isPositive: true,
          tone: 'blue',
          iconPath: '/assets/parts/game/tile_up.svg',
        });
      }

      // 3. Check dividend payment
      if (def.dividendMonths.includes(nextMonthNum) && def.dividendYieldAnnual > 0) {
        const price = getStockPrice(def.code, nextYm);
        const perPaymentYield = def.dividendYieldAnnual / def.dividendMonths.length;
        const baseDiv = Math.max(10_000, Math.round((adjusted.shares * price * perPaymentYield) / 10_000) * 10_000);
        const boosted = dividendBoostActive;
        const finalDiv = boosted ? baseDiv * 2 : baseDiv;
        cash += finalDiv;
        if (boosted) dividendBoostActive = false;
        toasts.push({
          id: nextUid('div'),
          title: '配当金ゲット！',
          subtitle: `${def.name} (${def.code})`,
          amountText: `${formatYenMan(finalDiv, true)} 入金！`,
          detail: boosted ? '配当ブースト発動（2倍）' : '決算月・配当入金',
          isPositive: true,
          tone: 'gold',
          iconPath: '/assets/parts/game/fx_dividend_coins.svg',
        });
      }

      nextHoldings.push(adjusted);
    }

    const stockValue = calcStockValue(nextHoldings, nextYm);
    const totalAssets = cash + stockValue;
    const checkpoint = CHECKPOINT_BY_YM[nextYm];

    return {
      ...player,
      cash,
      holdings: nextHoldings,
      dividendBoostActive,
      leverageMonthsLeft: Math.max(0, player.leverageMonthsLeft - 1),
      maxTotalAssets: Math.max(player.maxTotalAssets, totalAssets),
      history: [
        ...player.history,
        {
          ym: nextYm,
          totalAssets,
          cash,
          stockValue,
          eventTag: checkpoint?.title,
        },
      ],
    };
  });

  const checkpoint = CHECKPOINT_BY_YM[nextYm] ?? null;

  updated = {
    ...updated,
    turnIndex: nextTurnIndex,
    currentYm: nextYm,
    diceValue: null,
    remainingSteps: 0,
    branchChoices: [],
    pendingTrade: null,
    pendingCheckpoint: checkpoint,
    currentNews: getNewsForMonth(nextYm),
  };

  if (toasts.length > 0) {
    return {
      ...updated,
      phase: 'event_toast',
      toastQueue: toasts,
    };
  }

  if (checkpoint) {
    return {
      ...updated,
      phase: 'checkpoint_modal',
    };
  }

  if (nextTurnIndex >= updated.totalMonths) {
    return {
      ...updated,
      phase: 'result',
    };
  }

  return {
    ...updated,
    phase: 'idle',
  };
}

/** Resolve Checkpoint Event (2 options ONLY: accept or use rare checkpoint evasion card) */
export function resolveCheckpoint(
  state: GameState,
  action: 'accept' | 'use_rare_card',
  cardUid?: string
): GameState {
  const checkpoint = state.pendingCheckpoint;
  if (!checkpoint) return state;

  let updated = state;

  if (action === 'use_rare_card' && cardUid) {
    updated = updateActivePlayer(state, (p) => ({
      ...p,
      cards: p.cards.filter((c) => c.uid !== cardUid),
      checkpointEvadedCount: p.checkpointEvadedCount + 1,
    }));
    const toast: ToastEvent = {
      id: nextUid('cp_evade'),
      title: '関所ダメージ完全回避！',
      subtitle: `レアカード「暴落ガード」で ${checkpoint.title} を乗り切った！`,
      amountText: 'ダメージ ¥0',
      isPositive: true,
      tone: 'gold',
      iconPath: '/assets/parts/game/fx_shield.svg',
    };
    return {
      ...updated,
      pendingCheckpoint: null,
      phase: 'event_toast',
      toastQueue: [toast],
    };
  }

  // Accept checkpoint shock
  const player = getActivePlayer(state);
  const stockVal = calcStockValue(player.holdings, state.currentYm);
  const stockShock = Math.round((stockVal * checkpoint.portfolioShockPct) / 10_000) * 10_000;
  const totalDamage = Math.min(0, checkpoint.cashShock + stockShock);

  updated = updateActivePlayer(state, (p) => {
    const nextCash = p.cash + totalDamage;
    const nextTotal = nextCash + calcStockValue(p.holdings, state.currentYm);
    const history = p.history.map((snap, idx) =>
      idx === p.history.length - 1 ? { ...snap, cash: nextCash, totalAssets: nextTotal } : snap
    );
    return {
      ...p,
      cash: nextCash,
      history,
    };
  });

  const toast: ToastEvent = {
    id: nextUid('cp_hit'),
    title: `${checkpoint.title} の影響`,
    subtitle: '市場急変による損失を受け入れた…',
    amountText: `${formatYenMan(totalDamage, true)}`,
    isPositive: false,
    tone: 'green',
    iconPath: '/assets/parts/game/fx_warning.svg',
  };

  return {
    ...updated,
    pendingCheckpoint: null,
    phase: 'event_toast',
    toastQueue: [toast],
  };
}

export function getInvestorTitle(returnPct: number): { title: string; stars: number } {
  if (returnPct >= 120) return { title: '令和の相場師', stars: 5 };
  if (returnPct >= 60) return { title: '兜町のレジェンド', stars: 4 };
  if (returnPct >= 20) return { title: '堅実なグロース投資家', stars: 3 };
  if (returnPct >= 0) return { title: '生き残りトレーダー', stars: 2 };
  return { title: '嵐を耐えたチャレンジャー', stars: 1 };
}
