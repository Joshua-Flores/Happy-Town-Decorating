import type { Choice } from './looks';

/** The colors things for the house can have. Without one, a thing looks the way it was drawn. */
export const HOUSE_COLORS = [
  { id: 'white', name: 'White', color: '#FFF6EA' },
  { id: 'gray', name: 'Gray', color: '#A9A5B8' },
  { id: 'black', name: 'Black', color: '#4A4156' },
  { id: 'red', name: 'Red', color: '#E25348' },
  { id: 'coral', name: 'Coral', color: '#FF9279' },
  { id: 'orange', name: 'Orange', color: '#FFAA4A' },
  { id: 'yellow', name: 'Yellow', color: '#FFD45E' },
  { id: 'lime', name: 'Lime', color: '#A9D46B' },
  { id: 'green', name: 'Green', color: '#5FAE74' },
  { id: 'mint', name: 'Mint', color: '#9AD9C2' },
  { id: 'teal', name: 'Teal', color: '#4BA5A5' },
  { id: 'sky', name: 'Sky blue', color: '#8CC4EA' },
  { id: 'blue', name: 'Blue', color: '#5B82CF' },
  { id: 'lilac', name: 'Lilac', color: '#C3AEEA' },
  { id: 'purple', name: 'Purple', color: '#8E68C6' },
  { id: 'pink', name: 'Pink', color: '#F9AFC6' },
  { id: 'berry', name: 'Berry', color: '#DD5F93' },
  { id: 'brown', name: 'Brown', color: '#94623F' },
] as const satisfies readonly Choice[];
export type ColorId = (typeof HOUSE_COLORS)[number]['id'];

const HEX = Object.fromEntries(HOUSE_COLORS.map((c) => [c.id, c.color])) as Record<ColorId, string>;
export const hexOf = (id: ColorId): string => HEX[id];
export const isColor = (id: unknown): id is ColorId => typeof id === 'string' && Object.hasOwn(HEX, id);
