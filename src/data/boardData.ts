import type { BoardArea, BoardNode, TileType } from '../types/game';

/**
 * 48-tile isometric island board aligned to the 1000x750 2.5D island_map.jpg.
 * Exact tile counts per docs/requirements.md (Section 5.2):
 *   trade: 20 (~42%)
 *   up:    11 (~23%)
 *   down:  11 (~23%)
 *   card:   6 (~12%)
 * Total = 48 tiles.
 */

interface RawNode {
  id: number;
  type: TileType;
  area: BoardArea;
  x: number;
  y: number;
  next: number[];
  label?: string;
  isLandmark?: boolean;
}

const RAW_NODES: RawNode[] = [
  // --- Kabutocho (Top-Right financial district: 0..8) ---
  { id: 0, type: 'trade', area: 'kabutocho', x: 695, y: 145, next: [1], label: '兜町証券取引所', isLandmark: true },
  { id: 1, type: 'up', area: 'kabutocho', x: 765, y: 185, next: [2] },
  { id: 2, type: 'trade', area: 'kabutocho', x: 830, y: 235, next: [3] },
  { id: 3, type: 'down', area: 'kabutocho', x: 890, y: 285, next: [4] },
  { id: 4, type: 'card', area: 'kabutocho', x: 875, y: 350, next: [5] },
  { id: 5, type: 'trade', area: 'kabutocho', x: 825, y: 405, next: [6] },
  // Branch A junction: straight to Global (7) or Central Express (36)
  { id: 6, type: 'up', area: 'kabutocho', x: 890, y: 455, next: [7, 36], label: '東京分岐' },
  { id: 7, type: 'trade', area: 'global', x: 845, y: 515, next: [8] },
  { id: 8, type: 'down', area: 'global', x: 775, y: 550, next: [9] },

  // --- Global Market Pier (Bottom-Right: 9..17) ---
  { id: 9, type: 'trade', area: 'global', x: 690, y: 575, next: [10], label: '世界市場ピア', isLandmark: true },
  { id: 10, type: 'up', area: 'global', x: 605, y: 620, next: [11] },
  { id: 11, type: 'trade', area: 'global', x: 525, y: 665, next: [12] },
  { id: 12, type: 'down', area: 'global', x: 440, y: 635, next: [13] },
  { id: 13, type: 'card', area: 'global', x: 365, y: 595, next: [14] },
  { id: 14, type: 'trade', area: 'osaka', x: 295, y: 555, next: [15] },
  // Branch B junction: outer Osaka port (16) or inner Bay bridge (42)
  { id: 15, type: 'up', area: 'osaka', x: 230, y: 515, next: [16, 42], label: '大阪分岐' },
  { id: 16, type: 'trade', area: 'osaka', x: 160, y: 475, next: [17], label: '大阪港', isLandmark: true },
  { id: 17, type: 'down', area: 'osaka', x: 105, y: 420, next: [18] },

  // --- Osaka -> West Coast -> Shibuya (18..26) ---
  { id: 18, type: 'trade', area: 'osaka', x: 115, y: 355, next: [19] },
  { id: 19, type: 'up', area: 'osaka', x: 175, y: 325, next: [20] },
  { id: 20, type: 'card', area: 'osaka', x: 235, y: 295, next: [21] },
  { id: 21, type: 'trade', area: 'shibuya', x: 285, y: 255, next: [22] },
  { id: 22, type: 'down', area: 'shibuya', x: 350, y: 225, next: [23] },
  { id: 23, type: 'trade', area: 'shibuya', x: 415, y: 190, next: [24], label: '渋谷テック地区', isLandmark: true },
  { id: 24, type: 'up', area: 'shibuya', x: 485, y: 160, next: [25] },
  { id: 25, type: 'trade', area: 'shibuya', x: 555, y: 180, next: [26] },
  { id: 26, type: 'down', area: 'kabutocho', x: 615, y: 160, next: [27] },

  // --- North Harbor / Kabutocho inner loop back to 0 (27..35) ---
  { id: 27, type: 'trade', area: 'kabutocho', x: 655, y: 215, next: [28] },
  { id: 28, type: 'up', area: 'kabutocho', x: 725, y: 245, next: [29] },
  { id: 29, type: 'card', area: 'kabutocho', x: 785, y: 295, next: [30] },
  { id: 30, type: 'trade', area: 'kabutocho', x: 735, y: 350, next: [31] },
  { id: 31, type: 'down', area: 'kabutocho', x: 660, y: 335, next: [32] },
  { id: 32, type: 'trade', area: 'kabutocho', x: 595, y: 295, next: [33] },
  { id: 33, type: 'up', area: 'kabutocho', x: 555, y: 245, next: [34] },
  { id: 34, type: 'down', area: 'kabutocho', x: 605, y: 200, next: [35] },
  { id: 35, type: 'up', area: 'kabutocho', x: 650, y: 165, next: [0] },

  // --- Branch A: Central Express via Nagoya (36..41 -> joins 24) ---
  { id: 36, type: 'trade', area: 'nagoya', x: 735, y: 425, next: [37] },
  { id: 37, type: 'down', area: 'nagoya', x: 650, y: 405, next: [38] },
  { id: 38, type: 'trade', area: 'nagoya', x: 575, y: 370, next: [39], label: '名古屋取引所', isLandmark: true },
  { id: 39, type: 'card', area: 'nagoya', x: 495, y: 345, next: [40] },
  { id: 40, type: 'up', area: 'nagoya', x: 430, y: 295, next: [41] },
  { id: 41, type: 'trade', area: 'shibuya', x: 455, y: 225, next: [24] },

  // --- Branch B: Bay Bridge Shortcut (42..47 -> joins 30) ---
  { id: 42, type: 'down', area: 'osaka', x: 315, y: 465, next: [43] },
  { id: 43, type: 'trade', area: 'nagoya', x: 395, y: 430, next: [44] },
  { id: 44, type: 'up', area: 'nagoya', x: 475, y: 465, next: [45] },
  { id: 45, type: 'trade', area: 'global', x: 560, y: 495, next: [46] },
  { id: 46, type: 'card', area: 'global', x: 645, y: 470, next: [47] },
  { id: 47, type: 'down', area: 'global', x: 700, y: 415, next: [30] },
];

export const BOARD_NODES: BoardNode[] = RAW_NODES;

export const BOARD_NODE_MAP: Record<number, BoardNode> = Object.fromEntries(
  BOARD_NODES.map((n) => [n.id, n])
);

export const AREA_LABELS: Record<BoardArea, string> = {
  kabutocho: '兜町金融街',
  shibuya: '渋谷テック',
  osaka: '大阪マーケット',
  nagoya: '名古屋取引所',
  global: '世界市場ピア',
};
