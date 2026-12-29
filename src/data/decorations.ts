import type { Decoration, DecorationId, Zone } from './types';

const LANTERN = [1.0, 0.5, 0.24] as [number, number, number];

const list: Decoration[] = [
  { id: 'lantern', name: 'Red lantern', zone: 'hang', material: 'paper', icon: 'art/i-lantern.png', room: 0, solid: 0, hit: [[0, -0.55, 0, 0.5]], light: { at: [0, -0.7, 0], reach: 6.2, color: LANTERN } },
  { id: 'goat', name: 'Goat lantern', zone: 'hang', material: 'paper', icon: 'art/i-goat.png', room: 0, solid: 0, hit: [[0, -0.6, 0, 0.5]], light: { at: [0, -0.7, 0], reach: 6.2, color: [0.85, 0.66, 0.42] } },
  { id: 'crackers', name: 'Firecrackers', zone: 'hang', material: 'paper', icon: 'art/i-crackers.png', room: 0, solid: 0, hit: [[0, -0.4, 0, 0.3], [0, -0.9, 0, 0.3]] },
  { id: 'ramen', name: 'Ramen stand', zone: 'ground', material: 'wood', icon: 'art/i-ramen.png', room: 1.45, solid: 1.15, hit: [[-0.8, 0.8, 0, 0.9], [0.8, 0.8, 0, 0.9], [0, 0.6, 0, 0.9], [0, 2.3, 0, 0.9]], light: { at: [0, 1.55, 0.15], reach: 3.6, color: [0.8, 0.55, 0.28] } },
  { id: 'table', name: 'Table', zone: 'ground', material: 'wood', icon: 'art/i-table.png', room: 1.3, solid: 0.95, hit: [[0, 0.5, 0, 0.85], [-1.2, 0.3, 0, 0.35], [1.2, 0.3, 0, 0.35]] },
  { id: 'tree', name: 'Orange tree', zone: 'ground', material: 'wood', icon: 'art/i-tree.png', room: 0.7, solid: 0.6, hit: [[0, 0.3, 0, 0.5], [0, 1.35, 0, 0.75]] },
  { id: 'dragon', name: 'Dragon', zone: 'ground', material: 'soft', icon: 'art/i-dragon.png', room: 2.0, solid: 0, hit: [[0, 0.5, 0, 0.6], [-1.6, 1.4, 0, 0.6], [-0.5, 1.1, 0, 0.6], [0.6, 1.1, 0, 0.6], [1.6, 1.2, 0, 0.6]] },
  { id: 'fireworks', name: 'Fireworks', zone: 'sky', room: 0, solid: 0, hit: [[0, 0, 0, 3.5]] },
];

export const DECORATIONS = Object.fromEntries(list.map((d) => [d.id, d])) as Record<DecorationId, Decoration>;

/** What to do next with the decoration you chose. */
export const ZONE_HINTS: Record<Zone, string> = {
  hang: 'Click a rope to hang it',
  ground: 'Click the ground to put it down',
  sky: 'Click the sky to launch it',
};

/** Inner and outer color of each firework burst. */
export const SHELL_COLORS: [string, string][] = [['#FFCA30', '#FF4E80'], ['#FF5696', '#FFE26E'], ['#48E2D6', '#FFD648'], ['#FF4A38', '#FFDE64'], ['#B98CFF', '#FFE26E']];
