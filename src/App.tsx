import { useEffect, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { IslandBoard } from './components/IslandBoard';
import {
  CardsModal,
  CheckpointModal,
  EventToastModal,
  PortfolioModal,
  ResultScreen,
  TradeModal,
} from './components/Modals';
import { TopHud } from './components/TopHud';
import {
  advanceOneStep,
  chooseBranch,
  confirmPendingTrade,
  createInitialGameState,
  dismissCurrentToast,
  getActivePlayer,
  resolveCheckpoint,
  useFieldCard,
  useTradeCard,
} from './engine/gameEngine';
import type { GameState } from './types/game';

export default function App() {
  const [selectedYears, setSelectedYears] = useState<3 | 5 | 10>(5);
  const [game, setGame] = useState<GameState | null>(null);
  const [showPortfolio, setShowPortfolio] = useState(false);
  const [showCards, setShowCards] = useState(false);

  // Animate dice roll -> start moving
  useEffect(() => {
    if (!game || game.phase !== 'rolling') return;
    let ticks = 0;
    const rollTimer = window.setInterval(() => {
      ticks += 1;
      const preview = Math.floor(Math.random() * 6) + 1;
      setGame((prev) => (prev && prev.phase === 'rolling' ? { ...prev, diceValue: preview } : prev));
      if (ticks >= 7) {
        window.clearInterval(rollTimer);
        const finalRoll = Math.floor(Math.random() * 6) + 1;
        setGame((prev) =>
          prev && prev.phase === 'rolling'
            ? { ...prev, phase: 'moving', diceValue: finalRoll, remainingSteps: finalRoll }
            : prev
        );
      }
    }, 75);
    return () => window.clearInterval(rollTimer);
  }, [game?.phase]);

  // Step-by-step board movement
  useEffect(() => {
    if (!game || game.phase !== 'moving') return;
    const stepTimer = window.setTimeout(() => {
      setGame((prev) => (prev && prev.phase === 'moving' ? advanceOneStep(prev) : prev));
    }, 260);
    return () => window.clearTimeout(stepTimer);
  }, [game?.phase, game?.remainingSteps, game?.players]);

  const startGame = (years: 3 | 5 | 10) => {
    setShowPortfolio(false);
    setShowCards(false);
    setGame(createInitialGameState(years));
  };

  if (!game) {
    return (
      <div className="app-viewport">
        <div className="phone-frame">
          <div className="title-screen">
            <div className="title-emblem">
              <div className="title-badge-sub">2005〜2025 歴史時系列 × 投資双六</div>
              <h1 className="title-main">株双六</h1>
              <p className="title-tagline">サイコロと運で歴史相場を駆け抜けろ！</p>
            </div>

            <div className="title-card">
              <div className="title-section-label">プレイ期間を選択（開始年月はランダム）</div>
              <div className="year-selector">
                {([3, 5, 10] as const).map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    className={`year-btn ${selectedYears === yr ? 'active' : ''}`}
                    onClick={() => setSelectedYears(yr)}
                  >
                    <strong>{yr}年</strong>
                    <span>{yr * 12}ヶ月</span>
                  </button>
                ))}
              </div>

              <ul className="title-rules">
                <li>
                  <strong>1ターン＝1ヶ月</strong>。初期資金 <strong>1,000万円</strong> で総資産を競う！
                </li>
                <li>
                  売買マスに止まると <strong>完全ランダム売買（BUY / SELL / SWAP）</strong> が発動。
                </li>
                <li>
                  歴史的暴落などの<strong>関所イベント</strong>は、1プレイに1枚だけ発行される超レアカード「暴落ガード」でのみ回避可能！
                </li>
              </ul>
            </div>

            <button type="button" className="start-btn" onClick={() => startGame(selectedYears)}>
              🎲 ゲームスタート！
            </button>
          </div>
        </div>
      </div>
    );
  }

  const player = getActivePlayer(game);

  if (game.phase === 'result') {
    return (
      <div className="app-viewport">
        <div className="phone-frame">
          <ResultScreen
            player={player}
            startYm={game.startYm}
            endYm={game.currentYm}
            playYears={game.playYears}
            onReplay={() => startGame(game.playYears)}
            onBackToTitle={() => setGame(null)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="app-viewport">
      <div className="phone-frame">
        <TopHud currentYm={game.currentYm} player={player} news={game.currentNews} />

        <IslandBoard
          playerPosition={player.position}
          turnIndex={game.turnIndex}
          totalMonths={game.totalMonths}
          branchChoices={game.branchChoices}
          onChooseBranch={(nodeId) => setGame((prev) => (prev ? chooseBranch(prev, nodeId) : prev))}
          onOpenPortfolio={() => setShowPortfolio(true)}
        />

        <BottomDock
          phase={game.phase}
          diceValue={game.diceValue}
          remainingSteps={game.remainingSteps}
          cardCount={player.cards.length}
          holdingsCount={player.holdings.length}
          onRollDice={() =>
            setGame((prev) => (prev && prev.phase === 'idle' ? { ...prev, phase: 'rolling' } : prev))
          }
          onOpenPortfolio={() => setShowPortfolio(true)}
          onOpenCards={() => setShowCards(true)}
        />

        {showPortfolio && (
          <PortfolioModal
            player={player}
            currentYm={game.currentYm}
            onClose={() => setShowPortfolio(false)}
          />
        )}

        {showCards && (
          <CardsModal
            player={player}
            canUseFieldCard={game.phase === 'idle'}
            onUseFieldCard={(uid) => setGame((prev) => (prev ? useFieldCard(prev, uid) : prev))}
            onClose={() => setShowCards(false)}
          />
        )}

        {game.phase === 'trade_modal' && game.pendingTrade && (
          <TradeModal
            trade={game.pendingTrade}
            player={player}
            onConfirm={() => setGame((prev) => (prev ? confirmPendingTrade(prev) : prev))}
            onUseCard={(uid) => setGame((prev) => (prev ? useTradeCard(prev, uid) : prev))}
          />
        )}

        {game.phase === 'event_toast' && game.toastQueue.length > 0 && (
          <EventToastModal
            toast={game.toastQueue[0]}
            onDismiss={() => setGame((prev) => (prev ? dismissCurrentToast(prev) : prev))}
          />
        )}

        {game.phase === 'checkpoint_modal' && game.pendingCheckpoint && (
          <CheckpointModal
            checkpoint={game.pendingCheckpoint}
            player={player}
            onAccept={() => setGame((prev) => (prev ? resolveCheckpoint(prev, 'accept') : prev))}
            onUseRareCard={(uid) =>
              setGame((prev) => (prev ? resolveCheckpoint(prev, 'use_rare_card', uid) : prev))
            }
          />
        )}
      </div>
    </div>
  );
}
