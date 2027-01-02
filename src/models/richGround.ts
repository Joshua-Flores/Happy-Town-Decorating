import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, type Texture } from 'three';
import { CONFIG } from '../config';
import type { Renderer } from '../engine/renderer';
import { hills, relief } from '../engine/surfacePictures';
import { rgb } from './palette';

// The ground of Happy Town in the richer look: the same stones in the same places, but worn, with rounded edges, and grass with blades in it.
interface Ground { map: Texture; relief: Texture }
const made = new Map<string, Ground>();
const chance = (n: number) => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };
const clamp = (v: number) => Math.max(0, Math.min(1, v)), step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function slopes(size: number, paint: Parameters<typeof relief>[1], steep: number): Texture {
  const t = new DataTexture(relief(size, paint, steep), size, size, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
const board = (size: number) => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; return { canvas, x: canvas.getContext('2d', { willReadFrequently: true })! }; };

/** Four rows of two stones, half a stone further in every other row. */
export function richStones(renderer: Renderer): Ground {
  if (made.has('stones')) return made.get('stones')!;
  const { size } = CONFIG.rich.ground, { canvas, x } = board(size), image = x.createImageData(size, size), heights = new Float32Array(size * size), gap = rgb('#85695A');
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const u = px / size, v = py / size, wave = (hills(u, v, 14, 14, 31) - 0.5) * 0.035, row = Math.floor(v * 4), along = u * 2 - (row % 2) * 0.5 + 1, i = Math.floor(along) % 2;
    // How far inside the stone this is, in halves of its height, with round corners.
    const a = (1 - Math.abs((along % 1) * 2 - 1)) * 2, b = 1 - Math.abs((v * 4 - row) * 2 - 1), corner = 0.3, near = a < corner && b < corner ? corner - Math.hypot(corner - a, corner - b) : Math.min(a, b), inside = near + wave;
    const id = row * 7 + i * 3 + 1, t = chance(id), stone = step(0.05, 0.1, inside), rim = step(0.08, 0.26, inside), fine = hills(u, v, 200, 200, 32), worn = hills(u, v, 9, 9, 33) * 0.6 + hills(u, v, 30, 30, 34) * 0.4, pit = step(0.8, 0.93, hills(u, v, 30, 52, 35)) * step(0.5, 0.7, hills(u, v, 7, 7, 37)) * rim;
    const tone = (0.9 + t * 0.14) * (0.86 + worn * 0.2 + fine * 0.07) * (0.88 + rim * 0.12 + step(0.08, 0.15, inside) * (1 - step(0.15, 0.26, inside)) * 0.1) * (1 - pit * 0.2), base = [0.77 + chance(id + 20) * 0.03, 0.635 + chance(id + 30) * 0.02, 0.5 + chance(id + 40) * 0.03], k = (py * size + px) * 4;
    for (let c = 0; c < 3; c++) image.data[k + c] = clamp(gap[c] * (0.75 + fine * 0.35) * (1 - stone) + base[c] * tone * stone) * 255;
    image.data[k + 3] = 255;
    heights[k / 4] = stone * 0.35 + rim * 0.4 + worn * 0.16 + fine * 0.03 - pit * 0.14;
  }
  x.putImageData(image, 0, 0);
  const ground = { map: renderer.texture(canvas), relief: slopes(size, (u, v) => ({ high: heights[Math.round(v * size) * size + Math.round(u * size)], tone: 0.3 + hills(u, v, 3, 3, 36) * 0.4, rough: 0.86 }), 5) };
  made.set('stones', ground);
  return ground;
}

/** Thousands of short blades, painted from dark at the bottom to light on top. The same strokes in gray say how high they are. */
export function richGrass(renderer: Renderer): Ground {
  if (made.has('grass')) return made.get('grass')!;
  const { size } = CONFIG.rich.ground, color = board(size), high = board(size), count = 17000;
  color.x.fillStyle = '#4F7B36'; color.x.fillRect(0, 0, size, size); high.x.fillStyle = '#000'; high.x.fillRect(0, 0, size, size);
  for (let i = 0; i < count; i++) {
    const t = i / count, cx = chance(i) * size, cy = chance(i + 0.37) * size, lean = (chance(i + 0.71) - 0.5) * 1.7, long = 16 + chance(i + 0.13) * 20, half = 2 + chance(i + 0.9) * 1.6, dx = Math.sin(lean) * long, dy = -Math.cos(lean) * long, warm = hills(cx / size, cy / size, 5, 5, 41), light = 33 + t * 11 + chance(i + 0.5) * 6;
    for (const ox of cx < 40 ? [0, size] : cx > size - 40 ? [0, -size] : [0]) for (const oy of cy < 40 ? [0, size] : cy > size - 40 ? [0, -size] : [0]) for (const [x, style] of [[color.x, `hsl(${92 - warm * 22 - t * 6} ${34 + warm * 6}% ${light - 2}%)`], [high.x, `hsl(0 0% ${15 + t * 75}%)`]] as const) {
      const a = cx + ox, b = cy + oy; // wide at the bottom, and pointed
      x.fillStyle = style; x.beginPath(); x.moveTo(a - half, b); x.quadraticCurveTo(a - half + dx * 0.2, b + dy * 0.6, a + dx, b + dy); x.quadraticCurveTo(a + half + dx * 0.2, b + dy * 0.6, a + half, b); x.fill();
    }
  }
  const gray = high.x.getImageData(0, 0, size, size).data;
  const ground = { map: renderer.texture(color.canvas), relief: slopes(size, (u, v) => ({ high: gray[(Math.round(v * size) * size + Math.round(u * size)) * 4] / 255, tone: 0.25 + hills(u, v, 4, 4, 42) * 0.5, rough: 0.925 }), 0.8) };
  made.set('grass', ground);
  return ground;
}

interface Paving { /** Stones across a picture. */ n: number; size: number; gap: string; wide: number; round: number; cracks: number; color: (i: number, j: number) => readonly number[] }
/** Square stones that people have walked on for years: round edges, stains, and a few cracks. */
function paving(key: string, renderer: Renderer, { n, size, gap, wide, round, cracks, color }: Paving): Ground {
  if (made.has(key)) return made.get(key)!;
  const { canvas, x } = board(size), image = x.createImageData(size, size), heights = new Float32Array(size * size), low = rgb(gap);
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const u = px / size, v = py / size, i = Math.floor(u * n), j = Math.floor(v * n), a = Math.min(u * n - i, 1 - (u * n - i)), b = Math.min(v * n - j, 1 - (v * n - j)), near = a < round && b < round ? round - Math.hypot(round - a, round - b) : Math.min(a, b), inside = near + (hills(u, v, 24, 24, 81) - 0.5) * 0.012;
    const stone = step(wide * 0.6, wide, inside), rim = step(wide, wide * 3.4, inside), fine = hills(u, v, 230, 230, 82), worn = hills(u, v, 6, 6, 83) * 0.55 + hills(u, v, 24, 24, 84) * 0.45, spot = step(0.9, 0.97, hills(u, v, 30, 30, 85)) * step(0.45, 0.7, hills(u, v, 6, 6, 80)) * rim;
    const own = chance(i * 7.1 + j * 3.3 + 5), wander = Math.abs(hills(u, v, 4, 4, 86) + (hills(u, v, 30, 30, 87) - 0.5) * 0.09 - 0.5), crack = (1 - step(0, 0.008, wander)) * step(1 - cracks, 1 - cracks + 0.2, hills(u, v, 5, 5, 88)) * rim;
    const base = color(i, j), tone = (0.95 + own * 0.07) * (0.87 + worn * 0.2 + fine * 0.06) * (0.9 + rim * 0.1) * (1 - spot * 0.2) * (1 - crack * 0.42), k = (py * size + px) * 4;
    for (let c = 0; c < 3; c++) image.data[k + c] = clamp(low[c] * (0.8 + fine * 0.3) * (1 - stone) + base[c] * tone * stone) * 255;
    image.data[k + 3] = 255; heights[k / 4] = stone * 0.4 + rim * 0.32 + worn * 0.1 + fine * 0.035 - spot * 0.05 - crack * 0.22;
  }
  x.putImageData(image, 0, 0);
  const ground = { map: renderer.texture(canvas), relief: slopes(size, (u, v) => ({ high: heights[Math.round(v * size) * size + Math.round(u * size)], tone: 0.3 + hills(u, v, 3, 3, 89) * 0.4, rough: 0.84 }), 4.5) };
  made.set(key, ground);
  return ground;
}
const SLABS = ['#CFC3B5', '#C8BCAE', '#D4C9BB', '#CBBFB2'].map(rgb), CHECKS = ['#E3D2BB', '#DCC9B1', '#D9A797', '#D39E8F'].map(rgb);
/** Large gray stones for the sidewalks of New York. */
export const richSlabs = (renderer: Renderer): Ground => paving('slabs', renderer, { n: 2, size: 1024, gap: '#8F8378', wide: 0.011, round: 0.035, cracks: 0.44, color: (i, j) => SLABS[j * 2 + i] });
/** Cream and rose tiles for its squares. */
export const richTiles = (renderer: Renderer): Ground => paving('tiles', renderer, { n: 4, size: 1024, gap: '#A8988A', wide: 0.014, round: 0.03, cracks: 0.34, color: (i, j) => CHECKS[((i + j) % 2) * 2 + (j % 2)] });
/** Small dark stones pressed together, with a few cracks that were filled. */
export function richAsphalt(renderer: Renderer): Ground {
  if (made.has('asphalt')) return made.get('asphalt')!;
  const { size } = CONFIG.rich.ground, { canvas, x } = board(size), image = x.createImageData(size, size), heights = new Float32Array(size * size);
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const u = px / size, v = py / size, fine = hills(u, v, 256, 256, 91), grit = hills(u, v, 128, 128, 92), worn = hills(u, v, 4, 4, 93) * 0.6 + hills(u, v, 18, 18, 94) * 0.4, wander = Math.abs(hills(u, v, 3, 3, 95) + (hills(u, v, 24, 24, 96) - 0.5) * 0.07 - 0.5), tar = (1 - step(0.002, 0.009, wander)) * step(0.5, 0.64, hills(u, v, 3, 3, 97)), k = (py * size + px) * 4, light = (0.34 + worn * 0.09 + (fine - 0.5) * 0.14 + step(0.74, 0.9, grit) * 0.1) * (1 - tar * 0.45);
    image.data[k] = clamp(light * 1.0) * 255; image.data[k + 1] = clamp(light * 0.985) * 255; image.data[k + 2] = clamp(light * 1.04) * 255; image.data[k + 3] = 255; heights[k / 4] = fine * 0.35 + grit * 0.4 - tar * 0.1;
  }
  x.putImageData(image, 0, 0);
  const ground = { map: renderer.texture(canvas), relief: slopes(size, (u, v) => ({ high: heights[Math.round(v * size) * size + Math.round(u * size)], tone: 0.25 + hills(u, v, 3, 3, 98) * 0.5, rough: 0.9 }), 1.6) };
  made.set('asphalt', ground);
  return ground;
}
