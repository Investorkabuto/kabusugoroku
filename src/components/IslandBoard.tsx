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

const BOARD_W = 1000;
const BOARD_H = 750;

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

  // Camera viewBox: Overview shows whole 1000x750 4:3 island; Follow zooms around player
  const vw = overviewMode ? BOARD_W : 520;
  const vh = overviewMode ? BOARD_H : 580;
  const rawCx = overviewMode ? BOARD_W / 2 : playerNode.x - panOffset.x;
  const rawCy = overviewMode ? BOARD_H / 2 : playerNode.y - panOffset.y;
  const vx = Math.max(0, Math.min(BOARD_W - vw, rawCx - vw / 2));
  const vy = Math.max(0, Math.min(BOARD_H - vh, rawCy - vh / 2));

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
      y: Math.max(-200, Math.min(200, dragRef.current.origY + dy)),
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
          preserveAspectRatio={overviewMode ? 'xMidYMid meet' : 'xMidYMid slice'}
          style={{
            background: '#2287cb',
            transition: dragRef.current ? 'none' : 'all 0.28s ease-out',
          }}
        >
          <defs>
            <filter id="nodeShadow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0d233a" floodOpacity="0.48" />
            </filter>
          </defs>

          {/* Rich 2.5D Isometric Island Illustration */}
          <image
            href="/assets/board/island_map.jpg"
            x="0"
            y="0"
            width={BOARD_W}
            height={BOARD_H}
            preserveAspectRatio="xMidYMid slice"
          />

          {/* Subtle railway track overlay connecting the 48 nodes */}
          <g stroke="rgba(255, 250, 224, 0.72)" strokeWidth="9" strokeLinecap="round">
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
          <g stroke="rgba(122, 84, 42, 0.72)" strokeWidth="3.5" strokeDasharray="6 6" strokeLinecap="round">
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
            const size = node.isLandmark ? 54 : 42;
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
                    r={size * 0.74}
                    fill="rgba(255, 224, 66, 0.55)"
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
                  <g transform={`translate(0, ${size / 2 + 12})`}>
                    <rect
                      x="-48"
                      y="-9"
                      width="96"
                      height="18"
                      rx="9"
                      fill="rgba(16, 44, 90, 0.92)"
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
          <g transform={`translate(${playerNode.x}, ${playerNode.y - 32})`} filter="url(#nodeShadow)">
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
              x="-23"
              y="-14"
              width="46"
              height="46"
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
