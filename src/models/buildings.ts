import type { Building, FacadeId, Solid } from '../data/types';
import { M4 } from '../engine/math';
import { MeshBuilder, type Rgb } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { C as COLORS, GREENS, lit, PI, rgb, shade } from './palette';
import { awning } from './shops';
import { shine } from './townParts';

// The tall buildings of New York. Their walls are painted pictures of windows that repeat, and everything that sticks out is built.
export const FLOOR = 3.4, CELL = 3;
const ACROSS = 4; // meters for one floor and one window, and how many of each are in a picture
/** How high the shops and lobbies at street level are. */
export const STREET = 4.4;
const C = { ...COLORS, ...GREENS, silver: of('steel', COLORS.silver), red: of('gloss', COLORS.red) };
const SIDES = [-1, 1], WHITE = of('paint', rgb('#FFF8EE')), GOLD = of('metal', rgb('#EFC673')), DARK = of('metal', rgb('#3B3650')), SHINE = of('glass', rgb('#7C9DAE')), WARM = lit(of('glass', rgb('#F3DFB4')), 0.16), LEAD = of('metal', rgb('#8E8A9C'));
const rnd = (n: number) => { const v = Math.sin(n * 12.9898 + 4.1) * 43758.5; return v - Math.floor(v); };

interface Block { from: number; to: number; wide: number; deep: number }
/** The building as boxes on top of each other, the lowest first. Whole floors, so no window is cut in half. */
export function blocksOf({ wide, deep, high, steps = [] }: Pick<Building, 'wide' | 'deep' | 'high' | 'steps'>): Block[] {
  const edges = [0, ...steps.map((s) => s.from), high];
  return edges.slice(0, -1).map((from, i) => { const inside = i ? steps[i - 1].inside : 0; return { from, to: edges[i + 1], wide: wide - inside * 2, deep: deep - inside * 2 }; });
}
export const buildingSolid = ({ at, turn, wide, deep, high }: Building): Solid => ({ at, turn, half: [wide / 2, deep / 2], high });
export const buildingPlace = ({ at, turn }: Pick<Building, 'at' | 'turn'>) => M4.of(M4.move(at[0], 0, at[1]), M4.ry(turn));

/** The painted walls of a building. Texture positions count in pictures of 4 by 4 windows. */
export function buildingWalls(g: MeshBuilder, b: Building): void {
  const tint = b.tint ? rgb(b.tint) : C.white, base = b.street === 'wall' ? 0 : STREET;
  g.with(buildingPlace(b), (q) => blocksOf(b).forEach(({ from, to, wide, deep }) => {
    const low = Math.max(from, base), floors = Math.max(1, Math.round((to - low) / FLOOR));
    for (let side = 0; side < 4; side++) q.with(M4.ry((side * PI) / 2), (f) => {
      const [w, d] = side % 2 ? [deep, wide] : [wide, deep], n = Math.max(1, Math.round(w / CELL)), u = n / ACROSS, v = floors / ACROSS;
      f.add([[-w / 2, low, d / 2], [w / 2, low, d / 2], [w / 2, to, d / 2], [-w / 2, to, d / 2]], [[0, 1, 2], [0, 2, 3]], tint, true, [[0, 1], [u, 1], [u, 1 - v], [0, 1 - v]]);
    });
  }));
}

/** Around the penthouse the roof is planted, so there is something green to see right outside the glass. It stays below the windows. */
function roofGarden(g: MeshBuilder, y: number, wide: number, deep: number): void {
  const from = 5.25, to = wide / 2 - 0.1, mid = (from + to) / 2, greens = [GREENS.lime, GREENS.leaf, GREENS.moss], flowers = ['#F487B0', '#FFD04A', '#FFFFFF', '#B58AE0'].map((c) => rgb(c)), some = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  for (const s of [-1, 1]) {
    g.box(s * mid, y, 0, to - from, 0.05, deep - 0.3, greens[0]);
    for (let i = 0; i < 26; i++) { const n = i + (s > 0 ? 50 : 0), x = s * (from + 0.45 + some(n) * (to - from - 0.9)), z = -deep / 2 + 0.6 + ((i + some(n + 9) * 0.7) / 26) * (deep - 1.2), r = 0.24 + some(n + 21) * 0.16; g.ball(x, y + r * 0.45, z, r * 1.25, r * 0.8, r * 1.25, greens[i % 3], 12, 8); if (i % 2) for (let k = 0; k < 3; k++) g.ball(x + Math.sin(k * 2.1 + n) * r * 0.7, y + r * 1.12, z + Math.cos(k * 2.1 + n) * r * 0.7, 0.06, 0.05, 0.06, flowers[(i + k) % 4], 8, 6); }
  }
}

/** Everything on a building that isn't a painted wall: corners, edges, the roof, and what is at street level. `plain` is for buildings far away. A penthouse on top is left out, and `only` draws nothing else. */
export function buildingTrim(g: MeshBuilder, b: Building, plain = false, only = false): void {
  const trim = of('stone', shade(rgb(b.trim ?? '#F4E9D8'), 0.92)), roof = of('stone', rgb('#A7A0B0')), blocks = blocksOf(b), seed = b.at[0] * 3.1 + b.at[1];
  g.with(buildingPlace(b), (q) => {
    if (!only) blocks.forEach(({ from, to, wide, deep }, i) => {
      if (plain) { q.box(0, to, 0, wide + 0.3, 0.7, deep + 0.3, trim); return; }
      const low = i || b.street === 'wall' ? from : STREET;
      for (const s of SIDES) for (const t of SIDES) q.box((s * wide) / 2, low, (t * deep) / 2, 0.5, to - low, 0.5, trim);
      q.box(0, to - 0.35, 0, wide + 0.7, 0.35, deep + 0.7, trim); q.box(0, to, 0, wide + 0.4, 0.5, deep + 0.4, shade(trim, 0.92));
      for (let k = 0; k < 4; k++) q.with(M4.ry((k * PI) / 2), (f) => { const [w, d] = k % 2 ? [deep, wide] : [wide, deep], n = Math.round(w / 0.8); f.box(0, to - 0.62, d / 2 + 0.12, w + 0.3, 0.14, 0.24, trim); for (let m = 0; m < n; m++) f.box(-w / 2 + ((m + 0.5) * w) / n, to - 0.5, d / 2 + 0.16, 0.3, 0.2, 0.3, shade(trim, 0.97)); });
      if (b.top !== 'penthouse') q.box(0, to + 0.48, 0, wide - 0.4, 0.06, deep - 0.4, roof); else roofGarden(q, to + 0.5, wide, deep);
    });
    const { to, wide, deep } = blocks[blocks.length - 1];
    if (only || (b.top && b.top !== 'penthouse')) q.with(M4.move(0, to + 0.5, 0), (t) => TOPS[b.top!](t, wide, deep, trim));
    else if (!plain && !b.top) { const x = (rnd(seed) - 0.5) * wide * 0.4; q.box(x, to + 0.5, -deep * 0.15, Math.min(4, wide * 0.4), 2.2, Math.min(3.4, deep * 0.4), shade(trim, 0.86)); q.box(x + 1.1, to + 0.5, deep * 0.24, 1.3, 1, 1.3, LEAD); }
    if (plain || only || b.street === 'wall') return;
    (b.street === 'shop' ? shopFront : lobby)(q, b, trim);
  });
}

/** The walls around street level, with windows in the sides that people walk past. */
function streetLevel(g: MeshBuilder, { wide, deep }: Building, color: Rgb, trim: Rgb): void {
  g.box(0, 0, 0, wide, STREET, deep, color);
  g.box(0, 0, 0, wide + 0.16, 0.4, deep + 0.16, shade(color, 0.7));
  g.box(0, STREET - 0.12, 0, wide + 0.5, 0.34, deep + 0.5, trim);
  for (const s of SIDES) g.with(M4.ry((s * PI) / 2), (q) => { const n = Math.floor(deep / 4); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (deep / n); q.box(x, 0.95, wide / 2 + 0.02, 2.0, 2.3, 0.1, trim); q.box(x, 1.05, wide / 2 + 0.06, 1.8, 2.1, 0.05, SHINE); q.box(x, 1.05, wide / 2 + 0.09, 0.07, 2.1, 0.03, trim); } });
}
function doors(g: MeshBuilder, z: number, frame: Rgb, wide = 1.9, high = 2.6): void {
  g.box(0, 0, z + 0.05, wide + 0.3, high + 0.2, 0.12, frame);
  for (const s of SIDES) { g.box((s * wide) / 4, 0.12, z + 0.11, wide / 2 - 0.08, high - 0.2, 0.05, SHINE); g.box(s * 0.12, 0.9, z + 0.17, 0.05, 0.9, 0.06, GOLD); g.with(M4.of(M4.move((s * wide) / 4, 0.9, z + 0.14), M4.rz(-0.5)), (q) => q.box(0, 0, 0, 0.08, 1, 0.01, C.white)); }
}
/** Big windows with things in them, a door in the middle, a board for the name, and an awning. */
function shopFront(g: MeshBuilder, b: Building, trim: Rgb): void {
  const { wide, deep, front = '#4C7C9A' } = b, color = of('paint', rgb(front)), z = deep / 2, side = (wide - 3) / 2, n = Math.max(1, Math.round(side / 3.4)), w = side / n;
  streetLevel(g, b, color, trim);
  for (const s of SIDES) for (let i = 0; i < n; i++) {
    const x = s * (1.5 + (i + 0.5) * w), ww = w - 0.5;
    g.box(x, 0.55, z + 0.03, ww + 0.2, 2.2, 0.12, trim); g.box(x, 0.65, z + 0.08, ww, 2.0, 0.05, WARM); g.box(x, 0.45, z + 0.16, ww + 0.3, 0.14, 0.34, trim);
    for (let k = 0; k < 4; k++) { const h = 0.22 + rnd(k + x * 7) * 0.5; g.box(x - ww / 2 + ((k + 0.5) * ww) / 4, 0.65, z + 0.12, ww / 6, h, 0.08, WARES[Math.floor(rnd(k * 3 + x + wide) * WARES.length)]); }
    for (const e of SIDES) g.box(x + e * ww * 0.25, 0.65, z + 0.11, 0.05, 2.0, 0.04, trim); g.box(x, 2.1, z + 0.11, ww, 0.05, 0.04, trim); shine(g, x, 0.68, z + 0.115, ww * 0.9, 1.94, lit(WHITE, 0.1)); for (let k = 0; k < 2; k++) g.box(x + (k - 0.5) * ww * 0.5, 0.1, z + 0.09, ww * 0.42, 0.3, 0.05, shade(color, 0.86));
  }
  for (const e of SIDES) for (const x of [1.5, wide / 2 - 0.1]) { g.box(e * x, 0.4, z + 0.1, 0.24, 2.9, 0.18, shade(color, 1.12)); g.box(e * x, 3.15, z + 0.14, 0.34, 0.18, 0.28, trim); }
  doors(g, z, trim, 1.7, 2.5);
  g.box(0, 3.3, z + 0.08, wide - 0.8, 0.85, 0.16, shade(color, 0.72));
  g.with(M4.move(0, 0, z), (q) => awning(q, 0, 3.24, wide - 0.6, 1.2, (i) => (i % 2 ? WHITE : color), Math.round(wide)));
}
const WARES = ['#E8536A', '#FFC83D', '#6CB9EC', '#8CCB5E', '#F487B0', '#9A66D0', '#FF9A2B'].map(rgb);
/** Tall glass between gold columns. */
function lobby(g: MeshBuilder, b: Building, trim: Rgb): void {
  const { wide, deep } = b, z = deep / 2, n = Math.max(2, Math.round((wide - 4) / 3)), w = (wide - 4) / n;
  streetLevel(g, b, shade(trim, 0.86), trim);
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w, away = x + Math.sign(x || 1) * 2; if (n % 2 && !Math.round(x)) continue; g.box(away, 0.4, z + 0.03, w - 0.35, 3.5, 0.1, GOLD); g.box(away, 0.5, z + 0.07, w - 0.55, 3.3, 0.06, SHINE); g.box(away, 0.5, z + 0.1, 0.07, 3.3, 0.04, GOLD); }
  for (const s of SIDES) g.box(s * 1.75, 0, z + 0.12, 0.42, STREET - 0.2, 0.36, GOLD);
  doors(g, z, GOLD, 2.4, 3.0);
}

// ---------- on the roof ----------
const TOPS: Record<NonNullable<Building['top']>, (g: MeshBuilder, wide: number, deep: number, trim: Rgb) => void> = {
  /** A wooden water tank on legs, as on so many roofs in New York. */
  tank: (g, wide, deep, trim) => {
    g.with(M4.move(wide * 0.18, 0, -deep * 0.12), (q) => {
      for (const x of SIDES) for (const z of SIDES) q.box(x * 1.0, 0, z * 1.0, 0.16, 2.2, 0.16, DARK);
      q.box(0, 2.1, 0, 2.6, 0.16, 2.6, DARK); q.cyl(0, 2.25, 0, 1.45, 2.7, C.wood, 1.35, 16); for (const y of [2.6, 3.5, 4.4]) q.cyl(0, y, 0, 1.47, 0.09, DARK, 1.46, 16); q.cyl(0, 4.95, 0, 1.6, 1.1, LEAD, 0.05, 16);
    });
    g.box(-wide * 0.22, 0, deep * 0.05, Math.min(3, wide * 0.3), 2, Math.min(2.6, deep * 0.3), shade(trim, 0.88));
  },
  garden: (g, wide, deep) => {
    g.box(0, 0, 0, wide - 1.6, 0.3, deep - 1.6, of('turf', rgb('#8CC56C')));
    for (let i = 0; i < 7; i++) { const x = (rnd(i + wide) - 0.5) * (wide - 4), z = (rnd(i + deep + 20) - 0.5) * (deep - 4), r = 0.8 + rnd(i + 5) * 0.6; g.cyl(x, 0.2, z, 0.12, 1, C.dark, 0.1, 7); g.ball(x, 1.2 + r * 0.6, z, r, r * 0.9, r, i % 2 ? C.leaf : C.lime, 10, 7); }
  },
  /** The top of the tallest tower: smaller and smaller, and then a needle. */
  spire: (g, wide, deep, trim) => {
    const gold = lit(GOLD, 0.12), w = Math.min(wide, deep);
    [[0.86, 3.2], [0.64, 3.2], [0.44, 3.4]].reduce((y, [k, h], i) => { g.box(0, y, 0, w * k, h, w * k, shade(trim, 1 - i * 0.03)); for (let a = 0; a < 4; a++) g.with(M4.of(M4.ry((a * PI) / 2), M4.move(0, y, (w * k) / 2)), (q) => { for (let n = -2; n <= 2; n++) q.box(n * w * k * 0.17, 0.3, 0.02, w * k * 0.09, h - 0.5 - Math.abs(n) * 0.4, 0.12, n % 2 ? GOLD : SHINE); }); g.box(0, y + h, 0, w * k + 0.4, 0.3, w * k + 0.4, GOLD); return y + h + 0.3; }, 0);
    g.cyl(0, 10.6, 0, w * 0.17, 3.4, trim, w * 0.12, 16); g.cyl(0, 14, 0, w * 0.13, 0.4, GOLD, w * 0.13, 16); g.cyl(0, 14.4, 0, w * 0.1, 4, gold, 0.34, 12); g.cyl(0, 18.4, 0, 0.24, 8, C.silver, 0.08, 8); g.ball(0, 26.6, 0, 0.5, 0.5, 0.5, lit(GOLD, 0.5), 14, 10);
  },
  dome: (g, wide, deep) => {
    const r = Math.min(wide, deep) * 0.34, green = of('metal', rgb('#7FC2A8'));
    g.cyl(0, 0, 0, r * 1.08, 1.8, WHITE, r * 1.08, 24); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; g.box(Math.cos(a) * r * 1.08, 0.2, Math.sin(a) * r * 1.08, 0.3, 1.5, 0.3, GOLD); }
    g.lathe([[r * 1.14, 1.8], [r * 1.1, 2.1], [r, 2.1 + r * 0.35], [r * 0.72, 2.1 + r * 0.72], [r * 0.3, 2.1 + r * 0.94], [0.02, 2.1 + r]], green, 24); g.cyl(0, 2 + r, 0, 0.4, 1.4, GOLD, 0.3, 10); g.cyl(0, 3.4 + r, 0, 0.34, 1.6, GOLD, 0.02, 10);
  },
  mast: (g, wide, _deep, trim) => { g.box(0, 0, 0, wide * 0.4, 2.6, wide * 0.3, shade(trim, 0.88)); g.cyl(0, 2.6, 0, 0.28, 10, C.silver, 0.08, 8); for (const y of [5, 8]) g.cyl(0, y, 0, 0.5, 0.2, C.red, 0.5, 10); g.ball(0, 12.7, 0, 0.26, 0.26, 0.26, lit(C.red, 0.5), 10, 7); },
  /** How her penthouse looks from the street. From inside it is drawn from its own plan. */
  penthouse: (g) => {
    g.with(M4.ry(PI / 2), (q) => {
      for (const [x, z, w, d] of [[2.4, 0, 14.4, 10.2], [-7.6, 2.5, 5.8, 5.2]]) { q.box(x, 0, z, w, 0.2, d, WHITE); q.box(x, 0.2, z, w - 0.2, 3.1, d - 0.2, SHINE); q.box(x, 3.3, z, w + 0.6, 0.4, d + 0.6, WHITE); for (let i = 0; i <= Math.round(w / 1.6); i++) for (const s of SIDES) q.box(x - w / 2 + (i * w) / Math.round(w / 1.6), 0.2, z + (s * d) / 2, 0.12, 3.1, 0.12, DARK); }
      for (let i = 0; i < 8; i++) q.box(-10.2 + i * 0.75, 3.4, -2.6, 0.1, 0.16, 5, WHITE); for (const z of [-5, -0.2]) q.box(-10.3, 0, z, 0.14, 3.4, 0.14, WHITE);
      q.box(-7.6, 1, -5, 5.7, 0.07, 0.1, GOLD); q.box(-10.4, 1, -2.6, 0.1, 0.07, 4.8, GOLD);
      for (const x of [-9.6, -5.8]) q.ball(x, 0.7, -4.3, 0.6, 0.7, 0.6, C.leaf, 12, 8);
    });
  },
};

// ---------- windows at night ----------
type X = CanvasRenderingContext2D;
/** Where the windows are in a square of 128 pixels: left, top, width, height, and a number that makes each one different. The walls themselves are in richWalls.ts. */
const WINDOWS: Record<FacadeId, [number, number, number, number, number][]> = {
  brick: [[36, 34, 56, 66, 0]],
  stone: [[23, 22, 30, 78, 0], [75, 22, 30, 78, 9]],
  glass: [[5, 6, 57, 92, 0], [65, 6, 60, 92, 7]],
  deco: [[24, 4, 38, 84, 0], [66, 4, 38, 84, 5]],
  grid: [[20, 24, 96, 86, 0]],
};
/** In the evening most windows are lit, each in its own warm color. */
function glow(x: X, a: number, b: number, w: number, h: number, n: number): void {
  if (rnd(n + 31) > 0.62) return;
  const [top, low] = [['#FFE9B0', '#FFC46A'], ['#FFD894', '#FFAE5C'], ['#FFF2CF', '#FFD98E'], ['#D9E6FF', '#A9C4F4']][Math.floor(rnd(n + 12) * 4)], light = x.createLinearGradient(0, b, 0, b + h);
  light.addColorStop(0, top); light.addColorStop(1, low);
  x.globalAlpha = 0.45 + rnd(n + 44) * 0.55; x.fillStyle = light; x.fillRect(a, b, w, h);
  x.globalAlpha = 1; x.fillStyle = 'rgba(40,20,40,.55)'; x.fillRect(a + w / 2 - 2, b, 4, h); x.fillRect(a, b + h * 0.45, w, 4);
}
/** The lit windows of a wall, on black. */
export function paintNight(id: FacadeId): HTMLCanvasElement {
  const canvas = document.createElement('canvas'), x = canvas.getContext('2d')!;
  canvas.width = canvas.height = 128 * ACROSS; x.fillStyle = '#000'; x.fillRect(0, 0, canvas.width, canvas.height);
  for (let r = 0; r < ACROSS; r++) for (let i = 0; i < ACROSS; i++) { x.save(); x.translate(i * 128, r * 128); for (const [a, b, w, h, more] of WINDOWS[id]) glow(x, a, b, w, h, r * 17 + i * 31 + 1 + more); x.restore(); }
  return canvas;
}

/** The rest of the city, all around and far away. The same every time. `keep` leaves out the part that is really there. */
export function skyline(area: { x: [number, number]; z: [number, number] }, open: (x: number, z: number) => boolean): Building[] {
  const out: Building[] = [], size = 21, facades: FacadeId[] = ['stone', 'glass', 'grid', 'brick', 'deco'], tints = ['#FFFFFF', '#F3E6F2', '#E6EEF8', '#FFF0DC', '#EFE9E2'];
  for (let x = area.x[0]; x <= area.x[1]; x += size) for (let z = area.z[0]; z <= area.z[1]; z += size) {
    const s = x * 1.37 + z * 2.71;
    if (!open(x, z)) continue;
    const tall = 16 + rnd(s) ** 1.7 * 62, wide = 13 + rnd(s + 1) * 6, deep = 13 + rnd(s + 2) * 6;
    out.push({ at: [x + (rnd(s + 3) - 0.5) * 2, z + (rnd(s + 4) - 0.5) * 2], turn: 0, wide, deep, high: Math.round(tall / FLOOR) * FLOOR, facade: facades[Math.floor(rnd(s + 5) * 5)], tint: tints[Math.floor(rnd(s + 6) * 5)], street: 'wall', steps: tall > 45 && rnd(s + 7) > 0.4 ? [{ from: Math.round(tall * 0.62 / FLOOR) * FLOOR, inside: 2.2 }] : [], ...(rnd(s + 8) > 0.8 ? { top: 'tank' as const } : rnd(s + 9) > 0.86 ? { top: 'mast' as const } : {}) });
  }
  return out;
}
