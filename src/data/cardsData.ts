import type { CardDefinition } from '../types/game';

export const CARD_DEFINITIONS: Record<string, CardDefinition> = {
  checkpoint_aegis: {
    id: 'checkpoint_aegis',
    name: '暴落ガード',
    category: 'defense',
    rarity: 'rare',
    maxPerGame: 1,
    description: '関所イベントの悪影響を完全回避できる超希少カード（1プレイにつき1枚のみ発行）。',
    shortEffect: '関所イベントを完全回避（1プレイ1枚限定）',
    effectType: 'checkpoint_evade',
    iconPath: '/assets/parts/game/fx_shield.svg',
  },
  trade_reroll: {
    id: 'trade_reroll',
    name: '取引リロール',
    category: 'defense',
    rarity: 'common',
    description: 'ランダム売買モーダルで抽選結果を引き直すことができる。',
    shortEffect: 'ランダム売買を引き直す',
    effectType: 'trade_reroll',
    iconPath: '/assets/parts/game/fx_swap_arrows.svg',
  },
  trade_cancel: {
    id: 'trade_cancel',
    name: '取引キャンセル',
    category: 'defense',
    rarity: 'common',
    description: 'ランダム売買モーダルで今回の取引そのものをキャンセルする。',
    shortEffect: 'ランダム売買をキャンセル',
    effectType: 'trade_cancel',
    iconPath: '/assets/parts/buttons/btn_close_circle.svg',
  },
  leverage_2x: {
    id: 'leverage_2x',
    name: 'レバレッジ2倍',
    category: 'attack',
    rarity: 'common',
    description: '3ヶ月間、赤マス・緑マスや売買確定損益の効果が2倍になるハイリスク強化。',
    shortEffect: '3ヶ月間 イベント・確定損益2倍',
    effectType: 'leverage_2x',
    iconPath: '/assets/parts/hud/icon_arrow_up_red.svg',
  },
  dividend_boost: {
    id: 'dividend_boost',
    name: '配当ブースト',
    category: 'attack',
    rarity: 'common',
    description: '次に発生する決算配当の受取額が2倍になる。',
    shortEffect: '次の配当金が2倍',
    effectType: 'dividend_boost',
    iconPath: '/assets/parts/game/fx_dividend_coins.svg',
  },
  discount_buy: {
    id: 'discount_buy',
    name: 'バーゲン購入',
    category: 'attack',
    rarity: 'common',
    description: '次のランダム売買（BUY / SWAP）での新規購入価格が20%OFFになる。',
    shortEffect: '次の新規購入が20%OFF',
    effectType: 'discount_buy',
    iconPath: '/assets/parts/game/tile_trade.svg',
  },
};

export const COMMON_CARD_IDS = Object.values(CARD_DEFINITIONS)
  .filter((c) => c.rarity === 'common')
  .map((c) => c.id);

export const RARE_CHECKPOINT_CARD_ID = 'checkpoint_aegis';
