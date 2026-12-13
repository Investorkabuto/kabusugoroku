import { formatYmJa } from '../data/marketData';
import { calcTotalAssets, formatYenMan, getIndexChanges } from '../engine/gameEngine';
import type { MonthKey, PlayerState } from '../types/game';

interface TopHudProps {
  currentYm: MonthKey;
  player: PlayerState;
  news: string;
}

export function TopHud({ currentYm, player, news }: TopHudProps) {
  const totalAssets = calcTotalAssets(player, currentYm);
  const indices = getIndexChanges(currentYm);

  const indexItems = [
    { label: '日経平均', pct: indices.nikkei.pct },
    { label: 'TOPIX', pct: indices.topix.pct },
    { label: 'NYダウ', pct: indices.dow.pct },
    { label: 'NASDAQ', pct: indices.nasdaq.pct },
  ];

  return (
    <header className="top-hud">
      <div className="hud-row-top">
        <div className="hud-calendar">
          <span>📅</span>
          <span>{formatYmJa(currentYm)}</span>
        </div>

        <div className="hud-assets">
          <div className="hud-assets-text">
            <span className="hud-assets-label">総資産（現金 {formatYenMan(player.cash)}）</span>
            <span className={`hud-assets-val ${totalAssets < 0 ? 'debt' : ''}`}>
              {formatYenMan(totalAssets)}
            </span>
          </div>
          <img
            className="hud-avatar"
            src="/assets/parts/hud/hud_avatar_player1.svg"
            alt={player.name}
          />
        </div>
      </div>

      <div className="hud-indices">
        {indexItems.map((item) => {
          const isUp = item.pct >= 0;
          return (
            <div key={item.label} className="index-pill">
              <span className={`index-name ${isUp ? 'up' : 'down'}`}>{item.label}</span>
              <span className={`index-pct ${isUp ? 'up' : 'down'}`}>
                {isUp ? '+' : ''}
                {item.pct.toFixed(2)}%
                <img
                  src={
                    isUp
                      ? '/assets/parts/hud/icon_arrow_up_red.svg'
                      : '/assets/parts/hud/icon_arrow_down_green.svg'
                  }
                  alt={isUp ? 'up' : 'down'}
                />
              </span>
            </div>
          );
        })}
      </div>

      <div className="hud-ticker">
        <span className="ticker-badge">NEWS</span>
        <span className="ticker-text">{news}</span>
      </div>

      {(player.leverageMonthsLeft > 0 || player.dividendBoostActive || player.discountBuyActive) && (
        <div className="buff-bar">
          {player.leverageMonthsLeft > 0 && (
            <span className="buff-chip">🔥 レバレッジ2倍（残{player.leverageMonthsLeft}ヶ月）</span>
          )}
          {player.dividendBoostActive && <span className="buff-chip">💰 次回配当2倍</span>}
          {player.discountBuyActive && <span className="buff-chip">🏷️ 次回購入20%OFF</span>}
        </div>
      )}
    </header>
  );
}
