import { useRef, useState } from 'react';
import { BOARD_NODES, BOARD_NODE_MAP } from '../data/boardData';
import type { TileType } from '../types/game';

interface IslandBoardProps {
  playerPosition: number;
  turnIndex: number;
  totalMonths: number;
  branchChoices: number[];
  onChooseBranch: (nodeId: number) => void;
  onOpenPortfolio: () => void;
}

const TILE_ICON_MAP: Record<TileType, string> = {
  trade: '/assets/parts/game/tile_trade.svg',
  up: '/assets/parts/game/tile_up.svg',
  down: '/assets/parts/game/tile_down.svg',
  card: '/assets/parts/game/tile_card.svg',
};

export function IslandBoard({
  playerPosition,
  turnIndex,
  totalMonths,
  branchChoices,
  onChooseBranch,
  onOpenPortfolio,
}: IslandBoardProps) {
  const [overviewMode, setOverviewMode] = useState(false);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  const playerNode = BOARD_NODE_MAP[playerPosition] ?? BOARD_NODES[0];

  // Camera viewBox: Overview shows whole 1000x820 island; Follow zooms around player
  const vw = overviewMode ? 1000 : 540;
  const vh = overviewMode ? 840 : 620;
  const rawCx = overviewMode ? 500 : playerNode.x - panOffset.x;
  const rawCy = overviewMode ? 430 : playerNode.y - panOffset.y;
  const vx = Math.max(0, Math.min(1000 - vw, rawCx - vw / 2));
  const vy = Math.max(0, Math.min(840 - vh, rawCy - vh / 2));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (overviewMode) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: panOffset.x,
      origY: panOffset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = (e.clientX - dragRef.current.startX) * 1.4;
    const dy = (e.clientY - dragRef.current.startY) * 1.4;
    setPanOffset({
      x: Math.max(-260, Math.min(260, dragRef.current.origX + dx)),
      y: Math.max(-220, Math.min(220, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const toggleOverview = () => {
    setOverviewMode((prev) => !prev);
    setPanOffset({ x: 0, y: 0 });
  };

  return (
    <div
      className="board-stage"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {branchChoices.length > 0 && (
        <div className="branch-banner">✨ 光っている分岐マスをタップして進行方向を選択！</div>
      )}

      <div className="board-svg-wrapper">
        <svg
          viewBox={`${vx} ${vy} ${vw} ${vh}`}
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid slice"
          style={{ transition: dragRef.current ? 'none' : 'all 0.28s ease-out' }}
        >
          <defs>
            <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3ba8e6" />
              <stop offset="100%" stopColor="#1b74b8" />
            </linearGradient>
            <linearGradient id="islandGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a7e378" />
              <stop offset="100%" stopColor="#6eb84c" />
            </linearGradient>
            <filter id="nodeShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#10341a" floodOpacity="0.35" />
            </filter>
          </defs>

          {/* Ocean background */}
          <rect x="-100" y="-100" width="1200" height="1040" fill="url(#seaGrad)" />

          {/* Decorative clouds / sea ripples */}
          <g opacity="0.22" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round">
            <path d="M60 120 Q95 108 130 120" />
            <path d="M840 110 Q885 96 930 110" />
            <path d="M75 740 Q120 726 165 740" />
            <path d="M820 760 Q870 746 920 760" />
          </g>

          {/* 2.5D Island Landmass */}
          <path
            d="M170 220 Q290 70 550 75 Q820 80 915 240 Q960 400 895 620 Q820 785 520 795 Q240 790 115 620 Q50 440 170 220 Z"
            fill="#438038"
            transform="translate(0, 18)"
          />
          <path
            d="M170 220 Q290 70 550 75 Q820 80 915 240 Q960 400 895 620 Q820 785 520 795 Q240 790 115 620 Q50 440 170 220 Z"
            fill="url(#islandGrad)"
            stroke="#f5e6a8"
            strokeWidth="12"
          />

          {/* Inner bay water */}
          <ellipse cx="520" cy="400" rx="95" ry="52" fill="#3daae6" stroke="#f5e6a8" strokeWidth="6" />

          {/* Area labels */}
          <g fontFamily="inherit" fontWeight="900" fontSize="18" fill="#1d4418" opacity="0.72">
            <text x="640" y="92" textAnchor="middle">🏛️ 兜町金融街</text>
            <text x="275" y="168" textAnchor="middle">🏙️ 渋谷テック</text>
            <text x="215" y="702" textAnchor="middle">🎡 大阪マーケット</text>
            <text x="530" y="446" textAnchor="middle">🏯 名古屋</text>
            <text x="815" y="715" textAnchor="middle">🌐 世界市場ピア</text>
          </g>

          {/* Track edges */}
          <g stroke="#fff8dc" strokeWidth="14" strokeLinecap="round" opacity="0.88">
            {BOARD_NODES.map((node) =>
              node.next.map((nextId) => {
                const target = BOARD_NODE_MAP[nextId];
                if (!target) return null;
                return (
                  <line
                    key={`e_${node.id}_${nextId}`}
                    x1={node.x}
                    y1={node.y}
                    x2={target.x}
                    y2={target.y}
                  />
                );
              })
            )}
          </g>
          <g stroke="#8c6d46" strokeWidth="5" strokeDasharray="8 8" strokeLinecap="round">
            {BOARD_NODES.map((node) =>
              node.next.map((nextId) => {
                const target = BOARD_NODE_MAP[nextId];
                if (!target) return null;
                return (
                  <line
                    key={`d_${node.id}_${nextId}`}
                    x1={node.x}
                    y1={node.y}
                    x2={target.x}
                    y2={target.y}
                  />
                );
              })
            )}
          </g>

          {/* 48 Board Tiles */}
          {BOARD_NODES.map((node) => {
            const isChoice = branchChoices.includes(node.id);
            const size = node.isLandmark ? 58 : 46;
            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                filter="url(#nodeShadow)"
                style={{ cursor: isChoice ? 'pointer' : 'default' }}
                onClick={(e) => {
                  if (isChoice) {
                    e.stopPropagation();
                    onChooseBranch(node.id);
                  }
                }}
              >
                {isChoice && (
                  <circle
                    r={size * 0.72}
                    fill="rgba(255, 224, 66, 0.45)"
                    stroke="#ffeb3b"
                    strokeWidth="5"
                  />
                )}
                <image
                  href={TILE_ICON_MAP[node.type]}
                  x={-size / 2}
                  y={-size / 2}
                  width={size}
                  height={size}
                />
                {node.label && (
                  <g transform={`translate(0, ${size / 2 + 13})`}>
                    <rect
                      x="-48"
                      y="-10"
                      width="96"
                      height="18"
                      rx="9"
                      fill="rgba(20, 54, 107, 0.88)"
                      stroke="#f6c945"
                      strokeWidth="1.5"
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fill="#fff"
                      fontSize="10"
                      fontWeight="900"
                    >
                      {node.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Player 1 Token */}
          <g transform={`translate(${playerNode.x}, ${playerNode.y - 34})`}>
            <rect
              x="-24"
              y="-34"
              width="48"
              height="18"
              rx="9"
              fill="#f6c945"
              stroke="#5b3203"
              strokeWidth="2"
            />
            <text x="0" y="-21" textAnchor="middle" fill="#421f00" fontSize="11" fontWeight="900">
              P1
            </text>
            <image
              href="/assets/parts/hud/hud_avatar_player1.svg"
              x="-24"
              y="-14"
              width="48"
              height="48"
            />
          </g>
        </svg>
      </div>

      <div className="board-overlay-controls">
        <div className="turn-pill">
          ターン {Math.min(turnIndex + 1, totalMonths)}/{totalMonths}
        </div>

        <div className="map-shortcuts">
          <button type="button" className="mini-shortcut-btn" onClick={onOpenPortfolio}>
            <img src="/assets/parts/hud/icon_portfolio_bag.svg" alt="マイ株" />
            <span>マイ株</span>
          </button>
          <button
            type="button"
            className={`mini-shortcut-btn ${overviewMode ? 'active' : ''}`}
            onClick={toggleOverview}
          >
            <span style={{ fontSize: 18 }}>🗺️</span>
            <span>{overviewMode ? '追従' : '全体'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
