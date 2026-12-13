import { useState } from 'react';
import { CARD_DEFINITIONS, RARE_CHECKPOINT_CARD_ID } from '../data/cardsData';
import {
  STOCK_MAP,
  formatYmJa,
  getMarketLabelForStock,
  getStockPrice,
} from '../data/marketData';
import {
  DEFAULT_GAME_CONFIG,
  calcStockValue,
  calcTotalAssets,
  formatYenMan,
  getInvestorTitle,
} from '../engine/gameEngine';
import type {
  CheckpointEvent,
  MonthKey,
  PendingTrade,
  PlayerState,
  ToastEvent,
} from '../types/game';

/* ================= TRADE MODAL ================= */
interface TradeModalProps {
  trade: PendingTrade;
  player: PlayerState;
  onConfirm: () => void;
  onUseCard: (cardUid: string) => void;
}

export function TradeModal({ trade, player, onConfirm, onUseCard }: TradeModalProps) {
  const rerollCard = player.cards.find((c) => c.cardId === 'trade_reroll');
  const cancelCard = player.cards.find((c) => c.cardId === 'trade_cancel');

  const headerText =
    trade.action === 'SWAP'
      ? '取引所 銘柄入れ替え!'
      : trade.action === 'SELL'
        ? '取引所 ランダム売却!'
        : '取引所 ランダム購入!';

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-ribbon red">{headerText}</div>

        <div className="modal-scroll">
          {trade.sellStock && (
            <div className="trade-box sell">
              <span className="trade-box-tag sell">売却 (SELL)</span>
              <div className="stock-title-row">
                <span className="stock-name">
                  {trade.sellStock.icon} {trade.sellStock.name} ({trade.sellStock.code})
                </span>
                <span className="market-pill">{trade.sellStock.marketLabel}</span>
              </div>
              <div style={{ fontSize: 12, color: '#555', marginTop: 4 }}>
                ¥{trade.sellStock.unitPrice.toLocaleString()} × {trade.sellStock.shares.toLocaleString()}株
              </div>
              <div className="trade-numbers">
                <span className="trade-amount">{formatYenMan(trade.sellStock.proceeds)}</span>
                <span className={trade.sellStock.realizedPnl >= 0 ? 'pnl-up' : 'pnl-down'}>
                  {formatYenMan(trade.sellStock.realizedPnl, true)} (
                  {trade.sellStock.realizedPnlPct >= 0 ? '+' : ''}
                  {trade.sellStock.realizedPnlPct.toFixed(1)}%)
                </span>
              </div>
            </div>
          )}

          {trade.action === 'SWAP' && (
            <div className="swap-divider">
              <img src="/assets/parts/game/fx_swap_arrows.svg" alt="SWAP" />
            </div>
          )}

          {trade.buyStock && (
            <div className="trade-box buy">
              <div className="badge-burst">{trade.action === 'SWAP' ? 'NEW!' : 'BUY!'}</div>
              <span className="trade-box-tag buy">
                新規購入 (BUY){trade.buyStock.discounted ? ' 20%OFF!' : ''}
              </span>
              <div className="stock-title-row">
                <span className="stock-name">
                  {trade.buyStock.icon} {trade.buyStock.name} ({trade.buyStock.code})
                </span>
                <span className="market-pill">{trade.buyStock.marketLabel}</span>
              </div>
              <div style={{ fontSize: 12, color: '#555', marginTop: 4 }}>
                株価 ¥{trade.buyStock.unitPrice.toLocaleString()} ×{' '}
                {trade.buyStock.shares.toLocaleString()}株
              </div>
              <div className="trade-numbers">
                <span style={{ fontSize: 12, fontWeight: 800, color: '#6b4d23' }}>購入額</span>
                <span className="trade-amount">{formatYenMan(trade.buyStock.totalCost)}</span>
              </div>
            </div>
          )}
        </div>

        <button type="button" className="btn-gold" onClick={onConfirm}>
          ✔ OK・取引確定
        </button>

        {rerollCard && (
          <button type="button" className="btn-white" onClick={() => onUseCard(rerollCard.uid)}>
            🃏 カードで引き直し（取引リロール）
          </button>
        )}

        {cancelCard && (
          <button type="button" className="btn-white" onClick={() => onUseCard(cancelCard.uid)}>
            🚫 カードで取引キャンセル
          </button>
        )}
      </div>
    </div>
  );
}

/* ================= PORTFOLIO MODAL ================= */
interface PortfolioModalProps {
  player: PlayerState;
  currentYm: MonthKey;
  onClose: () => void;
}

export function PortfolioModal({ player, currentYm, onClose }: PortfolioModalProps) {
  const stockValue = calcStockValue(player.holdings, currentYm);
  const totalAssets = calcTotalAssets(player, currentYm);
  const totalCost = player.holdings.reduce((s, h) => s + Math.round(h.shares * h.avgCost), 0);
  const unrealizedPnl = stockValue - totalCost;
  const unrealizedPct = totalCost > 0 ? (unrealizedPnl / totalCost) * 100 : 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-ribbon blue">ポートフォリオ</div>
        <button type="button" className="modal-close-btn" onClick={onClose} aria-label="閉じる" />

        <div className="summary-box">
          <div style={{ fontSize: 11, fontWeight: 800, color: '#7d4b0a' }}>総資産</div>
          <div className="summary-total">{formatYenMan(totalAssets)}</div>
          <div className="summary-grid">
            <div>
              現金
              <strong style={{ color: player.cash < 0 ? 'var(--down-green)' : 'inherit' }}>
                {formatYenMan(player.cash)}
              </strong>
            </div>
            <div>
              株式評価
              <strong>{formatYenMan(stockValue)}</strong>
            </div>
            <div>
              評価損益
              <strong className={unrealizedPnl >= 0 ? 'pnl-up' : 'pnl-down'}>
                {formatYenMan(unrealizedPnl, true)}
                {totalCost > 0 ? ` (${unrealizedPct >= 0 ? '+' : ''}${unrealizedPct.toFixed(1)}%)` : ''}
              </strong>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12, fontWeight: 900, color: '#6b4710', textAlign: 'center' }}>
          保有株一覧（{player.holdings.length}銘柄）
        </div>

        <div className="modal-scroll">
          {player.holdings.length === 0 ? (
            <div style={{ textAlign: 'center', fontSize: 13, color: '#6d5a3e', padding: '18px 0' }}>
              現在保有している銘柄はありません。
              <br />
              売買マスに止まるとランダムに購入されます！
            </div>
          ) : (
            player.holdings.map((h) => {
              const def = STOCK_MAP[h.code];
              const price = getStockPrice(h.code, currentYm);
              const val = Math.round(h.shares * price);
              const cost = Math.round(h.shares * h.avgCost);
              const pnl = val - cost;
              const pct = cost > 0 ? (pnl / cost) * 100 : 0;
              return (
                <div key={h.code} className="holding-row">
                  <div className="stock-title-row">
                    <span className="stock-name" style={{ fontSize: 14 }}>
                      {def?.icon ?? '📈'} {def?.name ?? h.code} ({h.code})
                    </span>
                    <span className="market-pill">
                      {def ? getMarketLabelForStock(def, currentYm) : '東証'}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      marginTop: 5,
                      fontSize: 12,
                    }}
                  >
                    <span>
                      評価 <strong>{formatYenMan(val)}</strong> / {h.shares.toLocaleString()}株
                    </span>
                    <span className={pnl >= 0 ? 'pnl-up' : 'pnl-down'}>
                      {formatYenMan(pnl, true)} ({pct >= 0 ? '+' : ''}
                      {pct.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <button type="button" className="btn-gold" onClick={onClose}>
          ✔ 閉じる
        </button>
      </div>
    </div>
  );
}

/* ================= CARDS MODAL ================= */
interface CardsModalProps {
  player: PlayerState;
  canUseFieldCard: boolean;
  onUseFieldCard: (cardUid: string) => void;
  onClose: () => void;
}

export function CardsModal({
  player,
  canUseFieldCard,
  onUseFieldCard,
  onClose,
}: CardsModalProps) {
  const [selectedUid, setSelectedUid] = useState<string | null>(player.cards[0]?.uid ?? null);
  const selectedInst = player.cards.find((c) => c.uid === selectedUid) ?? null;
  const selectedDef = selectedInst ? CARD_DEFINITIONS[selectedInst.cardId] : null;

  const isFieldUsable =
    canUseFieldCard &&
    selectedDef !== null &&
    (selectedDef.effectType === 'leverage_2x' ||
      selectedDef.effectType === 'dividend_boost' ||
      selectedDef.effectType === 'discount_buy');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-ribbon blue">
          手札カード（{player.cards.length}/{DEFAULT_GAME_CONFIG.maxCardsInHand}枚）
        </div>
        <button type="button" className="modal-close-btn" onClick={onClose} aria-label="閉じる" />

        <div className="modal-scroll">
          {player.cards.length === 0 ? (
            <div style={{ textAlign: 'center', fontSize: 13, color: '#6d5a3e', padding: '20px 0' }}>
              カードを所持していません。
              <br />
              黄色のカードマスで獲得できます！
            </div>
          ) : (
            <div className="cards-grid">
              {player.cards.map((inst) => {
                const def = CARD_DEFINITIONS[inst.cardId];
                if (!def) return null;
                const isRare = def.rarity === 'rare';
                const cls = isRare ? 'rare' : def.category;
                return (
                  <div
                    key={inst.uid}
                    className={`game-card-tile ${cls} ${selectedUid === inst.uid ? 'selected' : ''}`}
                    onClick={() => setSelectedUid(inst.uid)}
                  >
                    <span className={`card-cat-badge ${cls}`}>
                      {isRare ? '★超レア防御' : def.category === 'defense' ? '防御' : '攻撃'}
                    </span>
                    <strong style={{ fontSize: 13 }}>{def.name}</strong>
                    <img src={def.iconPath} alt={def.name} />
                    <span style={{ fontSize: 10, lineHeight: 1.35, color: '#3b2b14' }}>
                      {def.shortEffect}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {selectedDef && (
            <div
              style={{
                background: '#fff',
                border: '1.5px solid #dec58e',
                borderRadius: 10,
                padding: '8px 10px',
                fontSize: 11,
                lineHeight: 1.45,
              }}
            >
              <strong>{selectedDef.name}</strong>：{selectedDef.description}
            </div>
          )}
        </div>

        <button
          type="button"
          className="btn-gold"
          disabled={!isFieldUsable}
          style={{ opacity: isFieldUsable ? 1 : 0.45 }}
          onClick={() => {
            if (selectedInst && isFieldUsable) {
              onUseFieldCard(selectedInst.uid);
              onClose();
            }
          }}
        >
          {isFieldUsable
            ? '✨ このカードを使う'
            : selectedDef?.effectType === 'checkpoint_evade'
              ? '関所イベント発生時に使用可能'
              : selectedDef?.effectType === 'trade_reroll' ||
                  selectedDef?.effectType === 'trade_cancel'
                ? 'ランダム売買モーダルで使用可能'
                : '使用可能なカードを選択'}
        </button>

        <button type="button" className="btn-white" onClick={onClose}>
          閉じる
        </button>
      </div>
    </div>
  );
}

/* ================= CHECKPOINT MODAL (2 CHOICES ONLY) ================= */
interface CheckpointModalProps {
  checkpoint: CheckpointEvent;
  player: PlayerState;
  onAccept: () => void;
  onUseRareCard: (cardUid: string) => void;
}

export function CheckpointModal({
  checkpoint,
  player,
  onAccept,
  onUseRareCard,
}: CheckpointModalProps) {
  const rareCard = player.cards.find((c) => c.cardId === RARE_CHECKPOINT_CARD_ID);

  return (
    <div className="modal-backdrop">
      <div className="modal-card checkpoint">
        <div className="modal-ribbon red">⚠ 関所イベント発生!</div>

        <div className="checkpoint-hero">
          <div className="checkpoint-ym">
            {formatYmJa(checkpoint.ym)} {checkpoint.title}
          </div>
          <div>
            <img src="/assets/parts/game/fx_warning.svg" alt="警告" />
          </div>
          <p className="checkpoint-desc">{checkpoint.description}</p>
        </div>

        <button type="button" className="btn-danger-red" onClick={onAccept}>
          📄 そのまま受け入れる（実データ通り反映）
        </button>

        <button
          type="button"
          className="btn-blue-action"
          disabled={!rareCard}
          onClick={() => rareCard && onUseRareCard(rareCard.uid)}
        >
          <img
            src="/assets/parts/game/fx_shield.svg"
            alt="防御"
            style={{ width: 24, height: 24 }}
          />
          <span>
            {rareCard
              ? '★ レアカード「暴落ガード」で完全回避！'
              : '暴落ガード未所持（1プレイ1枚限定レア）'}
          </span>
        </button>
      </div>
    </div>
  );
}

/* ================= EVENT TOAST MODAL ================= */
interface EventToastModalProps {
  toast: ToastEvent;
  onDismiss: () => void;
}

export function EventToastModal({ toast, onDismiss }: EventToastModalProps) {
  const ribbonClass = toast.tone === 'red' ? 'red' : toast.tone === 'blue' ? 'blue' : 'gold';
  return (
    <div className="modal-backdrop" onClick={onDismiss}>
      <div className="modal-card" style={{ maxWidth: 340 }} onClick={(e) => e.stopPropagation()}>
        <div className={`modal-ribbon ${ribbonClass}`}>{toast.title}</div>
        <div className="toast-body">
          {toast.iconPath && <img src={toast.iconPath} alt={toast.title} />}
          <div style={{ fontSize: 14, fontWeight: 800, color: '#3b2b14' }}>{toast.subtitle}</div>
          {toast.amountText && (
            <div className={`toast-amount ${toast.isPositive ? 'pnl-up' : 'pnl-down'}`}>
              {toast.amountText}
            </div>
          )}
          {toast.detail && (
            <div style={{ fontSize: 12, color: '#6b532f', marginTop: 2 }}>{toast.detail}</div>
          )}
        </div>
        <button type="button" className="btn-gold" onClick={onDismiss}>
          OK
        </button>
      </div>
    </div>
  );
}

/* ================= RESULT SCREEN ================= */
interface ResultScreenProps {
  player: PlayerState;
  startYm: MonthKey;
  endYm: MonthKey;
  playYears: number;
  onReplay: () => void;
  onBackToTitle: () => void;
}

export function ResultScreen({
  player,
  startYm,
  endYm,
  playYears,
  onReplay,
  onBackToTitle,
}: ResultScreenProps) {
  const finalTotal = calcTotalAssets(player, endYm);
  const diff = finalTotal - DEFAULT_GAME_CONFIG.initialCash;
  const returnPct = (diff / DEFAULT_GAME_CONFIG.initialCash) * 100;
  const { title, stars } = getInvestorTitle(returnPct);

  // Build simple SVG asset chart
  const pts = player.history;
  const values = pts.map((p) => p.totalAssets);
  const minVal = Math.min(...values, 0);
  const maxVal = Math.max(...values, DEFAULT_GAME_CONFIG.initialCash * 1.2);
  const span = Math.max(1, maxVal - minVal);

  const chartW = 300;
  const chartH = 120;
  const polyline = pts
    .map((p, i) => {
      const x = pts.length <= 1 ? 0 : (i / (pts.length - 1)) * (chartW - 20) + 10;
      const y = chartH - 14 - ((p.totalAssets - minVal) / span) * (chartH - 28);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="result-screen">
      <div style={{ textAlign: 'center', color: '#fff' }}>
        <div style={{ fontSize: 13, fontWeight: 800, opacity: 0.9 }}>
          ゲーム終了！最終リザルト（{formatYmJa(startYm)}〜{formatYmJa(endYm)} / {playYears}年）
        </div>
        <div
          style={{
            fontSize: 28,
            fontWeight: 900,
            color: '#fff3b0',
            textShadow: '0 3px 0 #7a3200',
            marginTop: 4,
          }}
        >
          称号：{title}
        </div>
        <div className="result-stars">{'★'.repeat(stars)}{'☆'.repeat(5 - stars)}</div>
      </div>

      <div className="title-card" style={{ padding: '14px 12px' }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: '#7d4b0a' }}>最終総資産</div>
        <div style={{ fontSize: 34, fontWeight: 900, color: '#2b1803', lineHeight: 1.15 }}>
          {formatYenMan(finalTotal)}
        </div>
        <div className={diff >= 0 ? 'pnl-up' : 'pnl-down'} style={{ fontSize: 15, marginTop: 2 }}>
          {returnPct >= 0 ? '+' : ''}
          {returnPct.toFixed(1)}%（{formatYenMan(diff, true)}）
        </div>

        <div style={{ marginTop: 12, background: '#fff', borderRadius: 12, padding: 8, border: '1.5px solid #e3cfa0' }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#6b4d23', marginBottom: 4 }}>
            資産推移グラフ
          </div>
          <svg viewBox={`0 0 ${chartW} ${chartH}`} width="100%" height="120">
            <line x1="10" y1={chartH - 14} x2={chartW - 10} y2={chartH - 14} stroke="#d7c7a3" strokeWidth="1.5" />
            <polyline
              fill="none"
              stroke={diff >= 0 ? '#d92d20' : '#16803c'}
              strokeWidth="3.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polyline}
            />
          </svg>
        </div>
      </div>

      <div className="result-stats-grid">
        <div className="result-stat-box">
          最大資産
          <strong>{formatYenMan(player.maxTotalAssets)}</strong>
        </div>
        <div className="result-stat-box">
          売買回数
          <strong>{player.tradeCount}回</strong>
        </div>
        <div className="result-stat-box">
          関所回避
          <strong>{player.checkpointEvadedCount}回</strong>
        </div>
      </div>

      <button type="button" className="btn-gold" onClick={onReplay}>
        🔄 もう一度プレイ
      </button>
      <button type="button" className="btn-white" onClick={onBackToTitle}>
        タイトルへ戻る
      </button>
    </div>
  );
}
