import { CONFIG } from '../config';
import type { LampSpec, Solid } from '../data/types';
import { M4, type Vec3 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { LOOK, of } from '../engine/surfaces';
import { BEAM, blocks, fountainStone, IRON, lantern, mailbox, parkBench, porchRoof, pot, shine, streetLamp, tiledGable } from './townParts';
import { blossom } from './wildflowers';
import { C as COLORS, GREENS, lit, mixc, PI, rgb, shade } from './palette';
import { awning } from './shops';
import { fishAtRest, STORE_THINGS } from './storeThings';
import { GATE_SOLIDS, STAND_SOLIDS, ticketStand, zooGate } from './zooThings';

// Everything that stands around town, built from code. Fronts face +z, feet at y = 0.
export interface TownModel { build: (g: MeshBuilder) => void; solid?: Solid[]; /** Steps and porches: nothing grows there, but you can walk on it. */ bare?: Solid[]; lamp?: LampSpec; /** Where the leaves end, going out from the middle of them: which way, and how steeply up, in radians. */ edge?: (way: number, up: number) => Vec3 }

const TAU = PI * 2, SIDES = [-1, 1], ORIGIN: [number, number] = [0, 0];
const C = {
  ...COLORS, ...GREENS, wood: of('wood', COLORS.wood), dark: of('wood', COLORS.dark), plank: of('wood', COLORS.plank), gold: of('metal', COLORS.gold),
  red: of('gloss', COLORS.red), deep: of('gloss', COLORS.deep), teal: of('paint', COLORS.teal), orange: of('stone', COLORS.orange),
};
const STONE = of('stone', rgb('#C2AC9B')), PANE = lit(of('glass', rgb('#FFE9A8')), 0.42), WHITE = of('paint', rgb('#FFF6EA')), DARK_PANE = of('glass', rgb('#71828C')), WATER = of('glass', rgb('#5DB9CC')), FOAM = rgb('#D8F3F2');
const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };
const CURTAIN = of('cloth', rgb('#EFCDB8'));
const PETALS = ['#F58FB0', '#FFC83D', '#FFFFFF', '#E8536A', '#A98BE0'].map((c) => of('petal', rgb(c)));

const ROOF = of('clay', COLORS.roofT);

// ---------- small parts ----------
/** A pot for a plant, `r` wide at the top. */
const potted = (g: MeshBuilder, x: number, y: number, z: number, r: number, h: number): void => { if (LOOK.rich) pot(g, x, y, z, r, h); else g.cyl(x, y, z, r * 0.79, h, C.orange, r, 14); };
function flower(g: MeshBuilder, x: number, y: number, z: number, i: number, size = 1): void {
  if (LOOK.rich) { blossom(g, x, y, z, i, PETALS[Math.floor(rnd(i) * PETALS.length)], 0.115 * size); return; }
  g.ball(x, y, z, 0.085 * size, 0.06 * size, 0.085 * size, PETALS[Math.floor(rnd(i) * PETALS.length)], 7, 5);
  g.ball(x, y + 0.045 * size, z, 0.035 * size, 0.03 * size, 0.035 * size, C.gold, 6, 4);
}

/** Leaves with flowers on top, filling a box. */
function planting(g: MeshBuilder, x: number, y: number, z: number, w: number, d: number, seed: number): void {
  const n = Math.max(2, Math.round(w / (LOOK.rich ? 0.18 : 0.24)));
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + ((i + 0.5) * w) / n, b = z + (rnd(seed + i) - 0.5) * d * 0.4;
    g.ball(a, y + 0.06, b, 0.15, 0.13, Math.max(0.1, d * 0.45), i % 2 ? C.leaf : C.lime, 8, 6);
    flower(g, a, y + 0.19 + rnd(i + seed) * 0.05, b + 0.04, seed + i);
  }
}

interface WindowSpec { x: number; y: number; z: number; w: number; h: number; trim: Rgb; turn?: number; flowers?: number; curtains?: boolean }
function pane(g: MeshBuilder, { x, y, z, w, h, trim, turn = 0, flowers, curtains = false }: WindowSpec): void {
  g.with(M4.of(M4.move(x, y, z), M4.ry(turn)), (q) => {
    q.box(0, -0.09, 0, w + 0.2, h + 0.18, 0.1, trim);
    q.box(0, 0, 0.045, w, h, 0.03, DARK_PANE);
    if (curtains) for (const s of SIDES) q.grid((u, v) => [s * w * (0.49 - u * (0.13 + 0.15 * (0.25 + (v - 0.35) ** 2 * 1.5))), h * (0.02 + v * 0.96), 0.066 + Math.sin(u * 15) * 0.006], 10, 5, CURTAIN);
    q.box(0, 0, 0.07, 0.055, h, 0.03, trim); q.box(0, h * 0.55, 0.07, w, 0.055, 0.03, trim);
    q.box(0, -0.16, 0.09, w + 0.36, 0.09, 0.2, trim);
    if (flowers !== undefined) { q.box(0, -0.4, 0.17, w + 0.1, 0.24, 0.26, C.plank); planting(q, 0, LOOK.rich ? -0.1 : -0.18, LOOK.rich ? 0.22 : 0.18, w, 0.26, flowers); }
  });
}

function doorway(g: MeshBuilder, x: number, z: number, color: Rgb, trim: Rgb): void {
  g.box(x, 0, z + 0.45, 1.7, 0.13, 0.9, STONE);
  g.box(x, 0.1, z, 1.3, 2.2, 0.12, trim);
  g.box(x, 0.13, z + 0.05, 1.02, 2.05, 0.08, color);
  for (const [y, h] of [[0.32, 0.62], [1.86, 0.02]]) g.box(x, y, z + 0.1, 0.72, h, 0.03, shade(color, 0.84));
  g.with(M4.of(M4.move(x, 1.5, z + 0.09), M4.rx(PI / 2)), (q) => q.cyl(0, 0, 0, 0.24, 0.04, DARK_PANE, 0.24, 18));
  g.ball(x + 0.37, 1.05, z + 0.14, 0.05, 0.05, 0.05, C.gold, 10, 7);
}

/** A pointed roof with rows of shingles. The ridge runs left to right. */
function gable(g: MeshBuilder, w: number, d: number, y: number, rise: number, color: Rgb, wall: Rgb): void {
  if (LOOK.rich) { const W = w / 2, D = d / 2; for (const s of SIDES) g.add([[s * W, y, -D], [s * W, y, D], [s * W, y + rise, 0]], [[0, 1, 2]], wall, true); tiledGable(g, w, d, y, rise, color); return; }
  const a = Math.atan2(rise, d / 2), long = Math.hypot(rise, d / 2) + 0.42, rows = Math.round(long / 0.4), step = long / rows, W = w / 2, D = d / 2;
  g.add([[-W, y, -D], [-W, y, D], [-W, y + rise, 0], [W, y, -D], [W, y, D], [W, y + rise, 0]], [[0, 1, 2], [3, 5, 4], [0, 3, 4], [0, 4, 1], [1, 4, 5], [1, 5, 2], [0, 2, 5], [0, 5, 3]], wall, true);
  for (const s of SIDES) g.with(M4.of(M4.move(0, y + rise + 0.06, 0), M4.ry(s < 0 ? PI : 0), M4.rx(a)), (q) => {
    q.box(0, -0.04, long / 2, w + 0.7, 0.13, long, shade(color, 0.72));
    for (let i = 0; i < rows; i++) q.box(0, 0.08 + (i % 2) * 0.012, (i + 0.5) * step, w + 0.76, 0.05, step * 0.93, shade(color, 0.94 + (i % 3) * 0.05));
  });
  g.box(0, y + rise + 0.1, 0, w + 0.84, 0.14, 0.26, shade(color, 0.8));
}

// ---------- houses ----------
interface Cottage { w: number; d: number; h: number; rise: number; wall: Rgb; roof: Rgb; door: Rgb; doorAt: number; windows: number[]; upstairs?: number[]; front?: boolean; seed: number }
const cottage = ({ w, d, h, rise, wall, roof, door, doorAt, windows, upstairs = [], front = false, seed }: Cottage): TownModel => ({
  solid: [{ at: ORIGIN, half: [w / 2 + 0.1, d / 2 + 0.1], high: h + rise }],
  bare: [{ at: [doorAt, d / 2 + 0.45], half: [0.9, 0.55], high: 0 }],
  build: (g) => {
    const z = d / 2;
    wall = of('siding', wall); roof = of('tile', roof); door = of('paint', door);
    g.box(0, 0, 0, w + 0.22, 0.4, d + 0.22, STONE);
    g.box(0, 0.38, 0, w, h - 0.38, d, wall);
    for (const x of SIDES) for (const k of SIDES) g.box((x * w) / 2, 0.4, (k * d) / 2, 0.2, h - 0.4, 0.2, WHITE);
    if (front) g.with(M4.ry(PI / 2), (q) => gable(q, d, w, h, rise, roof, wall)); else gable(g, w, d, h, rise, roof, wall);
    if (front) g.with(M4.of(M4.move(0, h + rise * 0.36, z + 0.02), M4.rx(PI / 2)), (q) => { q.cyl(0, 0, 0, 0.5, 0.08, WHITE, 0.5, 22); q.cyl(0, 0.05, 0, 0.38, 0.06, DARK_PANE, 0.38, 22); });
    doorway(g, doorAt, z, door, WHITE);
    if (LOOK.rich) porchRoof(g, doorAt, 2.72, z, 1.9, roof); else g.with(M4.of(M4.move(doorAt, 2.62, z), M4.rx(0.42)), (q) => q.box(0, 0, 0.42, 1.9, 0.1, 0.95, roof));
    // A small window under the point of the roof, on both ends.
    if (LOOK.rich && !front) for (const s of SIDES) pane(g, { x: (s * w) / 2, y: h + 0.3, z: 0, w: 0.6, h: 0.72, trim: WHITE, turn: (s * PI) / 2 });
    windows.forEach((x, i) => pane(g, { x, y: 1.12, z, w: 1.15, h: 1.15, trim: WHITE, flowers: seed + i * 9, curtains: true }));
    upstairs.forEach((x) => pane(g, { x, y: 3.6, z, w: 0.95, h: 1.1, trim: WHITE, curtains: true }));
    for (const s of SIDES) { pane(g, { x: (s * w) / 2, y: 1.2, z: 0, w: 1.2, h: 1.1, trim: WHITE, turn: (s * PI) / 2, curtains: true, flowers: LOOK.rich ? seed + 40 + s * 3 : undefined }); if (upstairs.length) pane(g, { x: (s * w) / 2, y: 3.6, z: 0, w: 1, h: 1.1, trim: WHITE, turn: (s * PI) / 2, curtains: true }); }
    g.box(-w * 0.28, h, -d * 0.2, 0.7, rise + 0.75, 0.7, of('stone', rgb('#B9806A'))); g.box(-w * 0.28, h + rise + 0.7, -d * 0.2, 0.86, 0.16, 0.86, STONE);
    for (let i = 0; i < 4; i++) { const x = -w / 2 + 0.5 + (i * (w - 1)) / 3; if (Math.abs(x - doorAt) > 1.2) g.ball(x, 0.26, z + 0.42, 0.42, 0.36, 0.34, i % 2 ? C.leaf : C.moss, 12, 8); }
  },
});

/** Your house: white blocks, wood, big warm windows and flat roofs. */
const myHouse: TownModel = {
  solid: [
    { at: [0, 0], half: [6.1, 3.7], high: 6.6 },
    { at: [-3.4, 4.15], half: [2.35, 0.35], high: 0.6 }, { at: [4.15, 3.9], half: [1.5, 0.4], high: 0.9 }, // the planter and the bushes
    { at: [2.2, 4.78], r: 0.12, high: 3 }, { at: [4.6, 7.4], r: 0.22, high: 1.3 }, // the porch post and the mailbox
  ],
  bare: [{ at: [1, 4.7], half: [1.4, 0.95], high: 0 }],
  build: (g) => {
    const wood = of('wood', LOOK.rich ? rgb('#AE6A42') : rgb('#C08552')), boards = of('siding', rgb('#F7ECD9')), z = 3.6, roof = (x: number, y: number, k: number, w: number, d: number) => { g.box(x, y, k, w + 0.7, 0.24, d + 0.7, BEAM); g.box(x, y + 0.2, k, w + 0.4, 0.1, d + 0.4, shade(BEAM, 1.2)); };
    g.box(0, 0, 0, 12.2, 0.22, 7.4, STONE);
    // Downstairs: a white block, and a wood one that holds the front door.
    g.box(-1.6, 0.2, 0, 8.8, 3.0, 7.2, boards);
    g.box(4.3, 0.2, -0.3, 3.2, 3.0, 6.6, wood);
    for (let i = 0; i < 11; i++) g.box(2.82 + i * 0.3, 0.2, 3.02, 0.13, 3.0, 0.07, shade(wood, i % 2 ? 0.86 : 1.1));
    roof(0, 3.2, 0, 12, 7.2);
    // Upstairs hangs out over the front.
    g.box(-2.3, 3.45, 0.35, 6.6, 2.75, 7.3, boards);
    g.box(1.32, 3.45, 0.35, 0.7, 2.75, 7.34, wood);
    roof(-1.95, 6.2, 0.35, 7.3, 7.3);
    // Windows as tall as the rooms.
    const glass = (x: number, y: number, k: number, w: number, h: number, bars: number) => { g.box(x, y - 0.08, k, w + 0.18, h + 0.16, 0.1, BEAM); g.box(x, y, k + 0.045, w, h, 0.03, DARK_PANE); if (LOOK.rich) for (let i = 0; i < bars; i += 2) shine(g, x - w / 2 + ((i + 0.5) * w) / bars, y, k + 0.0615, w / bars, h, mixc(DARK_PANE, C.white, 0.2)); for (let i = 1; i < bars; i++) g.box(x - w / 2 + (i * w) / bars, y, k + 0.07, 0.07, h, 0.03, BEAM); };
    glass(-3.4, 0.55, z, 4.3, 2.35, 3); glass(-3.6, 3.95, 4.0, 3.0, 1.9, 2); glass(-0.4, 3.95, 4.0, 1.5, 1.9, 1);
    for (const s of SIDES) g.with(M4.of(M4.move(s < 0 ? -6.0 : 5.9, 0, 0), M4.ry((s * PI) / 2)), (q) => { q.box(0, 0.82, 0, 2.6, 1.96, 0.1, BEAM); q.box(0, 0.9, 0.045, 2.42, 1.8, 0.03, DARK_PANE); q.box(0, 0.9, 0.07, 0.07, 1.8, 0.03, BEAM); });
    // The front door.
    const door = of('paint', rgb('#2FA79B'));
    g.box(1, 0.2, z, 1.72, 2.62, 0.12, BEAM); g.box(0.86, 0.24, z + 0.05, 1.12, 2.46, 0.09, door); g.box(1.64, 0.24, z + 0.05, 0.3, 2.46, 0.04, DARK_PANE);
    for (let i = 0; i < 3; i++) g.box(0.78, 0.62 + i * 0.66, z + 0.1, 0.72, 0.42, 0.03, shade(door, 0.86));
    g.box(1.28, 0.95, z + 0.16, 0.05, 0.95, 0.05, C.gold);
    g.box(1, 0, z + 0.7, 2.6, 0.2, 1.4, STONE); g.box(1, 0, z + 1.5, 2.2, 0.1, 0.8, shade(STONE, 1.06));
    g.box(1, 2.92, z + 0.6, 2.7, 0.16, 1.5, BEAM); g.box(2.2, 0.2, z + 1.18, 0.12, 2.75, 0.12, BEAM);
    for (const x of [-0.12, 2.12]) { if (LOOK.rich) { lantern(g, x, 2.02, z + 0.22, 0.6); g.box(x, 2.1, z + 0.08, 0.06, 0.06, 0.16, IRON); continue; } g.ball(x, 2.2, z + 0.14, 0.13, 0.16, 0.13, lit(rgb('#FFE7A0'), 0.6), 12, 8); g.box(x, 2.34, z + 0.1, 0.2, 0.05, 0.2, BEAM); }
    // The roof terrace.
    for (let i = 0; i < 6; i++) g.box(2.1 + i * 0.78, 3.5, 3.5, 0.07, 0.92, 0.07, BEAM);
    for (let i = 0; i < 7; i++) g.box(6, 3.5, -3.3 + i * 1.13, 0.07, 0.92, 0.07, BEAM);
    g.box(4.05, 4.4, 3.5, 4.0, 0.08, 0.12, wood); g.box(6, 4.4, 0.1, 0.12, 0.08, 6.9, wood);
    for (const [x, k] of [[3, 2.7], [5.2, 2.7], [5.3, -1.6]]) { potted(g, x, 3.5, k, 0.34, 0.42); g.ball(x, 4.2, k, 0.42, 0.46, 0.42, C.leaf, 14, 10); }
    // Planters and round bushes along the front.
    g.box(-3.4, 0, z + 0.55, 4.6, 0.46, 0.66, BEAM); planting(g, -3.4, 0.42, z + 0.55, 4.4, 0.6, 5);
    for (const [x, r] of [[3.1, 0.42], [4.1, 0.55], [5.2, 0.44]]) g.ball(x, r * 0.8, z + 0.2, r, r, r, r > 0.5 ? C.moss : C.leaf, 16, 11);
    // The mailbox.
    if (LOOK.rich) { mailbox(g, 4.6, 7.4); return; }
    g.box(4.6, 0, 7.4, 0.1, 1.0, 0.1, C.dark); g.box(4.6, 0.98, 7.4, 0.34, 0.3, 0.5, C.red); g.box(4.8, 1.2, 7.5, 0.03, 0.24, 0.06, C.gold);
  },
};

const shop: TownModel = {
  solid: [{ at: [0, 0], half: [4, 3.1], high: 5.4 }],
  build: (g) => {
    const wall = of('siding', rgb('#EFA9BC')), z = 3, trim = WHITE;
    g.box(0, 0, 0, 8.2, 0.36, 6.2, STONE); g.box(0, 0.3, 0, 8, 4.0, 6, wall);
    g.box(0, 4.3, 0, 8.4, 0.3, 6.4, trim); g.box(0, 4.6, 0, 8.2, 0.5, 6.2, shade(wall, 0.82)); g.box(0, 5.1, 0, 8.5, 0.16, 6.5, trim);
    for (const x of [-2.55, 2.55]) { g.box(x, 0.62, z, 2.5, 1.86, 0.12, trim); g.box(x, 0.74, z + 0.05, 2.26, 1.62, 0.04, PANE); g.box(x, 0.46, z + 0.16, 2.7, 0.18, 0.4, trim); for (let i = 0; i < 4; i++) g.ball(x - 0.8 + i * 0.54, 0.86, z + 0.1, 0.17, 0.2, 0.06, PETALS[(i + (x > 0 ? 2 : 0)) % 5], 10, 8); }
    doorway(g, 0, z, rgb('#7B5BA6'), trim);
    g.with(M4.move(0, 0, z), (q) => awning(q, 0, 3.12, 7.7, 1.15, (i) => of('cloth', i % 2 ? WHITE : rgb('#D9558C')), 14));
    if (LOOK.rich) { blocks(g, 4.13, z + 0.05, 7.9, trim); for (const x of SIDES) for (const k of SIDES) g.box(x * 4, 0.34, k * 3, 0.22, 3.98, 0.22, trim); }
    g.box(0, 3.2, z + 0.02, 3.9, 0.98, 0.1, shade(wall, 0.7));
    for (const x of [-3.5, 3.5]) { potted(g, x, 0, z + 0.75, 0.38, 0.5); g.ball(x, 0.95, z + 0.75, 0.46, 0.5, 0.46, C.leaf, 14, 10); }
  },
};

/** Two floors with windows as tall as the rooms. The windows are deep, and real furniture from the store stands in them. */
const furnitureStore: TownModel = {
  solid: [{ at: [0, 0], half: [5.1, 3.3], high: 7.6 }, ...SIDES.map((s): Solid => ({ at: [s * 4.4, 3.8], r: 0.42, high: 1.4 }))],
  build: (g) => {
    if (LOOK.rich) g.near = Math.max(g.near, CONFIG.detail.crowded.store);
    const wall = of('siding', rgb('#3F9A9C')), wood = of('wood', LOOK.rich ? rgb('#AE6A42') : rgb('#C08552')), z = 3.2, deep = 1.25, back = z - deep, trim = WHITE;
    g.box(0, 0, 0, 10.3, 0.36, 6.6, STONE); g.box(0, 0.3, (back - z) / 2, 10, 6.6, back + z, wall);
    // The front: a frame around the windows, and the door in the middle.
    for (const s of SIDES) g.box(s * 4.82, 0.3, z - deep / 2, 0.36, 6.6, deep, wall);
    for (const [y, h] of [[0.3, 0.3], [3.0, 1.0], [6.35, 0.55]]) g.box(0, y, z - deep / 2, 9.7, h, deep, wall);
    g.box(0, 0.5, z - deep / 2, 2.0, 2.6, deep, wood); for (let i = 0; i < 9; i++) g.box(-0.92 + i * 0.23, 0.5, z + 0.01, 0.1, 2.5, 0.04, shade(wood, i % 2 ? 0.86 : 1.1));
    g.box(0, 3.9, z - deep / 2, 0.36, 2.5, deep, wall);
    const show = (x: number, y: number, w: number, h: number, bars: number, inside: (q: MeshBuilder) => void) => {
      g.box(x, y, back + 0.03, w, h, 0.05, PANE); g.box(x, y, z - deep / 2, w, 0.06, deep - 0.05, shade(C.wood, 1.25)); // the wall behind it, and its floor
      for (const s of SIDES) g.box(x + (s * (w + 0.02)) / 2, y - 0.06, z, 0.12, h + 0.12, 0.14, trim); for (const k of [y - 0.08, y + h - 0.02]) g.box(x, k, z, w + 0.14, 0.12, 0.16, trim);
      for (let i = 1; i < bars; i++) g.box(x - w / 2 + (i * w) / bars, y, z, 0.06, h, 0.08, trim);
      g.with(M4.move(x, y + 0.06, back + 0.62), inside);
    };
    const put = (q: MeshBuilder, x: number, turn: number, size: number, draw: (g: MeshBuilder) => void, high = 0) => q.with(M4.of(M4.move(x, high, 0), M4.ry(turn), M4.scale(size)), draw);
    const { curvySofa, globeLamp, loungeChair, archShelf, acornChair, branchDesk, fireflyLamp, giantAquarium } = STORE_THINGS;
    show(-2.8, 0.6, 3.55, 2.4, 3, (q) => { put(q, -0.25, 0, 1.02, curvySofa); put(q, 1.4, 0, 1.1, globeLamp); });
    show(2.8, 0.6, 3.55, 2.4, 3, (q) => { put(q, -0.75, 0.3, 1.1, loungeChair); put(q, 0.85, 0, 1.1, archShelf); });
    show(-2.42, 4.0, 4.4, 2.35, 3, (q) => { put(q, -0.35, 0, 1.1, branchDesk); put(q, 1.3, -0.35, 1.1, acornChair); put(q, -0.1, 0, 1, fireflyLamp, 0.86); });
    show(2.42, 4.0, 4.4, 2.35, 3, (q) => put(q, 0, 0, 1, (r) => { giantAquarium(r); fishAtRest(r); }));
    // The door, the board for the name, and a flat roof with plants on it.
    doorway(g, 0, z + 0.02, rgb('#E9A23B'), trim); g.box(0, 3.08, z + 0.04, 4.1, 0.84, 0.12, shade(wall, 0.62));
    if (LOOK.rich) blocks(g, 6.73, z + 0.06, 9.9, trim);
    g.box(0, 6.9, 0, 10.4, 0.26, 6.8, trim); g.box(0, 7.16, 0, 10, 0.3, 6.4, shade(wall, 0.8)); g.box(0, 7.44, 0, 10.2, 0.12, 6.6, trim);
    for (const [x, r] of [[-3.6, 0.5], [-2.7, 0.38], [3.3, 0.46], [4.1, 0.36]]) g.ball(x, 7.6 + r * 0.6, 2.2, r, r * 0.9, r, r > 0.4 ? C.leaf : C.lime, 14, 10);
    for (const s of SIDES) { potted(g, s * 4.4, 0, z + 0.6, 0.4, 0.55); g.ball(s * 4.4, 1.02, z + 0.6, 0.48, 0.52, 0.48, C.leaf, 14, 10); }
    for (const x of SIDES) pane(g, { x: x * 5, y: 4.2, z: -0.8, w: 1.4, h: 1.7, trim, turn: (x * PI) / 2 });
  },
};
/** The office building: a tall glass tower in three steps, with gold edges and a big sign over the doors. */
const officeTower: TownModel = {
  solid: [{ at: [0, 0], half: [4.7, 3.3], high: 14.5 }, ...SIDES.map((s): Solid => ({ at: [s * 3.5, 3.95], r: 0.42, high: 1.5 }))],
  build: (g) => {
    const glass = (LOOK.rich ? ['#7F9FAE', '#93B2BC', '#6F8C9E', '#A6C0C6'] : ['#7FC4E8', '#93D2EE', '#6DB4DD', '#A9DDF2']).map((c) => of('glass', rgb(c))), frame = of('paint', rgb('#F4F7FB')), gold = C.gold, z = 3.2;
    g.box(0, 0, 0, 9.5, 0.3, 6.7, STONE);
    // One step of the tower: a solid block, with panes on all four sides and thin bars between them.
    const block = (y: number, w: number, h: number, d: number, back: number, across: number, floors: number, seed: number) => g.with(M4.move(0, y, back), (q) => {
      q.box(0, 0, 0, w, h, d, shade(glass[2], 0.8));
      const side = (turn: number, wide: number, deep: number, n: number) => q.with(M4.of(M4.ry(turn), M4.move(0, 0, deep / 2)), (f) => {
        const pw = wide / n, ph = h / floors;
        for (let i = 0; i < n; i++) for (let k = 0; k < floors; k++) { const r = rnd(seed + turn * 3 + i * 7.3 + k * 13.9); f.box(-wide / 2 + (i + 0.5) * pw, k * ph + 0.05, 0.015, pw - 0.09, ph - 0.1, 0.05, r > 0.86 ? glass[3] : glass[Math.floor(r * 4.6) % 4]); if (LOOK.rich && (i * 2 + k + Math.floor(seed)) % 3 === 0) shine(f, -wide / 2 + (i + 0.5) * pw, k * ph + 0.05, 0.044, pw - 0.09, ph - 0.1, mixc(glass[0], C.white, 0.34)); }
        for (let i = 1; i < n; i++) f.box(-wide / 2 + i * pw, 0, 0.03, 0.07, h, 0.08, frame);
        for (let k = 1; k < floors; k++) f.box(0, k * ph - 0.05, 0.035, wide, 0.1, 0.09, frame);
      });
      side(0, w, d, across); side(PI, w, d, across); for (const s of SIDES) side((s * PI) / 2, d, w, Math.max(2, across - 2));
      for (const s of SIDES) for (const t of SIDES) q.box((s * w) / 2, 0, (t * d) / 2, 0.16, h, 0.16, gold);
      q.box(0, h, 0, w + 0.26, 0.2, d + 0.26, gold);
    });
    block(0.3, 9, 5.4, 6.2, 0, 6, 3, 1); block(5.9, 7.2, 4.6, 5.2, -0.3, 5, 3, 40); block(10.7, 5, 2.9, 4, -0.6, 4, 2, 80);
    g.cyl(0, 13.8, -0.6, 0.5, 0.25, frame, 0.4, 16); g.cyl(0, 14, -0.6, 0.06, 1.5, gold, 0.03, 8); g.ball(0, 15.6, -0.6, 0.2, 0.2, 0.2, lit(gold, 0.4), 14, 10);
    // The entrance: two glass doors under a gold roof.
    g.box(0, 0.3, z - 0.02, 3.3, 2.6, 0.16, gold); g.box(0, 0.3, z + 0.06, 2.9, 2.35, 0.08, shade(glass[3], 0.72));
    for (const s of SIDES) { g.box(s * 0.68, 0.36, z + 0.1, 1.28, 2.22, 0.06, glass[3]); g.box(s * 0.16, 1.0, z + 0.17, 0.06, 0.9, 0.07, gold); g.with(M4.of(M4.move(s * 0.76, 1.1, z + 0.135), M4.rz(-0.5)), (q) => { q.box(0, 0, 0, 0.09, 1.0, 0.012, C.white); q.box(0.19, 0.12, 0, 0.04, 0.8, 0.012, C.white); }); }
    g.box(0, 0, z + 0.65, 3.6, 0.13, 1.2, STONE); g.box(0, 0.13, z + 0.6, 1.5, 0.03, 1.1, rgb('#DD5F93'));
    g.box(0, 2.9, z + 0.42, 5.7, 0.14, 1.1, gold); g.box(0, 3.04, z + 0.5, 5.3, 1.12, 0.16, BEAM);
    for (const s of SIDES) { g.box(s * 3.5, 0, z + 0.75, 0.74, 0.6, 0.74, frame); g.cyl(s * 3.5, 0.55, z + 0.75, 0.06, 0.4, C.dark, 0.05, 8); for (const [y, r] of [[1.05, 0.4], [1.5, 0.29], [1.84, 0.18]]) g.ball(s * 3.5, y, z + 0.75, r, r, r, C.leaf, 14, 10); }
  },
};

// ---------- trees and plants ----------
const FLAT = 0.86; // the leaves are a little wider than they are high
const tree = (leaf: Rgb, dark: Rgb, h: number, blobs: number[][]): TownModel => ({
  solid: [{ at: ORIGIN, r: 0.3, high: h, crown: { y: h + 0.5, r: 1.55 } }],
  build: (g) => {
    g.cyl(0, 0, 0, 0.24, h, C.dark, 0.15, 10); g.cyl(0, 0, 0, 0.36, 0.2, C.dark, 0.22, 10);
    blobs.forEach(([x, y, z, r], i) => g.ball(x, h + y, z, r, r * FLAT, r, i % 2 ? dark : leaf, 14, 10));
  },
  edge: (way, up) => {
    const d = [Math.sin(way) * Math.cos(up), Math.sin(up), Math.cos(way) * Math.cos(up)], from = 0.3;
    // The furthest point of any of the balls of leaves, squashed as they are.
    const far = Math.max(...blobs.map(([x, y, z, r]) => { const q = [-x, (from - y) / FLAT, -z], e = [d[0], d[1] / FLAT, d[2]], a = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, b = q[0] * e[0] + q[1] * e[1] + q[2] * e[2], c = q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - r * r, k = b * b - a * c; return k < 0 ? 0 : (-b + Math.sqrt(k)) / a; }));
    return [d[0] * far, h + from + d[1] * far, d[2] * far];
  },
});
const ROUND = [[0, 0.75, 0, 1.25], [0.75, 0.15, 0.4, 1.0], [-0.65, 0.2, -0.45, 1.05], [0.1, 0.12, -0.85, 0.9], [-0.45, 0.05, 0.7, 0.88]];

const TREES = {
  oak: tree(C.leaf, C.moss, 2.7, ROUND),
  blossom: tree(of('leaf', rgb('#F7A9BF')), of('leaf', rgb('#EE8FAE')), 2.5, ROUND),
  pine: { solid: [{ at: ORIGIN, r: 0.4, high: 5, crown: { y: 1.9, r: 1.2 } }], build: (g) => { g.cyl(0, 0, 0, 0.2, 0.9, C.dark, 0.17, 9); for (let i = 0; i < 4; i++) g.with(M4.move(0, 0.65 + i * 1.02, 0), (q) => q.needles(1.35 - i * 0.27, 1.5, i % 2 ? C.moss : of('leaf', LOOK.rich ? rgb('#568C4C') : rgb('#35885A')), i).lathe([[0.02, -0.02], [1.35 - i * 0.27, 0], [1.22 - i * 0.25, 0.22], [0.45 - i * 0.09, 1.2], [0.01, 1.5]], i % 2 ? C.moss : of('leaf', LOOK.rich ? rgb('#568C4C') : rgb('#35885A')), 18, (a, v) => 1 + Math.sin(a * 9) * 0.05 * (1 - v))); } },
} satisfies Record<string, TownModel>;

// ---------- everything ----------
export const TOWN_MODELS = {
  myHouse,
  shop,
  furnitureStore,
  officeTower,
  zooGate: { build: (g) => zooGate(g, true), solid: GATE_SOLIDS },
  ticketStand: { build: ticketStand, solid: STAND_SOLIDS },
  cottageRose: cottage({ w: 7.4, d: 5.6, h: 3.1, rise: 2.5, wall: rgb('#F3E5C8'), roof: rgb('#C85F3C'), door: C.teal, doorAt: 1.9, windows: [-2.1, 0], seed: 1 }),
  cottageMint: cottage({ w: 6.6, d: 6, h: 3.1, rise: 2.9, wall: rgb('#BFE0C6'), roof: rgb('#5A7FA0'), door: C.orange, doorAt: 0, windows: [-2.1, 2.1], front: true, seed: 30 }),
  cottageSun: cottage({ w: 8, d: 5.4, h: 3.1, rise: 2.2, wall: rgb('#FBE0A0'), roof: rgb('#C8743E'), door: rgb('#7B5BA6'), doorAt: -2.4, windows: [0, 2.4], seed: 60 }),
  townhouseSky: cottage({ w: 5.8, d: 5.6, h: 5.4, rise: 2.3, wall: rgb('#AFCDEB'), roof: rgb('#5B5F96'), door: C.red, doorAt: 1.4, windows: [-1.3], upstairs: [-1.4, 1.4], front: true, seed: 80 }),
  townhousePlum: cottage({ w: 6.4, d: 5.4, h: 5.4, rise: 1.9, wall: rgb('#D3BDE8'), roof: rgb('#6B4C86'), door: C.yolk, doorAt: -1.7, windows: [1.3], upstairs: [-1.7, 1.3], seed: 100 }),
  ...TREES,

  lamp: {
    solid: [{ at: ORIGIN, r: 0.14, high: 3 }],
    lamp: { at: [0, 2.75, 0], reach: 5, color: [0.42, 0.3, 0.14] },
    build: (g) => { if (LOOK.rich) { streetLamp(g); return; } g.cyl(0, 0, 0, 0.16, 0.25, IRON, 0.1, 12); g.cyl(0, 0.2, 0, 0.055, 2.5, IRON, 0.045, 10); g.ball(0, 2.88, 0, 0.2, 0.22, 0.2, lit(rgb('#FFE7A0'), 0.7), 16, 11); g.cyl(0, 2.66, 0, 0.1, 0.07, IRON, 0.15, 12); g.cyl(0, 3.05, 0, 0.17, 0.1, IRON, 0.03, 12); g.ball(0, 3.18, 0, 0.045, 0.045, 0.045, C.gold, 8, 6); },
  },
  bench: {
    solid: [{ at: ORIGIN, half: [0.95, 0.32], high: 0.9 }],
    build: (g) => { if (LOOK.rich) { parkBench(g); return; } for (const x of [-0.75, 0.75]) { g.box(x, 0, 0, 0.1, 0.44, 0.5, IRON); g.box(x, 0.4, -0.24, 0.1, 0.52, 0.08, IRON); } for (let i = 0; i < 3; i++) g.box(0, 0.44, -0.14 + i * 0.17, 1.85, 0.07, 0.15, C.wood); for (const y of [0.62, 0.8]) g.box(0, y, -0.24, 1.85, 0.13, 0.06, C.wood); },
  },
  flowers: {
    build: (g) => { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.32 * Math.sqrt(i), x = Math.cos(a) * r * 1.3, z = Math.sin(a) * r, y = 0.2 + rnd(i) * 0.12; g.ball(x, 0.07, z, 0.16, 0.12, 0.16, i % 2 ? C.leaf : C.lime, 7, 5); g.cyl(x, 0, z, 0.012, y, C.moss, 0.012, 5); flower(g, x, y, z, i * 3, 1.1); } },
  },
  /** A curved bed at the edge of the fountain's plaza. The middle of the curve is 4.9 m behind it. */
  flowerBed: {
    solid: [{ at: ORIGIN, half: [1.75, 0.5], high: 0.5 }],
    build: (g) => {
      const on = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r - 4.9], wide = 0.36;
      for (const r of [4.45, 5.35]) for (let i = 0; i < 9; i++) { const [x, z] = on(-wide + (i * wide * 2) / 8, r); g.ball(x, 0.1, z, 0.25, 0.17, 0.2, shade(STONE, 0.94 + (i % 3) * 0.06), 9, 6); }
      for (const s of SIDES) for (const r of [4.75, 5.05]) { const [x, z] = on(s * (wide + 0.02), r); g.ball(x, 0.1, z, 0.2, 0.17, 0.22, STONE, 9, 6); }
      for (let i = 0; i < 26; i++) { const [x, z] = on(-wide * 0.9 + rnd(i) * wide * 1.8, 4.64 + rnd(i + 50) * 0.52); g.ball(x, 0.12, z, 0.19, 0.15, 0.19, i % 2 ? C.leaf : C.lime, 7, 5); flower(g, x, 0.29 + rnd(i + 9) * 0.1, z, i * 5, 1.25); }
    },
  },
  fountain: {
    solid: [{ at: ORIGIN, r: 2.45, high: 0.6 }],
    build: (g) => {
      if (LOOK.rich) fountainStone(g, shade(STONE, 1.04)); else g.lathe([[2.62, 0], [2.6, 0.14], [2.42, 0.18], [2.42, 0.5], [2.5, 0.56], [2.46, 0.64], [2.2, 0.64], [2.14, 0.56], [2.14, 0.2]], shade(STONE, 1.12), 40);
      g.cyl(0, 0.2, 0, 2.16, 0.24, WATER, 2.16, 40);
      for (const r of [1.1, 1.65]) g.lathe([[r, 0.445], [r + 0.07, 0.452], [r + 0.14, 0.445]], FOAM, 40);
      if (!LOOK.rich) g.lathe([[0.6, 0.4], [0.5, 0.55], [0.24, 0.72], [0.2, 1.2], [0.34, 1.38], [0.95, 1.55], [1.05, 1.68], [0.98, 1.72], [0.86, 1.64], [0.02, 1.62]], shade(STONE, 1.12), 30);
      g.cyl(0, 1.62, 0, 0.9, 0.05, WATER, 0.9, 30);
      if (!LOOK.rich) g.lathe([[0.2, 1.6], [0.12, 1.8], [0.11, 2.05], [0.3, 2.2], [0.34, 2.28], [0.02, 2.24]], shade(STONE, 1.12), 20);
    },
  },
  hedge: {
    build: (g) => { g.box(0, 0, 0, 4.1, 0.9, 0.7, C.moss); for (let i = 0; i < 7; i++) g.ball(-1.8 + i * 0.6, 0.92 + (i % 3) * 0.07, (i % 2) * 0.12 - 0.06, 0.5, 0.46, 0.52, i % 2 ? C.leaf : C.moss, 11, 8); },
  },
  duck: {
    build: (g) => { g.ball(0, 0.12, 0, 0.17, 0.14, 0.26, C.white, 14, 10); g.ball(0, 0.2, -0.24, 0.07, 0.07, 0.09, C.white, 9, 7); g.ball(0, 0.36, 0.17, 0.115, 0.115, 0.12, C.white, 14, 10); g.ball(0, 0.335, 0.295, 0.055, 0.026, 0.07, C.orange, 10, 6); for (const s of SIDES) { g.ball(s * 0.15, 0.15, -0.03, 0.05, 0.09, 0.17, shade(C.white, 0.92), 10, 7); g.ball(s * 0.075, 0.395, 0.25, 0.018, 0.024, 0.014, C.ink, 7, 5); } },
  },
} satisfies Record<string, TownModel>;
export type TownModelId = keyof typeof TOWN_MODELS;

// ---------- birds in the trees ----------
/** Their feathers, their bellies and their wings. */
const FEATHERS = [['#4F9BE0', '#FFE9CF', '#3678BE'], ['#FFC83D', '#FFF0B8', '#E09A2C'], ['#9A6A4B', '#F0703C', '#7A5038']].map((c) => c.map(rgb));
export const BIRD_KINDS = FEATHERS.length;
/** A small round songbird, looking towards +z, with its feet at 0. */
export function songbird(g: MeshBuilder, kind: number): void {
  const [back, belly, wing] = FEATHERS[kind % BIRD_KINDS];
  g.ball(0, 0.105, 0, 0.082, 0.08, 0.1, back, 16, 11);
  g.ball(0, 0.094, 0.026, 0.07, 0.07, 0.083, belly, 14, 10);
  g.ball(0, 0.198, 0.052, 0.067, 0.064, 0.065, back, 16, 11);
  g.with(M4.of(M4.move(0, 0.19, 0.112), M4.rx(PI / 2)), (q) => q.cyl(0, 0, 0, 0.018, 0.045, C.orange, 0.002, 8));
  g.with(M4.of(M4.move(0, 0.115, -0.085), M4.rx(0.35)), (q) => q.ball(0, 0, -0.055, 0.03, 0.012, 0.085, wing, 10, 7));
  for (const s of SIDES) {
    g.with(M4.of(M4.move(s * 0.075, 0.115, -0.018), M4.rx(0.3)), (q) => q.ball(0, 0, 0, 0.02, 0.046, 0.082, wing, 11, 8));
    g.ball(s * 0.041, 0.212, 0.098, 0.0115, 0.014, 0.009, C.ink, 8, 6);
    g.cyl(s * 0.028, 0, 0.012, 0.007, 0.045, C.orange, 0.007, 6);
  }
}
/** The twig it sits on. It sticks out of the leaves towards +z, and its top is at 0. */
export function twig(g: MeshBuilder, leaf: Rgb): void {
  g.tube((t) => [0, -0.02 + t * t * 0.03, -0.3 + t * 0.78], (t) => 0.024 - t * 0.012, C.dark, 8, 7);
  for (const [x, z, r] of [[0.05, 0.42, 0.7], [-0.045, 0.47, -0.5], [0.05, 0.06, 1.1]]) g.with(M4.of(M4.move(x, 0.005, z), M4.ry(r)), (q) => q.ball(0, 0, 0.03, 0.035, 0.012, 0.06, leaf, 9, 6));
}
/** The color of the leaves of a tree with birds in it. */
export const leafOf = (tree: string): Rgb => (tree === 'blossom' ? rgb('#F7A9BF') : C.leaf);

// ---------- the pond and its bridge ----------
export function pond(g: MeshBuilder, [w, d]: readonly [number, number]): void {
  const ring = (k: number, y: number): Vec3[] => Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * TAU, wob = 1 + Math.sin(a * 3) * 0.03; return [Math.cos(a) * w * k * wob, y, Math.sin(a) * d * k * wob]; });
  [[1, 0.0, 1], [0.86, 0.006, 0.93], [0.6, 0.012, 0.86]].forEach(([k, y, dark]) => g.add([...ring(k, y), [0, y, 0]], Array.from({ length: 48 }, (_, i) => [(i + 1) % 48, i, 48]), shade(WATER, dark), true));
  for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU, wob = 1.02 + Math.sin(a * 3) * 0.03, s = 0.3 + rnd(i) * 0.17; g.ball(Math.cos(a) * w * wob, 0.05, Math.sin(a) * d * wob, s, s * 0.62, s, shade(STONE, 0.86 + rnd(i + 7) * 0.22), 9, 6); }
  for (const [x, z, r] of [[-7.2, 2.8, 0.42], [-6.4, 3.2, 0.3], [6.6, -2.7, 0.44], [7.5, -2.1, 0.32], [4.2, 3.4, 0.36], [-3.4, -3.6, 0.38], [-8.6, -0.8, 0.33]]) {
    g.with(M4.of(M4.move(x, 0.03, z), M4.ry(x * 3)), (q) => q.grid((u, v) => [Math.cos(0.3 + u * 5.7) * r * v, 0.015, Math.sin(0.3 + u * 5.7) * r * v], 16, 1, C.lime));
    if (r > 0.35) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.with(M4.of(M4.move(x + Math.cos(a) * 0.1, 0.13, z + Math.sin(a) * 0.1), M4.ry(-a), M4.rz(-0.5)), (q) => q.ball(0, 0, 0, 0.05, 0.12, 0.07, i % 2 ? C.pink : rgb('#F9C5CF'), 7, 5)); }
  }
  for (const [a, n] of [[2.5, 7], [0.6, 6], [5.3, 6]]) for (let i = 0; i < n; i++) { const b = a + (i - n / 2) * 0.05, k = 0.95 - rnd(i + a) * 0.06, h = 0.9 + rnd(i * 3 + a) * 0.6, x = Math.cos(b) * w * k, z = Math.sin(b) * d * k; g.cyl(x, 0, z, 0.022, h, C.moss, 0.014, 5); g.ball(x, h, z, 0.05, 0.15, 0.05, C.plank, 8, 6); }
}

/** How high the bridge is, from its middle (0) to either end (1). */
export const arch = (t: number, rise: number) => rise * Math.max(0, 1 - t * t);

export function bridge(g: MeshBuilder, { length, width, rise }: { length: number; width: number; rise: number }): void {
  const half = length / 2, n = Math.round(length / 0.34), red = of('gloss', rgb('#C9483B'));
  for (let i = 0; i < n; i++) { const z = -half + ((i + 0.5) * length) / n, t = z / half; g.with(M4.of(M4.move(0, arch(t, rise), z), M4.rx(Math.atan2(2 * rise * t, half))), (q) => q.box(0, -0.12, 0, width, 0.12, (length / n) * 0.93, i % 2 ? C.wood : shade(C.wood, 1.1))); }
  for (const s of SIDES) {
    const x = s * (width / 2 - 0.08);
    g.tube((t) => [x, arch(t * 2 - 1, rise) - 0.16, (t * 2 - 1) * half], 0.13, shade(red, 0.82), 26, 8);
    for (const y of [0.5, 0.92]) g.tube((t) => [x, arch(t * 2 - 1, rise) + y, (t * 2 - 1) * (half - 0.35)], y > 0.8 ? 0.065 : 0.04, red, 26, 8);
    for (let i = 0; i <= 8; i++) { const z = -half + 0.35 + (i * (length - 0.7)) / 8, y = arch(z / half, rise), end = i % 4 === 0; g.box(x, y - 0.1, z, end ? 0.17 : 0.1, end ? 1.2 : 1.0, end ? 0.17 : 0.1, red); if (end) g.ball(x, y + 1.17, z, 0.12, 0.12, 0.12, C.gold, 12, 8); }
  }
}

// ---------- signs and the street's gate ----------
export const BOARD = { wide: 1.72, high: 0.44 };
/** An arrow that points to +x, with room for words on both sides. `plain` leaves off the point. */
export function board(g: MeshBuilder, plain = false): void {
  const { wide, high } = BOARD, x = wide / 2, y = high / 2 + 0.05, outline = [[-x - 0.06, -y], [x + (plain ? 0.06 : 0), -y], [x + (plain ? 0.06 : 0.3), 0], [x + (plain ? 0.06 : 0), y], [-x - 0.06, y]], n = outline.length, ring = (z: number) => outline.map(([a, b]) => [a, b, z]);
  g.add([...ring(0.045), ...ring(-0.045)], [[0, 1, 2], [0, 2, 3], [0, 3, 4], [n, n + 2, n + 1], [n, n + 3, n + 2], [n, n + 4, n + 3], ...outline.flatMap((_, i) => { const j = (i + 1) % n; return [[i, i + n, j + n], [i, j + n, j]]; })], C.wood, true);
}
export function signPost(g: MeshBuilder, boards: number): void {
  const top = 1.55 + boards * 0.56;
  g.cyl(0, 0, 0, 0.085, top, C.dark, 0.075, 10); g.ball(0, top + 0.04, 0, 0.11, 0.1, 0.11, C.gold, 12, 8);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; g.ball(Math.cos(a) * 0.24, 0.07, Math.sin(a) * 0.24, 0.13, 0.12, 0.13, i % 2 ? C.leaf : C.lime, 8, 6); flower(g, Math.cos(a) * 0.26, 0.2, Math.sin(a) * 0.26, i * 4 + boards); }
}

/** The arch over the way into Lantern Street. It faces west, across x. */
export function gate(g: MeshBuilder): void {
  for (const s of SIDES) {
    g.box(0, 0, s * 1.78, 0.52, 0.4, 0.52, shade(STONE, 0.9)); g.cyl(0, 0.3, s * 1.78, 0.17, 3.5, C.red, 0.15, 14);
    g.ball(0.0, 4.02, s * 2.35, 0.15, 0.16, 0.15, lit(rgb('#FFE7A0'), 0.7), 14, 10); g.box(0, 3.62, s * 2.35, 0.03, 0.3, 0.03, C.gold);
  }
  g.box(0, 2.72, 0, 0.2, 0.2, 3.9, C.red); g.box(0, 3.5, 0, 0.26, 0.26, 4.8, C.red); g.box(0, 2.88, 0, 0.12, 0.66, 2.7, C.deep);
  g.grid((u, v) => { const t = v * 2 - 1, a = u * PI; return [Math.cos(a) * 0.62, 3.76 + Math.sin(a) * 0.36 + t * t * 0.28, t * 2.75]; }, 12, 22, (_u, v) => shade(ROOF, Math.round(v * 22) % 2 ? 0.86 : 1.06));
  g.box(0, 3.72, 0, 1.14, 0.09, 5.1, C.dark);
}
/** Half of the low wooden gate, from its hinge at 0 towards +z. */
export function gateLeaf(g: MeshBuilder, long: number): void {
  for (const y of [0.28, 0.82]) g.box(0, y, long / 2, 0.06, 0.1, long, C.wood);
  for (let i = 0; i < 7; i++) { const z = ((i + 0.5) * long) / 7; g.box(0, 0.12, z, 0.09, 0.92, (long / 7) * 0.7, i % 2 ? C.wood : shade(C.wood, 1.14)); g.ball(0, 1.06, z, 0.06, 0.07, 0.07, C.gold, 8, 6); }
}

// ---------- moving water ----------
export const jet = (g: MeshBuilder): void => { g.lathe([[0.09, 0], [0.06, 0.45], [0.07, 0.75], [0.15, 0.9], [0.02, 1]], FOAM, 12); };
export const drop = (g: MeshBuilder): void => { g.ball(0, 0, 0, 0.055, 0.08, 0.055, FOAM, 8, 6); };
/** Shows where a click is taking you. */
export const footRing = (g: MeshBuilder): void => { g.lathe([[0.3, 0.02], [0.35, 0.035], [0.4, 0.02]], lit(rgb('#FFE28A'), 0.5), 28); };
