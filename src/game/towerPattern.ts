import { LIGHT_COLORS, type LightColorId, type PatternId, type TowerDesign, type TowerPart } from '../data/towerLights';

/** The tower's windows are the dots of one big picture: this many next to each other on its front, and this many rows of them, with the rows of the needle on top. */
export const DOTS = { wide: 24, rows: 28, needle: 8 };
/** The rows where the middle and the top begin. */
const MIDDLE = 6, TOP = 23;
export const partOf = (row: number): TowerPart => (row < MIDDLE ? 'bottom' : row < TOP ? 'middle' : row < DOTS.rows ? 'top' : 'needle');

type Light = readonly [number, number, number];
const hex = (h: string): Light => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as Light;
const COLORS = new Map<LightColorId, Light>(LIGHT_COLORS.filter((c) => c.id !== 'rainbow').map((c) => [c.id, hex(c.color)])), WHITE: Light = hex('#FFF9F0');
/** A bright color from the rainbow. `turn` goes around once from 0 to 1. */
const hue = (turn: number): Light => [0, 2, 1].map((k) => { const v = Math.abs((((turn + k / 3) % 1) + 1) % 1 * 6 - 3) - 1; return 0.12 + 0.88 * Math.max(0, Math.min(1, v)); }) as unknown as Light;
const rnd = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const wrap = (v: number, n: number) => ((v % n) + n) % n;

const HEART = ['.###..###.', '##########', '##########', '##########', '.########.', '..######..', '...####...', '....##....'];
/** Rows from one heart to the next, and the column where they begin. They go up the middle, where the tower is wide enough for them everywhere. */
const HIGH = 11, LEFT = 7;
const inHeart = (x: number, y: number): boolean => HEART[HIGH - 3 - Math.floor(wrap(y, HIGH))]?.[x - LEFT] === '#';

/** How bright a dot is, and how much of it is white. */
const MOVES: Record<PatternId, (x: number, y: number, t: number) => [number, number]> = {
  still: () => [1, 0],
  breathe: (_x, y, t) => [0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * 1.7 - y * 0.03)), 0],
  twinkle: (x, y, t) => { const own = rnd(x, y), s = Math.max(0, Math.sin(t * (1 + own * 1.4) + own * 40)) ** 5; return [0.14 + 0.86 * s, s * 0.35]; },
  waves: (_x, y, t) => [0.1 + 0.9 * (0.5 + 0.5 * Math.sin(y * 0.62 - t * 2.6)) ** 1.6, 0],
  stripes: (x, y, t) => (wrap(x + y - t * 4, 8) < 4 ? [1, 0] : [0.85, 1]),
  hearts: (x, y, t) => (inHeart(x, y - t * 2.4) ? [1, 0] : [0.1, 0]),
  snow: (x, y, t) => { const own = rnd(x, 3); return wrap(y + t * (2.2 + own * 2.4) + own * 60, 9 + Math.floor(rnd(x, 8) * 5)) < 1 ? [1, 1] : [0.22, 0]; },
  dance: (x, y, t) => { const v = rnd(Math.floor(x / 4) + Math.floor(y / 3) * 7, Math.floor(t * 1.8)); return [v < 0.35 ? 0.1 : v < 0.65 ? 0.5 : 1, v > 0.88 ? 0.6 : 0]; },
};

/** The light of one dot after `t` seconds: red, green and blue from 0 to 1. `row` counts from the bottom. */
export function dotAt(design: TowerDesign, x: number, row: number, t: number): Light {
  const part = partOf(row), id = design[part], [bright, white] = part === 'needle' && (design.pattern === 'hearts' || design.pattern === 'snow') ? [1, 0] : MOVES[design.pattern](part === 'needle' ? 0 : x, row, t);
  const c = COLORS.get(id) ?? hue(row * 0.035 + x * 0.012 - t * 0.12);
  return c.map((v, i) => (v + (WHITE[i] - v) * white) * bright) as unknown as Light;
}
/** The whole picture, for the tower: four bytes for each dot, one row after the other from the bottom up. The last dot of each row is what the row looks like from far away, for the glow on the wall. */
export function paintDots(design: TowerDesign, t: number, into: Uint8Array): void {
  const { wide, rows, needle } = DOTS;
  let at = 0;
  for (let row = 0; row < rows + needle; row++) {
    const sum = [0, 0, 0];
    for (let x = 0; x < wide; x++) { const c = dotAt(design, x, row, t); for (let k = 0; k < 3; k++) { sum[k] += c[k]; into[at++] = c[k] * 255; } into[at++] = 255; }
    for (const v of sum) into[at++] = (v / wide) * 255;
    into[at++] = 255;
  }
}
