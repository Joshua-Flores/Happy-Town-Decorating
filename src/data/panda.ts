import type { PandaPose } from '../models/panda';
import type { FurnitureId } from './furniture';
import type { Choice } from './looks';

// Everything you can choose for your panda. To add a style, add it here and draw it in models/panda.ts.

/** `light` is the white part of a real panda, and `dark` the black part. */
export interface Fur extends Choice { light: string; dark: string; nose: string; /** Inside its ears, and hearts on its cheeks. */ cheek: string }
export const FURS = [
  { id: 'classic', name: 'Black and white', light: '#FFF8EE', dark: '#3A3346', nose: '#2B1B3D', cheek: '#F9B7B0' },
  { id: 'brown', name: 'Brown and cream', light: '#FFF0D6', dark: '#8A5A3A', nose: '#5A3524', cheek: '#F4A98C' },
  { id: 'honey', name: 'Honey', light: '#FFE9B0', dark: '#C9812E', nose: '#7A4420', cheek: '#F59C7A' },
  { id: 'pink', name: 'Pink', light: '#FFF0F4', dark: '#EE7FA6', nose: '#A93F68', cheek: '#FFA9C0' },
  { id: 'purple', name: 'Purple', light: '#F7EFFF', dark: '#8D6ACB', nose: '#4F3585', cheek: '#F3A6D0' },
  { id: 'blue', name: 'Blue', light: '#EFF8FF', dark: '#4F86CF', nose: '#28477F', cheek: '#F6AFC2' },
  { id: 'mint', name: 'Mint', light: '#F1FFF6', dark: '#4DB491', nose: '#22644F', cheek: '#F9B7B0' },
  { id: 'night', name: 'Night sky', light: '#C9C6F2', dark: '#33346B', nose: '#1F1D45', cheek: '#EBA0D6' },
  { id: 'flipped', name: 'Upside-down colors', light: '#4B4358', dark: '#FFF8EE', nose: '#2B1B3D', cheek: '#F2909C' },
] as const satisfies readonly Fur[];

export const PANDA_PARTS = {
  fur: FURS,
  eyes: [{ id: 'round', name: 'Round' }, { id: 'sparkle', name: 'Sparkly' }, { id: 'lashes', name: 'Lashes' }, { id: 'smiley', name: 'Smiley' }],
  patches: [{ id: 'drops', name: 'Drops' }, { id: 'round', name: 'Round' }, { id: 'hearts', name: 'Hearts' }, { id: 'stars', name: 'Stars' }],
  cheeks: [{ id: 'none', name: 'Nothing' }, { id: 'hearts', name: 'Hearts' }, { id: 'freckles', name: 'Freckles' }],
} as const satisfies Record<string, readonly Choice[]>;
export type PandaPart = keyof typeof PANDA_PARTS;
export type PandaLook = { [P in PandaPart]: (typeof PANDA_PARTS)[P][number]['id'] };

export const PANDA_SECTIONS: { part: PandaPart; name: string; crop: 'whole' | 'face' }[] = [
  { part: 'fur', name: 'Fur', crop: 'whole' }, { part: 'eyes', name: 'Eyes', crop: 'face' }, { part: 'patches', name: 'Eye patches', crop: 'face' }, { part: 'cheeks', name: 'Cheeks', crop: 'face' },
];

export const FIRST_PANDA: PandaLook = { fur: 'classic', eyes: 'round', patches: 'drops', cheeks: 'none' };
export const NAME_LONG = 12;
/** Names the "Surprise me" button picks from. The first is what a panda without a name is called. */
export const PANDA_NAMES = ['Bamboo', 'Mochi', 'Dumpling', 'Bao', 'Pepper', 'Oreo', 'Noodle', 'Pickle', 'Cookie', 'Waffles', 'Bubbles', 'Peanut'];

/** What the panda does with things she puts in the house. With `on` it climbs up: how high, and how far forward. Without it, it stays in front. */
export const PANDA_USES: Partial<Record<FurnitureId, { pose: PandaPose; on?: [number, number]; happy?: boolean }>> = {
  bambooGrove: { pose: 'eat' }, bambooPot: { pose: 'eat' }, bambooPile: { pose: 'eat' }, snackBasket: { pose: 'eat' }, iceTreat: { pose: 'eat', happy: true },
  pandaBed: { pose: 'sit', on: [0.24, 0] }, climbTree: { pose: 'sit', on: [0.66, 0.06], happy: true }, hammock: { pose: 'roll', on: [0.44, 0], happy: true }, mossRock: { pose: 'sit', on: [0.46, 0] },
  rockCave: { pose: 'sleep', on: [0.08, 0] }, pandaPool: { pose: 'sit', on: [0.03, 0], happy: true }, snowPile: { pose: 'roll', on: [0.3, 0.12], happy: true },
  tireSwing: { pose: 'sit' }, hollowLog: { pose: 'sit' }, petBall: { pose: 'sit', happy: true }, trampoline: { pose: 'roll', on: [0.35, 0], happy: true },
};
export const PANDA_BED: FurnitureId = 'pandaBed';

export interface MyPanda {
  look: PandaLook; name: string;
  /** You have said hi. */
  met: boolean;
  /** It is out with you, not at home. */
  out: boolean;
}

/** Makes a whole panda out of whatever was saved, so an old or broken save never stops the game. */
export function mendPanda(saved: unknown): MyPanda {
  const from = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>, was = (from.look && typeof from.look === 'object' ? from.look : {}) as Record<string, unknown>, look: Record<string, string> = { ...FIRST_PANDA };
  for (const [part, choices] of Object.entries(PANDA_PARTS)) if (choices.some((c) => c.id === was[part])) look[part] = was[part] as string;
  const met = from.met === true;
  return { look: look as PandaLook, name: mendName(from.name), met, out: met && from.out === true };
}
export const mendName = (name: unknown): string => (typeof name === 'string' ? name.trim().slice(0, NAME_LONG) : '') || PANDA_NAMES[0];

export function surprisePanda(random: () => number = Math.random): PandaLook {
  return Object.fromEntries(Object.entries(PANDA_PARTS).map(([part, choices]) => [part, choices[Math.floor(random() * choices.length)].id])) as PandaLook;
}
