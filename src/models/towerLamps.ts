import type { Building } from '../data/types';
import type { Vec3 } from '../engine/math';
import { blocksOf, CELL, FLOOR, STREET } from './buildings';

/** Flat lights in the shape of the tallest tower. `uv` picks the dot that each corner gets its color from. */
/** The fourth number of a color is how much it covers what is behind it. */
export interface Lamps { position: number[]; uv: number[]; color: number[] }

/**
 * A light in every window of the tower, a soft glow on the walls around them, and the needle all in light.
 * The picture is `wide` dots next to each other plus one that is the glow of the whole row, and `rows` rows with `needle` more on top.
 */
export function towerLamps(b: Building, { wide, rows, needle }: { wide: number; rows: number; needle: number }, soft: number): Lamps {
  const out: Lamps = { position: [], uv: [], color: [] }, all = rows + needle;
  const quad = (corners: Vec3[], column: number, row: number, bright: number) => { for (const i of [0, 1, 2, 0, 2, 3]) { out.position.push(...corners[i]); out.uv.push((column + 0.5) / (wide + 1), (row + 0.5) / all); out.color.push(1, 1, 1, bright); } };
  let row = 0;
  for (const block of blocksOf(b)) {
    const low = Math.max(block.from, STREET), floors = Math.max(1, Math.round((block.to - low) / FLOOR)), high = (block.to - low) / floors;
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), [w, d] = side % 2 ? [block.deep, block.wide] : [block.wide, block.deep], n = Math.max(1, Math.round(w / CELL)), cell = w / n;
      const flat = (x0: number, x1: number, y0: number, y1: number, z: number): Vec3[] => ([[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as const).map(([x, y]) => [c * x + s * z, y, -s * x + c * z]);
      for (let f = 0; f < floors; f++) {
        const y = low + f * high, at = Math.min(rows - 1, row + f);
        quad(flat(-w / 2, w / 2, y, y + high, d / 2 + 0.05), wide, at, soft);
        // Two panes in each window, exactly where they are painted on the wall.
        for (let i = 0; i < n * 2; i++) { const x = -w / 2 + (Math.floor(i / 2) + (i % 2 ? 66 : 24) / 128) * cell, column = Math.max(0, Math.min(wide - 1, i + wide / 2 - n)); quad(flat(x, x + (38 / 128) * cell, y + (40 / 128) * high, y + (124 / 128) * high, d / 2 + 0.09), column, at, 1); }
      }
    }
    row += floors;
  }
  // The needle, in rings.
  const top = blocksOf(b).at(-1)!, w = Math.min(top.wide, top.deep), y = top.to + 0.5;
  const ring = (at: number, y0: number, y1: number, r0: number, r1: number, sides: number, bright: number) => {
    for (let i = 0; i < sides; i++) { const p = (k: number, r: number, h: number): Vec3 => { const a = ((k + 0.5) / sides) * Math.PI * 2; return [Math.sin(a) * r, y + h, Math.cos(a) * r]; }; quad([p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1)], wide, rows + at, bright); }
  };
  const box = Math.SQRT1_2 * w, glow = 0.85;
  ring(0, 0, 3.2, box * 0.86 + 0.15, box * 0.86 + 0.15, 4, glow); ring(1, 3.5, 6.7, box * 0.64 + 0.15, box * 0.64 + 0.15, 4, glow); ring(2, 7, 10.4, box * 0.44 + 0.15, box * 0.44 + 0.15, 4, glow);
  ring(3, 10.6, 14, w * 0.17 + 0.08, w * 0.12 + 0.08, 16, glow); ring(4, 14.4, 16.4, w * 0.1 + 0.08, 0.6, 12, 1); ring(5, 16.4, 18.4, 0.6, 0.42, 12, 1); ring(6, 18.4, 26.2, 0.32, 0.16, 8, 1);
  ring(7, 26, 26.6, 0.2, 0.62, 12, 1); ring(7, 26.6, 27.2, 0.62, 0.2, 12, 1);
  return out;
}
