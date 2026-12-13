import type { TurnPhase } from '../types/game';

interface BottomDockProps {
  phase: TurnPhase;
  diceValue: number | null;
  remainingSteps: number;
  cardCount: number;
  holdingsCount: number;
  onRollDice: () => void;
  onOpenPortfolio: () => void;
  onOpenCards: () => void;
}

export function BottomDock({
  phase,
  diceValue,
  remainingSteps,
  cardCount,
  holdingsCount,
  onRollDice,
  onOpenPortfolio,
  onOpenCards,
}: BottomDockProps) {
  const canRoll = phase === 'idle';
  const isRolling = phase === 'rolling';
  const shownDie = diceValue ?? 1;

  return (
    <footer className="bottom-dock">
      <button type="button" className="dock-side-btn blue" onClick={onOpenPortfolio}>
        <img src="/assets/parts/hud/icon_portfolio_bag.svg" alt="ポートフォリオ" />
        <span className="dock-side-title">ポートフォリオ</span>
        <span className="dock-side-sub">保有 {holdingsCount}社</span>
      </button>

      <div className="dice-btn-wrap">
        <button
          type="button"
          className={`dice-btn ${isRolling ? 'rolling' : ''}`}
          disabled={!canRoll}
          onClick={onRollDice}
          aria-label="サイコロを振る"
        >
          <img src={`/assets/parts/hud/dice_${shownDie}.svg`} alt={`サイコロ ${shownDie}`} />
        </button>
        <div className="dice-label-ribbon">
          {phase === 'idle' && 'サイコロを振る'}
          {phase === 'rolling' && '回転中…'}
          {phase === 'moving' && `あと ${remainingSteps} マス`}
          {phase === 'choosing_branch' && '分岐を選択！'}
          {phase !== 'idle' &&
            phase !== 'rolling' &&
            phase !== 'moving' &&
            phase !== 'choosing_branch' &&
            'イベント処理中'}
        </div>
      </div>

      <button type="button" className="dock-side-btn gold" onClick={onOpenCards}>
        <img src="/assets/parts/hud/icon_card_hand.svg" alt="カード" />
        <span className="dock-side-title">カード</span>
        <span className="dock-side-sub">手札 {cardCount}枚</span>
      </button>
    </footer>
  );
}
