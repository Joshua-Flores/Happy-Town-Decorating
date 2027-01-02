import { CONFIG } from '../config';
import type { Rgb } from './meshBuilder';

// What things are made of. ?new=0 in the address shows the flat look from before, to compare. It goes away when milestone 13 is done.

/** `rich` can't change while you play, because every model is made for one look. Slow phones give up the `grass` and then the `bumps`. */
export const LOOK = { rich: typeof location !== 'undefined' && new URLSearchParams(location.search).get('new') !== '0', grass: true, bumps: { value: true } };

export type Material = keyof typeof CONFIG.rich.materials;
export type Pattern = keyof typeof CONFIG.rich.pictures.steep;
export const MATERIALS = Object.keys(CONFIG.rich.materials) as Material[];
/** The pictures the materials share, in the order they are stacked for the shader. */
export const PATTERNS = [...new Set(MATERIALS.map((m) => CONFIG.rich.materials[m].pattern as Pattern))];

const made = new WeakMap<Rgb, Material>();
/** The same color, but made of something: everything drawn with it gets that material. */
export const of = <T extends Rgb>(material: Material, color: T): T => { const c = [...color] as unknown as T; made.set(c, material); return c; };
/** For colors that were worked out from another one, such as a darker shade of it. */
export const like = <T extends Rgb>(from: Rgb, color: T): T => { const m = made.get(from); if (m) made.set(color, m); return color; };
export const materialOf = (color: Rgb): Material | undefined => (LOOK.rich ? made.get(color) : undefined);
/** What the shader knows it by. 0 is for everything that has no material. */
export const numberOf = (m: Material | undefined): number => (m ? NUMBER[m] : 0);
const NUMBER = Object.fromEntries(MATERIALS.map((m, i) => [m, i + 1])) as Record<Material, number>;
