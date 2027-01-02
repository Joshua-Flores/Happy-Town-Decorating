import type { City } from '../data/types';
import { CONFIG } from '../config';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, type Model } from '../engine/toon';
import { disc, grassPicture, over } from './ground';
import { LOOK, of } from '../engine/surfaces';
import { C, rgb, shade } from './palette';
import { richAsphalt, richGrass, richSlabs, richTiles } from './richGround';

type Area = { x: [number, number]; z: [number, number] };
type Kind = 'street' | 'lawn' | 'square' | 'walk';
const rnd = (n: number) => { const v = Math.sin(n * 57.31 + 2.7) * 43758.5; return v - Math.floor(v); };
const has = ({ x, z }: Area, a: number, b: number) => a > x[0] && a < x[1] && b > z[0] && b < z[1];
/** Meters of ground in one picture. */
const TILE: Record<Kind, number> = { street: 6, lawn: CONFIG.town.ground.grassTile, square: 3.2, walk: 3 };

/** The ground of New York: sidewalks with curbs, streets that lie a little lower, squares and lawns. It goes from `z[0]` to `z[1]`, and `wide` meters to both sides. */
export function cityGround(city: Pick<City, 'low' | 'lawns' | 'squares' | 'crossings'>, renderer: Renderer, { z, wide }: { z: [number, number]; wide: number }): Model[] {
  const { low: { deep, areas }, lawns, squares, crossings } = city, all = [...areas, ...lawns, ...squares];
  const kindAt = (x: number, z: number): Kind => (areas.some((a) => has(a, x, z)) ? 'street' : lawns.some((a) => has(a, x, z)) ? 'lawn' : squares.some((a) => has(a, x, z)) ? 'square' : 'walk');
  const cuts = (k: 'x' | 'z') => { const ends = k === 'x' ? [-wide, wide] : z; return [...new Set([...ends, ...all.flatMap((a) => a[k])])].filter((v) => v >= ends[0] && v <= ends[1]).sort((a, b) => a - b); }, xs = cuts('x'), zs = cuts('z');
  const flat: Record<Kind, MeshBuilder> = { street: new MeshBuilder(), lawn: new MeshBuilder(), square: new MeshBuilder(), walk: new MeshBuilder() }, curbs = new MeshBuilder(), marks = new MeshBuilder();
  const sheet = (g: MeshBuilder, [x0, x1]: number[], [z0, z1]: number[], y: number, color: readonly number[] = C.white) => g.add([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [[0, 2, 1], [0, 3, 2]], color, true, [[0, 0], [0, 0], [0, 0], [0, 0]]);
  // Every rectangle of the map is one kind of ground. Where a street meets something else there is a curb.
  const pale = (rich: string, plain: string) => of('stone', rgb(LOOK.rich ? rich : plain)), stone = pale('#CDC2B4', '#EFE8E2'), side = pale('#B3A89C', '#C9C0C4'), edge = pale('#BFB2A0', '#D9CCB8');
  xs.slice(1).forEach((x1, i) => zs.slice(1).forEach((z1, k) => {
    const x0 = xs[i], z0 = zs[k], kind = kindAt((x0 + x1) / 2, (z0 + z1) / 2), y = kind === 'street' ? -deep : 0;
    sheet(flat[kind], [x0, x1], [z0, z1], y);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = kindAt((x0 + x1) / 2 + dx * ((x1 - x0) / 2 + 0.01), (z0 + z1) / 2 + dz * ((z1 - z0) / 2 + 0.01));
      const strip = (wide: number, low: number, high: number, color: readonly number[]) => { const ax = dx ? (dx > 0 ? x1 : x0) - (dx * wide) / 2 : (x0 + x1) / 2, az = dz ? (dz > 0 ? z1 : z0) - (dz * wide) / 2 : (z0 + z1) / 2; 
        const long = dx ? z1 - z0 : x1 - x0, n = LOOK.rich && Math.hypot(ax, az) < CONFIG.rich.curb.city ? Math.max(1, Math.round(long / CONFIG.rich.curb.long)) : 1, each = long / n, gap = n > 1 && low >= 0 ? CONFIG.rich.curb.gap * 0.6 : 0; // stone by stone, where you can see it
        for (let m = 0; m < n; m++) { const o = (m + 0.5) * each - long / 2; curbs.box(dx ? ax : ax + o, low, dz ? az : az + o, dx ? wide : each - gap, high - low, dz ? wide : each - gap, n > 1 ? shade(color, 0.93 + rnd(m * 3.1 + ax + az) * 0.12) : color); } };
      if (deep && kind !== 'street' && next === 'street') { strip(0.3, 0, 0.012, stone); strip(0.02, -deep, 0, side); }
      if (kind === 'lawn' && next !== 'lawn') strip(0.18, 0, 0.09, edge);
    }
  }));
  // Lines down the middle of each street, except where people cross or streets meet.
  const y = -deep + 0.004, open = (x: number, z: number, own: Area) => !crossings.some((c) => x > c.x[0] - 0.6 && x < c.x[1] + 0.6 && z > c.z[0] - 0.6 && z < c.z[1] + 0.6) && !areas.some((a) => a !== own && has(a, x, z)), yellow = rgb(LOOK.rich ? '#D9A93C' : '#F7C948'), white = rgb(LOOK.rich ? '#DCD6CC' : '#F7F3F0');
  for (const a of areas) {
    const tall = a.z[1] - a.z[0] > a.x[1] - a.x[0], [from, to] = tall ? a.z : a.x, mid = tall ? (a.x[0] + a.x[1]) / 2 : (a.z[0] + a.z[1]) / 2;
    for (let t = from + 0.5; t < to - 1; t += 1) for (const off of [-0.13, 0.13]) if (open(tall ? mid : t + 0.5, tall ? t + 0.5 : mid, a)) { if (tall) sheet(marks, [mid + off - 0.055, mid + off + 0.055], [t, t + 1.001], y, yellow); else sheet(marks, [t, t + 1.001], [mid + off - 0.055, mid + off + 0.055], y, yellow); }
  }
  for (const { x, z, along } of crossings) {
    const [a, b] = along === 'z' ? x : z, inside = 0.5, n = Math.floor((b - a - inside * 2) / 1.05), step = (b - a - inside * 2) / n;
    for (let i = 0; i < n; i++) { const s = [a + inside + i * step + step * 0.22, a + inside + i * step + step * 0.78]; if (along === 'z') { if (kindAt((s[0] + s[1]) / 2, (z[0] + z[1]) / 2) === 'street') sheet(marks, s, z, y, white); } else if (kindAt((x[0] + x[1]) / 2, (s[0] + s[1]) / 2) === 'street') sheet(marks, x, s, y, white); }
  }
  for (const [x, z] of [[1.6, -9], [-1.9, 13], [-20, -26.8], [27, -25], [18, 30.6], [-33, 29]]) if (kindAt(x, z) === 'street') { disc(marks, [x, z], 0.42, y, rgb('#575468')); disc(marks, [x, z], 0.34, y + 0.002, rgb('#6F6C80')); }
  const rich = { street: richAsphalt, lawn: richGrass, square: richTiles, walk: richSlabs } satisfies Record<Kind, unknown>;
  const paint: Record<Kind, () => HTMLCanvasElement> = { street: asphalt, lawn: grassPicture, square: tiles, walk: slabs };
  return [
    ...(Object.keys(flat) as Kind[]).filter((k) => flat[k].count).map((k) => { over(flat[k], (a, b) => [a / TILE[k], b / TILE[k]]); return makeModel(flat[k], { line: 0, ...(LOOK.rich ? rich[k](renderer) : { map: renderer.texture(paint[k]()) }), castShadow: false, under: 4 }); }),
    makeModel(marks, { line: 0, castShadow: false, under: 2 }),
    makeModel(curbs, { line: 0, castShadow: false }),
  ];
}

const board = (size: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; return [canvas, canvas.getContext('2d')!]; };
/** Big pale slabs, for the sidewalks. */
function slabs(): HTMLCanvasElement {
  const [canvas, x] = board(512); x.fillStyle = '#B9AFB4'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 2; i++) {
    x.fillStyle = ['#DDD6D3', '#D7CFCE', '#E1DBD7', '#D9D2D1'][r * 2 + i]; x.beginPath(); x.roundRect(i * 256 + 3, r * 256 + 3, 250, 250, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(i * 256 + 8, r * 256 + 5, 240, 4);
    for (let n = 0; n < 9; n++) { x.fillStyle = 'rgba(120,104,124,.12)'; x.beginPath(); x.ellipse(i * 256 + 20 + rnd(n + r * 9 + i * 3) * 216, r * 256 + 20 + rnd(n * 3 + r + i * 7) * 216, 5, 3, n, 0, 7); x.fill(); }
  }
  return canvas;
}
/** Cream and rose tiles with small diamonds, for the squares. */
function tiles(): HTMLCanvasElement {
  const [canvas, x] = board(512), k = 128; x.fillStyle = '#C6B4AE'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { x.fillStyle = (r + i) % 2 ? ['#EFE3D6', '#F3E8DC'][r % 2] : ['#E6C9C0', '#E9D0C6'][i % 2]; x.fillRect(i * k + 2, r * k + 2, k - 4, k - 4); }
  x.fillStyle = '#8FA8C4'; for (let r = 0; r <= 4; r += 2) for (let i = 0; i <= 4; i += 2) { x.beginPath(); x.moveTo(i * k, r * k - 20); x.lineTo(i * k + 20, r * k); x.lineTo(i * k, r * k + 20); x.lineTo(i * k - 20, r * k); x.fill(); }
  return canvas;
}
function asphalt(): HTMLCanvasElement {
  const [canvas, x] = board(512); x.fillStyle = '#807C8E'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 700; i++) { x.fillStyle = i % 3 ? 'rgba(60,54,76,.16)' : 'rgba(255,250,255,.13)'; const r = 1.4 + rnd(i) * 1.8; x.beginPath(); x.arc(rnd(i + 900) * 512, rnd(i + 1900) * 512, r, 0, 7); x.fill(); }
  return canvas;
}

/** A bright day: blue above, pale near the ground, and round white clouds. It is mirrored to go all the way around. */
export function daySky(clouds = true): HTMLCanvasElement {
  const canvas = document.createElement('canvas'), W = (canvas.width = 2048), H = (canvas.height = 1024), x = canvas.getContext('2d')!, sky = x.createLinearGradient(0, 0, 0, H);
  for (const [t, c] of [[0, '#3F93E4'], [0.45, '#66B2F0'], [0.8, '#A9D8F8'], [1, '#D6EFFD']] as const) sky.addColorStop(t, c);
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  if (!clouds) return canvas;
  // Clouds with a flat bottom, in three shades.
  for (const [cx, cy, s, n] of [[230, 640, 1.15, 1], [760, 520, 0.8, 2], [1220, 700, 1.3, 3], [1700, 560, 1, 4], [520, 800, 0.6, 5], [1500, 830, 0.55, 6], [1000, 850, 0.5, 7], [1930, 790, 0.7, 8]]) {
    const puffs = Array.from({ length: 8 }, (_, i) => { const t = i / 7 - 0.5; return [cx + t * 300 * s, cy - (0.25 - t * t) * 190 * s * (0.75 + rnd(n * 9 + i) * 0.5), (34 + (0.25 - t * t) * 170 * (0.8 + rnd(n + i * 5) * 0.4)) * s]; });
    x.save(); x.beginPath(); x.rect(0, 0, W, cy + 16 * s); x.clip();
    for (const [dy, c] of [[14 * s, '#CFE3F5'], [4 * s, '#EAF5FD'], [-7 * s, '#FFFFFF']] as const) { x.fillStyle = c; for (const [a, b, r] of puffs) { x.beginPath(); x.arc(a, b + dy, Math.max(4, r - (dy < 0 ? 5 * s : 0)), 0, 7); x.fill(); } }
    x.restore();
  }
  return canvas;
}

/** A clear night: deep blue, a little pink where the city shines up into it, stars, and a moon. */
export function nightSky(): HTMLCanvasElement {
  const canvas = document.createElement('canvas'), W = (canvas.width = 2048), H = (canvas.height = 1024), x = canvas.getContext('2d')!, sky = x.createLinearGradient(0, 0, 0, H);
  for (const [t, c] of [[0, '#141B4D'], [0.5, '#25307A'], [0.8, '#4A4596'], [1, '#7A5AA6']] as const) sky.addColorStop(t, c);
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) { const r = 0.7 + rnd(i + 11) ** 3 * 2.6; x.globalAlpha = 0.45 + rnd(i + 70) * 0.55; x.fillStyle = i % 5 ? '#FFFFFF' : '#FFE9B8'; x.beginPath(); x.arc(rnd(i + 300) * W, rnd(i + 900) ** 1.3 * H * 0.92, r, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  const halo = x.createRadialGradient(1480, 560, 40, 1480, 560, 190); halo.addColorStop(0, 'rgba(255,240,200,.5)'); halo.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = halo; x.fillRect(1280, 360, 400, 400);
  x.fillStyle = '#FFF3CF'; x.beginPath(); x.arc(1480, 560, 58, 0, 7); x.fill(); x.fillStyle = '#F0DDB0'; for (const [a, b, r] of [[1462, 540, 11], [1502, 575, 15], [1478, 592, 7]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  return canvas;
}
