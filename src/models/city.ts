import { CONFIG } from '../config';
import type { Solid } from '../data/types';
import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { LOOK, of } from '../engine/surfaces';
import { richBus, richCar, richLamp, richMapStand } from './cityParts';
import { C as COLORS, GREENS, lit, PI, rgb, shade } from './palette';
import { rink, standLong, standShort } from './rink';
import { zamboniPad } from './zamboni';
import { awning } from './shops';
import type { TownModel } from './town';

// Everything that stands around New York, built from code. Fronts face +z, feet at y = 0. The tall buildings are in buildings.ts.
/** Leaves are real leaves, and what shines is metal. */
const C = { ...COLORS, ...GREENS, silver: of('steel', COLORS.silver), red: of('gloss', COLORS.red), yolk: of('gloss', COLORS.yolk) };
const SIDES = [-1, 1], ORIGIN: [number, number] = [0, 0];
const WHITE = of('paint', rgb('#FFF8EE')), GOLD = of('metal', rgb(LOOK.rich ? '#EFC673' : '#E2B04A')), DARK = of('metal', rgb('#3B3650')), SHINE = of('glass', rgb(LOOK.rich ? '#7C9DAE' : '#A9DCF2')), LIME = of('stone', rgb(LOOK.rich ? '#E3D2B6' : '#F1E3CC')), GREEN = of('metal', rgb('#2F6B57')), TIRE = of('leather', rgb('#352D42')), BULB = lit(of('glass', rgb('#FFE9A8')), 0.55), WARM = lit(of('glass', rgb('#FFEFC4')), 0.3), CONCRETE = of('stone', rgb('#D6CFD4'));
const box = (w: number, d: number, high: number): Solid[] => [{ at: ORIGIN, half: [w / 2, d / 2], high }];
const post = (r: number, high = 1): Solid[] => [{ at: ORIGIN, r, high }];

// ---------- cars ----------
const wheel = (g: MeshBuilder, x: number, z: number, r: number) => g.with(M4.of(M4.move(x, r, z), M4.rz(PI / 2)), (q) => { q.cyl(0, -0.1, 0, r, 0.2, TIRE, r, 18); q.cyl(0, -0.115, 0, r * 0.55, 0.23, C.silver, r * 0.55, 14); });
/** How long and wide a car is. */
export const CAR = { long: 4.3, wide: 1.9 };
const car = (color: string, taxi = false): TownModel => ({
  solid: [{ at: ORIGIN, half: [CAR.wide / 2, CAR.long / 2], high: 0.9 }],
  build: (g) => {
    if (LOOK.rich) { richCar(g, color, taxi); return; }
    const paint = rgb(color), low = shade(paint, 0.88), roof = (y: number, z0: number, z1: number, w: number) => [[-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1]];
    for (const s of SIDES) for (const z of [-1.32, 1.36]) wheel(g, s * 0.84, z, 0.34);
    g.box(0, 0.26, 0, 1.84, 0.3, 4.2, low); g.box(0, 0.54, 0, 1.86, 0.3, 4.24, paint);
    g.ball(0, 0.82, 1.42, 0.9, 0.13, 0.72, paint, 18, 8); g.ball(0, 0.82, -1.62, 0.9, 0.12, 0.52, paint, 18, 8);
    // The cabin: glass all around, with the roof on thin posts.
    g.add([...roof(0.84, -1.42, 0.96, 0.86), ...roof(1.38, -1.02, 0.36, 0.7)], [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]], SHINE, true);
    g.box(0, 1.36, -0.33, 1.46, 0.09, 1.46, paint);
    for (const s of SIDES) { for (const [a, b] of [[-1.42, -1.02], [0.96, 0.36]]) g.tube((t) => [s * (0.86 - t * 0.16), 0.84 + t * 0.54, a + (b - a) * t], 0.045, paint, 3, 6); g.tube((t) => [s * (0.865 - t * 0.16), 0.84 + t * 0.54, -0.3], 0.035, paint, 3, 6); g.box(s * 0.94, 0.86, 0.78, 0.16, 0.12, 0.09, paint); }
    for (const s of SIDES) { g.ball(s * 0.66, 0.66, 2.1, 0.15, 0.12, 0.06, BULB, 12, 8); g.box(s * 0.68, 0.62, -2.13, 0.26, 0.13, 0.04, lit(C.red, 0.2)); g.box(s * 0.935, 0.68, -0.1, 0.02, 0.045, 0.2, C.silver); }
    g.box(0, 0.5, 2.13, 0.8, 0.16, 0.05, DARK); for (const z of [2.16, -2.16]) g.box(0, 0.32, z, 1.78, 0.14, 0.1, C.silver);
    if (!taxi) return;
    g.box(0, 1.44, -0.25, 0.62, 0.2, 0.24, lit(rgb('#FFF3C8'), 0.35)); g.box(0, 1.42, -0.25, 0.7, 0.05, 0.3, DARK);
    for (const s of SIDES) for (let i = 0; i < 20; i++) for (const r of [0, 1]) g.box(s * 0.934, 0.5 + r * 0.075, -1.5 + (i + 0.5) * 0.15, 0.014, 0.075, 0.15, (i + r) % 2 ? DARK : C.white);
  },
});

// ---------- the double-decker ----------
/** How long and wide the bus is, how high its upper floor is, and where she sits up there. Its nose is at +z. */
export const BUS = { long: 9.2, wide: 2.5, deck: 2.45, seat: [0.62, 2.45, 3.35] as [number, number, number], beside: [-0.62, 2.45, 3.35] as [number, number, number] };
export const doubleDecker = (g: MeshBuilder): void => {
  if (LOOK.rich) { g.near = Math.max(g.near, CONFIG.detail.crowded.bus); richBus(g, BUS); return; }
  const red = rgb('#DE3B3A'), cream = rgb('#FFF1D6'), { long, wide, deck } = BUS, z = long / 2, x = wide / 2;
  for (const s of SIDES) for (const k of [-2.7, 2.6]) { wheel(g, s * (x - 0.05), k, 0.5); g.tube((t) => [s * (x + 0.005), 0.5 + Math.sin(t * PI) * 0.6, k - Math.cos(t * PI) * 0.6], 0.045, DARK, 16, 6); }
  g.box(0, 0.34, 0, wide, 0.86, long, red); g.box(0, 1.2, 0, wide - 0.05, 0.9, long - 0.05, SHINE); g.box(0, 2.05, 0, wide, 0.36, long, red); g.box(0, 1.08, 0, wide + 0.02, 0.1, long + 0.02, cream);
  for (const s of SIDES) for (let i = 0; i <= 6; i++) g.box(s * (x - 0.02), 1.18, -z + 0.1 + (i * (long - 0.2)) / 6, 0.08, 0.9, 0.14, red);
  for (const s of SIDES) for (const k of SIDES) g.box(s * (x - 0.06), 1.18, k * (z - 0.06), 0.14, 0.9, 0.14, red);
  // The door is on the side of the sidewalk, near the front.
  g.box(-x - 0.02, 0.42, z - 1.35, 0.06, 1.66, 1.0, DARK); for (const k of [-0.24, 0.24]) g.box(-x - 0.05, 0.5, z - 1.35 + k, 0.04, 1.5, 0.42, SHINE); g.box(-x - 0.12, 0.3, z - 1.35, 0.3, 0.08, 1.0, C.silver);
  // The front and the back.
  g.box(0, 1.25, z + 0.01, wide - 0.35, 0.82, 0.04, SHINE); g.box(0, 2.08, z + 0.03, 1.7, 0.3, 0.05, DARK); for (const s of SIDES) { g.ball(s * 0.88, 0.66, z + 0.02, 0.19, 0.17, 0.07, BULB, 14, 9); g.box(s * 0.92, 0.6, -z - 0.01, 0.24, 0.32, 0.04, lit(C.red, 0.2)); g.box(s * (x + 0.12), 1.5, z - 0.05, 0.12, 0.34, 0.08, DARK); }
  g.box(0, 0.42, z + 0.05, wide - 0.2, 0.2, 0.12, cream); g.box(0, 0.8, z + 0.03, 0.9, 0.2, 0.04, DARK);
  // The upper deck is open: a floor, low walls, a rail and rows of seats.
  g.box(0, deck - 0.05, 0, wide, 0.07, long, rgb('#C9BFD0'));
  for (const s of SIDES) { g.box(s * (x - 0.03), deck, 0, 0.07, 0.56, long, red); g.box(s * (x - 0.03), deck + 0.5, 0, 0.1, 0.07, long, cream); }
  for (const k of SIDES) { g.box(0, deck, k * (z - 0.03), wide, 0.56, 0.07, red); g.box(0, deck + 0.5, k * (z - 0.03), wide, 0.07, 0.1, cream); }
  for (const s of SIDES) g.tube((t) => [s * (x - 0.03), deck + 0.82, -z + 0.05 + t * (long - 0.1)], 0.022, C.silver, 6, 7); for (const s of SIDES) for (let i = 0; i <= 5; i++) g.cyl(s * (x - 0.03), deck + 0.55, -z + 0.05 + (i * (long - 0.1)) / 5, 0.018, 0.28, C.silver, 0.018, 6);
  g.box(0, deck + 0.56, z - 0.03, wide - 0.1, 0.16, 0.03, shade(SHINE, 1.05)); g.box(0, deck + 0.72, z - 0.03, wide - 0.06, 0.05, 0.06, C.silver);
  for (let row = 0; row < 6; row++) for (const s of SIDES) { const k = 3.35 - row * 1.15; if (s < 0 && row > 3) continue; g.box(s * 0.62, deck + 0.26, k, 0.92, 0.12, 0.44, rgb('#3F7FC0')); g.box(s * 0.62, deck + 0.34, k - 0.22, 0.92, 0.5, 0.09, rgb('#4F92D6')); g.box(s * 0.62, deck + 0.8, k - 0.22, 0.94, 0.07, 0.11, C.yolk); g.box(s * 0.62, deck, k, 0.5, 0.28, 0.1, DARK); }
  // The stairs come up at the back.
  g.box(-0.62, deck + 0.01, -3.3, 0.95, 0.03, 1.7, DARK); for (const k of [-4.1, -2.5]) g.box(-0.62, deck, k, 0.98, 0.6, 0.05, cream);
};

// ---------- special buildings ----------
const windowAt = (g: MeshBuilder, x: number, y: number, z: number, w: number, h: number, frame: Rgb, glass: Rgb = SHINE) => { g.box(x, y - 0.08, z, w + 0.18, h + 0.16, 0.12, frame); g.box(x, y, z + 0.05, w, h, 0.05, glass); g.box(x, y, z + 0.08, 0.05, h, 0.03, frame); g.box(x, y + h * 0.55, z + 0.08, w, 0.05, 0.03, frame); };
/** A row house with steps up to the door. */
const brownstone = (wall: string, door: string): TownModel => ({
  solid: [{ at: ORIGIN, half: [4, 5], high: 12.6 }, { at: [-2, 5.7], half: [0.95, 0.75], high: 0.8 }],
  build: (g) => {
    const red = rgb(wall), bricks = red[0] > red[1] * 1.42, c = of(bricks ? 'brick' : 'ashlar', red), trim = of('stone', shade(red, 1.22)), z = 5;
    g.box(0, 0, 0, 8, 12, 10, c); g.box(0, 0, 0, 8.1, 1.3, 10.1, shade(c, 0.82)); g.box(0, 12, 0, 8.3, 0.24, 10.3, trim); g.box(0, 12.2, 0.1, 8.5, 0.5, 10.5, shade(c, 0.7));
    for (let i = 0; i < 9; i++) g.box(-3.7 + i * 0.925, 11.55, z + 0.18, 0.22, 0.55, 0.3, shade(c, 0.7));
    for (const y of [4.3, 7.0, 9.4]) for (const x of [-2.6, 0, 2.6]) { windowAt(g, x, y, z, 1.15, 1.7, WHITE); g.box(x, y + 1.8, z + 0.1, 1.6, 0.2, 0.22, trim); g.box(x, y - 0.2, z + 0.1, 1.5, 0.12, 0.24, trim); }
    for (const x of [0.35, 2.7]) { windowAt(g, x, 1.75, z, 1.15, 1.7, WHITE); g.box(x, 3.55, z + 0.1, 1.6, 0.2, 0.22, trim); }
    // The steps, with railings and pots.
    for (let i = 0; i < 5; i++) g.box(-2, 0, z + 0.14 + (5 - i) * 0.13, 1.7, 0.2 * (i + 1), 0.28, shade(trim, 0.96 + (i % 2) * 0.05));
    g.box(-2, 1.0, z + 0.05, 1.5, 2.5, 0.14, WHITE); g.box(-2, 1.05, z + 0.1, 1.1, 2.15, 0.1, of('paint', rgb(door))); g.box(-2, 3.3, z + 0.12, 1.2, 0.2, 0.06, WARM); g.ball(-1.62, 2.0, z + 0.2, 0.05, 0.05, 0.05, GOLD, 10, 7); g.box(-2, 3.6, z + 0.25, 1.9, 0.18, 0.6, trim);
    for (const s of SIDES) { g.tube((t) => [-2 + s * 0.86, 1.75 - t * 0.85, z + 0.15 + t * 0.75], 0.035, DARK, 4, 7); g.cyl(-2 + s * 0.86, 0, z + 0.88, 0.05, 0.95, DARK, 0.05, 8); g.ball(-2 + s * 0.86, 1.0, z + 0.88, 0.08, 0.08, 0.08, GOLD, 10, 7); }
    for (const x of [0.4, 2.7]) { g.box(x, 0, z + 0.32, 1.2, 0.4, 0.42, DARK); for (let i = 0; i < 4; i++) g.ball(x - 0.42 + i * 0.28, 0.5, z + 0.32, 0.19, 0.18, 0.19, i % 2 ? C.leaf : C.lime, 8, 6); }
  },
});

/** A theater with rows of bulbs around its sign. The words are put on it by the city. */
const theatre: TownModel = {
  solid: [{ at: ORIGIN, half: [5.5, 7.5], high: 14 }],
  build: (g) => {
    const wall = of('brick', rgb(LOOK.rich ? '#A83F4C' : '#B8425A')), z = 7.5;
    g.box(0, 0, 0, 11, 13, 15, wall); g.box(0, 13, 0, 11.5, 0.5, 15.5, GOLD); g.box(0, 13.5, 0, 11.1, 0.5, 15.1, shade(wall, 0.8)); g.box(0, 0, 0, 11.1, 0.5, 15.1, shade(wall, 0.6));
    for (const x of [-3.4, 0, 3.4]) { g.box(x, 6.9, z, 2.1, 4.6, 0.16, GOLD); g.box(x, 7.05, z + 0.06, 1.8, 3.4, 0.08, SHINE); g.with(M4.of(M4.move(x, 10.4, z + 0.06), M4.rx(PI / 2)), (q) => q.cyl(0, 0, 0, 0.9, 0.08, SHINE, 0.9, 24)); g.box(x, 7.05, z + 0.12, 0.07, 4, 0.04, GOLD); }
    for (const x of [-5.1, -1.7, 1.7, 5.1]) { g.box(x, 5.6, z + 0.05, 0.5, 7.4, 0.3, shade(wall, 1.2)); g.box(x, 12.4, z + 0.1, 0.8, 0.5, 0.45, GOLD); }
    // The doors and the ticket window under the sign.
    g.box(0, 0.1, z + 0.02, 9.6, 3.2, 0.1, shade(wall, 0.5)); for (const x of [-3.5, -2.1, 2.1, 3.5]) { g.box(x, 0.15, z + 0.08, 1.2, 2.6, 0.08, GOLD); g.box(x, 0.3, z + 0.12, 0.96, 2.3, 0.05, WARM); } g.box(0, 0.1, z + 0.3, 1.8, 2.7, 0.7, GOLD); g.box(0, 1.05, z + 0.64, 1.3, 1.1, 0.06, WARM);
    // The sign over the sidewalk.
    g.box(0, 3.9, z + 1.3, 8.6, 1.5, 2.6, WHITE); for (const y of [3.75, 5.4]) g.box(0, y, z + 1.3, 8.9, 0.2, 2.9, C.red); g.box(0, 3.72, z + 1.3, 8.4, 0.05, 2.5, WARM);
    for (let i = 0; i <= 21; i++) for (const y of [3.85, 5.5]) g.ball(-4.2 + i * 0.4, y, z + 2.77, 0.085, 0.085, 0.085, BULB, 8, 6); for (const s of SIDES) for (let i = 0; i < 6; i++) for (const y of [3.85, 5.5]) g.ball(s * 4.47, y, z + 0.3 + i * 0.44, 0.085, 0.085, 0.085, BULB, 8, 6);
    // The tall sign with stars.
    g.box(0, 6.2, z + 1.4, 0.5, 5.6, 1.5, of('paint', rgb('#5B3A8E'))); for (const s of SIDES) for (const y of [7.0, 8.4, 9.8, 11.1]) g.with(M4.of(M4.move(s * 0.27, y, z + 1.4), M4.ry((s * PI) / 2)), (q) => star(q, 0.42, BULB)); for (let i = 0; i < 14; i++) for (const k of [0.68, 2.12]) g.ball(0, 6.4 + i * 0.4, z + k, 0.08, 0.08, 0.08, BULB, 8, 6);
  },
};
function star(g: MeshBuilder, r: number, c: Rgb): void { const pts = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * PI * 2 + PI / 2, k = i % 2 ? r * 0.45 : r; return [Math.cos(a) * k, Math.sin(a) * k, 0.02]; }); g.add([...pts, [0, 0, 0.07]], pts.map((_, i) => [i, (i + 1) % 10, 10]), c, true); }

/** The library: columns, wide steps, and two lions. */
const library: TownModel = {
  solid: [{ at: ORIGIN, half: [13, 7], high: 13 }, ...SIDES.map((s): Solid => ({ at: [s * 6.4, 8.1], half: [0.75, 1.15], high: 1.6 }))],
  build: (g) => {
    const z = 7, stone = LIME, wall = of('ashlar', LIME);
    g.box(0, 0, -1, 26, 10.4, 12, wall); g.box(0, 0, 0, 26.2, 1.0, 14.1, shade(stone, 0.86)); g.box(0, 9.6, 0, 26.4, 1.2, 14.4, shade(stone, 1.06)); g.box(0, 10.8, 0, 25.6, 0.5, 13.6, shade(stone, 0.9));
    g.add([[-7, 11.3, z], [7, 11.3, z], [0, 13.8, z], [-7, 11.3, z - 8], [7, 11.3, z - 8], [0, 13.8, z - 8]], [[0, 1, 2], [3, 5, 4], [0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2]], shade(stone, 1.02), true);
    g.box(0, 1, 5.02, 25, 8.6, 0.1, shade(wall, LOOK.rich ? 0.9 : 0.72));
    for (const x of [-11.4, -8.6, -5.7, -2.9, 2.9, 5.7, 8.6, 11.4]) { if (LOOK.rich) g.with(M4.move(x, 0, z - 0.75), (q) => { q.lathe([[0.62, 1.4], [0.62, 1.52], [0.5, 1.62], [0.5, 1.7], [0.47, 5], [0.43, 8.5]], shade(stone, 1.06), 64, (a, v) => (v > 0.55 ? 1 - Math.abs(Math.sin(a * 8)) ** 0.6 * 0.05 : 1)); q.lathe([[0.43, 8.5], [0.5, 8.56], [0.5, 8.66], [0.46, 8.72], [0.58, 8.95], [0.64, 9.05]], shade(stone, 1.1), 24); for (const e of SIDES) for (const k of [0.28, -0.28]) q.with(M4.of(M4.move(e * 0.46, 8.86, k), M4.rx(PI / 2)), (p) => p.cyl(0, -0.06, 0, 0.17, 0.12, shade(stone, 1.1), 0.17, 16)); }); else g.cyl(x, 1.4, z - 0.75, 0.5, 7.7, shade(stone, 1.1), 0.42, 16); for (const [y, h] of [[1.0, 0.45], [9.05, 0.55]]) g.box(x, y, z - 0.75, 1.24, h, 1.24, stone); }
    for (const x of [-7.15, 7.15, -10, 10]) windowAt(g, x, 3, 5.06, 1.4, 4.4, WHITE);
    for (const x of [-3.6, 0, 3.6]) { if (x) { windowAt(g, x * 1.18, 3, 5.06, 1.2, 4.4, WHITE); continue; } g.box(0, 1, 5.08, 2.6, 5.4, 0.14, GOLD); for (const s of SIDES) g.box(s * 0.58, 1.05, 5.16, 1.05, 4.4, 0.08, of('wood', rgb('#8C5936'))); g.box(0, 5.6, 5.16, 2.2, 0.6, 0.06, WARM); }
    for (let i = 0; i < 5; i++) g.box(0, 0, z + 0.05, 11, 0.2 * (5 - i), 0.3 + i * 0.42, shade(stone, i % 2 ? 0.98 : 1.06));
    for (const s of SIDES) g.with(M4.move(s * 6.4, 0, z + 1.1), (q) => { q.box(0, 0, 0, 1.5, 1.1, 2.3, stone); q.box(0, 1.1, 0, 1.6, 0.12, 2.4, shade(stone, 1.1)); lion(q, 1.22); });
  },
};
export function lion(g: MeshBuilder, y: number): void {
  const c = of('stone', rgb('#E9D3AE')), mane = of('stone', rgb('#C99A5B'));
  g.ball(0, y + 0.28, -0.2, 0.36, 0.3, 0.72, c, 16, 10); g.ball(0, y + 0.66, 0.52, 0.42, 0.44, 0.34, mane, 16, 10); g.ball(0, y + 0.7, 0.74, 0.27, 0.27, 0.24, c, 14, 10); g.ball(0, y + 0.62, 0.95, 0.13, 0.1, 0.1, WHITE, 10, 7); g.ball(0, y + 0.68, 1.03, 0.05, 0.035, 0.03, DARK, 8, 6);
  for (const s of SIDES) { g.ball(s * 0.1, y + 0.78, 0.94, 0.03, 0.035, 0.02, DARK, 8, 6); g.ball(s * 0.24, y + 0.98, 0.62, 0.1, 0.1, 0.06, c, 9, 6); g.ball(s * 0.24, y + 0.1, 0.7, 0.13, 0.11, 0.36, c, 12, 8); g.ball(s * 0.34, y + 0.16, -0.62, 0.16, 0.18, 0.28, c, 12, 8); }
  g.tube((t) => [0.3 * Math.sin(t * 2.4), y + 0.12 + t * 0.05, -0.85 + t * 0.35], 0.05, c, 8, 7); g.ball(0.2, y + 0.18, -0.5, 0.1, 0.09, 0.1, mane, 9, 6);
}

/** Where the fashion show will be: tall windows with dresses in them, gold columns and a pink roof over the doors. */
const fashionHouse: TownModel = {
  solid: [{ at: ORIGIN, half: [9, 8], high: 18 }, ...SIDES.map((s): Solid => ({ at: [s * 2.35, 9.2], r: 0.12, high: 3 }))],
  build: (g) => {
    const z = 8, wall = of('ashlar', rgb(LOOK.rich ? '#F0D3D6' : '#FBE4EA')), pink = of('cloth', rgb('#E4639A')), n = 5;
    g.box(0, 0, 0, 18, 17, 16, wall); g.box(0, 0, 0, 18.2, 0.5, 16.2, shade(wall, 0.72)); g.box(0, 17, 0, 18.7, 0.5, 16.7, GOLD); g.box(0, 17.5, 0, 18.1, 0.6, 16.1, wall);
    g.box(0, 5.0, 0, 18.5, 0.4, 16.5, GOLD);
    for (const y of [6.2, 9.8, 13.4]) for (let i = 0; i < n; i++) { const x = (i - 2) * 3.4; g.box(x, y - 0.1, z, 2.3, 2.9, 0.14, GOLD); g.box(x, y, z + 0.06, 2.1, 2.7, 0.06, SHINE); g.box(x, y, z + 0.1, 0.06, 2.7, 0.04, GOLD); g.box(x, y - 0.3, z + 0.2, 2.5, 0.16, 0.5, WHITE); g.with(M4.move(x, y + 2.75, z), (q) => awning(q, 0, 0.12, 2.4, 0.6, () => pink, 4)); }
    for (const s of SIDES) g.with(M4.ry((s * PI) / 2), (q) => { for (const y of [6.2, 9.8, 13.4]) for (const x of [-4.8, 0, 4.8]) windowAt(q, x, y, 9, 1.9, 2.5, GOLD); });
    // The windows at street level, with a dress in each.
    for (const x of [-7.0, -4.2, 4.2, 7.0]) { g.box(x, 0.5, z, 2.6, 3.9, 0.16, GOLD); g.box(x, 0.6, z + 0.08, 2.4, 3.7, 0.06, WARM); g.with(M4.move(x, 0.62, z + 0.2), (q) => gown(q, GOWNS[Math.round((x + 7) / 2.8) % GOWNS.length])); }
    for (const x of [-8.6, -5.6, -2.7, 2.7, 5.6, 8.6]) { g.cyl(x, 0.3, z + 0.16, 0.24, 4.5, GOLD, 0.2, 14); g.box(x, 0, z + 0.16, 0.66, 0.4, 0.66, WHITE); g.box(x, 4.65, z + 0.16, 0.66, 0.35, 0.66, WHITE); }
    g.box(0, 0, z + 0.06, 3.2, 3.7, 0.14, GOLD); for (const s of SIDES) { g.box(s * 0.74, 0.12, z + 0.14, 1.36, 3.0, 0.06, SHINE); g.box(s * 0.16, 1.0, z + 0.2, 0.06, 1.1, 0.06, GOLD); }
    g.box(0, 3.5, z + 1.0, 5.2, 0.22, 2.0, pink); g.box(0, 3.72, z + 1.0, 5.0, 0.06, 1.9, GOLD); for (const s of SIDES) g.cyl(s * 2.35, 0, z + 1.2, 0.07, 3.5, GOLD, 0.07, 10); g.box(0, 0, z + 1.0, 1.9, 0.03, 2.0, of('velvet', rgb('#C22F56')));
    g.box(0, 3.74, z + 1.86, 4.7, 1.12, 0.14, rgb('#5B2B52'));
  },
};
const GOWNS = ['#E4639A', '#4F92D6', '#F2B53C', '#6E4AA8'].map((c) => of('velvet', rgb(c)));
/** A dress on a stand. */
function gown(g: MeshBuilder, c: Rgb): void {
  g.cyl(0, 0, 0, 0.26, 0.04, GOLD, 0.24, 16); g.cyl(0, 0, 0, 0.03, 0.8, GOLD, 0.03, 8);
  g.lathe([[0.42, 0.3], [0.36, 0.55], [0.2, 1.0], [0.15, 1.2], [0.2, 1.42], [0.19, 1.6], [0.08, 1.7], [0.055, 1.82], [0.001, 1.84]], (_u, v) => (v < 0.7 ? c : v < 0.85 ? shade(c, 1.12) : rgb('#F3DFC8')), LOOK.rich ? 40 : 20, LOOK.rich ? (a, v) => 1 + Math.sin(a * 9) * 0.06 * Math.max(0, 1 - v * 2.2) : undefined);
  g.lathe([[0.165, 1.17], [0.18, 1.2], [0.165, 1.24]], GOLD, 18);
}

// ---------- the rink ----------

/** A golden skater on a block of stone, at the head of the rink. */
const goldenSkater: TownModel = {
  solid: box(2.6, 2.6, 3),
  build: (g) => {
    const gold = lit(of('steel', GOLD), 0.08), line = (a: number[], b: number[], r: number, r2 = r) => g.tube((t) => a.map((v, i) => v + (b[i] - v) * t), (t) => r + (r2 - r) * t, gold, 5, 10);
    g.box(0, 0, 0, 2.6, 0.5, 2.6, shade(LIME, 0.9)); g.box(0, 0.5, 0, 2.0, 1.0, 2.0, LIME); g.box(0, 1.5, 0, 2.2, 0.16, 2.2, shade(LIME, 1.08));
    g.box(0, 1.66, 0, 0.05, 0.08, 0.5, C.silver); g.ball(0, 1.82, 0.03, 0.1, 0.1, 0.2, gold, 12, 8);
    line([0, 1.85, 0], [0, 2.75, 0], 0.09, 0.13); line([0, 2.75, 0], [0.05, 2.6, -0.95], 0.13, 0.07); g.ball(0.05, 2.6, -1.05, 0.09, 0.16, 0.09, gold, 10, 7); g.box(0.05, 2.42, -1.12, 0.04, 0.34, 0.05, C.silver);
    g.lathe([[0.48, 2.62], [0.3, 2.84], [0.15, 2.95], [0.19, 3.2], [0.17, 3.34], [0.06, 3.42]], gold, 18, (a) => 1 + Math.sin(a * 6) * 0.05); g.ball(0, 3.62, 0.03, 0.17, 0.19, 0.17, gold, 14, 10); g.ball(0, 3.76, -0.13, 0.09, 0.09, 0.09, gold, 10, 7);
    line([0.15, 3.3, 0], [0.75, 3.75, 0.1], 0.06, 0.045); line([-0.15, 3.3, 0], [-0.8, 3.35, 0.15], 0.06, 0.045);
  },
};
const flag = (colors: string[]): TownModel => ({
  solid: post(0.1, 5),
  build: (g) => {
    g.cyl(0, 0, 0, 0.2, 0.18, CONCRETE, 0.16, 12); g.cyl(0, 0.1, 0, 0.05, 5.4, C.silver, 0.035, 9); g.ball(0, 5.55, 0, 0.09, 0.09, 0.09, GOLD, 10, 7);
    colors.forEach((c, i) => g.grid((u, v) => [0.05 + u * 1.5, 5.35 - ((i + v) * 1.0) / colors.length - u * 0.08, Math.sin(u * 5) * 0.09 * u + 0.01], 10, 2, of('cloth', rgb(c))));
  },
});

// ---------- along the sidewalks ----------
/** The Big Apple, as big as a room. */
/** The same outline with a smooth curve through its points, `n` steps from one to the next. */
const round = (p: [number, number][], n: number): [number, number][] => p.flatMap((b, i) => {
  if (i === p.length - 1) return [b];
  const a = p[i - 1] ?? b, c = p[i + 1], d = p[i + 2] ?? c;
  return Array.from({ length: n }, (_, k): [number, number] => { const t = k / n, at = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); return [Math.max(0.02, at(0)), at(1)]; });
});
const bigApple: TownModel = {
  solid: post(2.5, 4.4),
  build: (g) => {
    const red = of('gloss', rgb('#E0332F'));
    g.cyl(0, 0, 0, 2.5, 0.35, shade(LIME, 0.9), 2.5, 40); g.cyl(0, 0.35, 0, 2.1, 0.3, LIME, 2.05, 40);
    g.lathe(round([[0.5, 0.8], [1.0, 0.66], [1.45, 0.95], [1.86, 1.75], [1.98, 2.55], [1.8, 3.35], [1.3, 3.86], [0.75, 3.98], [0.3, 3.78], [0.02, 3.5]], 4), (u, v) => (v > 0.2 && Math.abs(u - 0.18) < 0.05 && v < 0.75 ? shade(red, 1.25) : shade(red, 0.86 + v * 0.16)), 36, (a, v) => 1 + Math.sin(a * 5) * 0.035 * (1 - v));
    g.tube((t) => [t * 0.28, 3.55 + t * 0.95, 0], (t) => 0.1 - t * 0.03, C.dark, 8, 8); g.with(M4.of(M4.move(0.15, 4.15, 0), M4.rz(-0.35)), (q) => q.grid((u, v) => { const w = Math.sin(u * PI) * 0.4; return [u * 1.35, Math.sin(u * PI) * 0.22, (v - 0.5) * 2 * w]; }, 12, 4, C.leaf));
    g.ball(-0.95, 3.0, 1.35, 0.2, 0.42, 0.12, shade(C.white, 0.98), 12, 8);
  },
};
const parkArch: TownModel = {
  solid: SIDES.map((s): Solid => ({ at: [s * 3.4, 0], half: [1.4, 1.3], high: 8.6 })),
  build: (g) => {
    const c = of('ashlar', rgb(LOOK.rich ? '#E8DAC2' : '#F6EBDA'));
    for (const s of SIDES) { g.box(s * 3.4, 0, 0, 2.8, 5.4, 2.6, c); g.box(s * 3.4, 0, 0, 3.1, 0.7, 2.9, shade(c, 0.88)); g.box(s * 3.4, 5.0, 0, 3.0, 0.3, 2.8, shade(c, 1.05)); for (const z of SIDES) { g.box(s * 3.4, 1.2, z * 1.32, 1.5, 3.2, 0.06, shade(c, 0.9)); g.with(M4.of(M4.move(s * 3.4, 2.7, z * 1.34), M4.ry(z > 0 ? 0 : PI)), (q) => star(q, 0.5, GOLD)); } }
    const n = 16, r = 2.0, arc = Array.from({ length: n + 1 }, (_, i) => { const a = PI - (i / n) * PI; return [Math.cos(a) * r, 5.0 + Math.sin(a) * r]; });
    for (const z of SIDES) g.add([...arc.map(([x, y]) => [x, y, z * 1.3]), ...arc.map(([x]) => [x, 7.6, z * 1.3])], arc.slice(1).flatMap((_, i) => [[i, i + 1, n + 2 + i], [i, n + 2 + i, n + 1 + i]]), c, true);
    g.add([...arc.map(([x, y]) => [x, y, 1.3]), ...arc.map(([x, y]) => [x, y, -1.3])], arc.slice(1).flatMap((_, i) => [[i, i + 1, n + 2 + i], [i, n + 2 + i, n + 1 + i]]), shade(c, 0.86));
    g.box(0, 7.4, 0, 9.6, 1.1, 2.6, c); g.box(0, 7.2, 0, 9.9, 0.3, 2.9, shade(c, 1.05)); g.box(0, 8.5, 0, 10.1, 0.35, 3.1, shade(c, 1.06)); g.box(0, 6.7, 1.34, 0.7, 0.9, 0.14, GOLD); g.box(0, 6.7, -1.34, 0.7, 0.9, 0.14, GOLD);
  },
};
/** The canopy over the door of her building, with a red carpet. */
const lobbyCanopy: TownModel = {
  solid: SIDES.map((s): Solid => ({ at: [s * 1.35, 2.1], r: 0.1, high: 3 })),
  build: (g) => {
    const green = of('cloth', rgb('#1F7A6B'));
    g.grid((u, v) => [(u - 0.5) * 3.1, 3.05 + Math.sin(u * PI) * 0.55, v * 2.4], 14, 4, green); for (const z of [0.02, 2.4]) g.grid((u, v) => [(u - 0.5) * 3.1, 3.05 + Math.sin(u * PI) * 0.55 * v, z], 14, 2, shade(green, 0.86)); g.box(0, 2.86, 2.4, 3.1, 0.2, 0.04, GOLD); for (const s of SIDES) { g.box(s * 1.55, 2.86, 1.2, 0.04, 0.2, 2.4, GOLD); g.cyl(s * 1.35, 0, 2.1, 0.05, 2.95, GOLD, 0.05, 10); g.cyl(s * 1.35, 0, 2.1, 0.12, 0.1, GOLD, 0.1, 12); }
    g.box(0, 0, 1.4, 1.7, 0.03, 2.8, of('velvet', rgb('#C22F56'))); for (const s of SIDES) g.box(s * 0.8, 0.03, 1.4, 0.06, 0.01, 2.8, GOLD);
    for (const s of SIDES) { g.box(s * 2.4, 0, 0.55, 0.8, 0.7, 0.8, WHITE); for (const [y, r] of [[1.1, 0.44], [1.6, 0.32], [1.98, 0.2]]) g.ball(s * 2.4, y, 0.55, r, r, r, C.leaf, 14, 10); }
  },
};
const cityLamp: TownModel = {
  solid: post(0.13, 4),
  build: (g) => { if (LOOK.rich) { richLamp(g); return; } g.cyl(0, 0, 0, 0.2, 0.3, GREEN, 0.12, 12); g.cyl(0, 0.25, 0, 0.06, 3.3, GREEN, 0.05, 10); for (const s of SIDES) { g.tube((t) => [s * Math.sin(t * PI * 0.5) * 0.42, 3.45 + Math.sin(t * PI) * 0.12, 0], 0.028, GREEN, 8, 6); g.ball(s * 0.42, 3.66, 0, 0.17, 0.2, 0.17, lit(rgb('#FFF6DC'), 0.3), 14, 10); g.cyl(s * 0.42, 3.84, 0, 0.12, 0.09, GREEN, 0.02, 10); } g.ball(0, 3.62, 0, 0.08, 0.1, 0.08, GOLD, 10, 7); },
};
const trafficLight: TownModel = {
  solid: post(0.12, 4),
  build: (g) => { g.cyl(0, 0, 0, 0.18, 0.25, DARK, 0.12, 12); g.cyl(0, 0.2, 0, 0.07, 3.5, DARK, 0.06, 10); g.box(0, 2.75, 0.2, 0.34, 1.0, 0.28, C.yolk); [[3.5, '#E8413C', 0.05], [3.22, '#F4B63A', 0.02], [2.94, '#3FBF6A', 0.45]].forEach(([y, c, glow]) => { g.ball(0, y as number, 0.33, 0.1, 0.1, 0.05, lit(rgb(c as string), glow as number), 12, 8); g.box(0, (y as number) + 0.09, 0.38, 0.22, 0.03, 0.12, DARK); }); g.box(-0.02, 2.1, 0.14, 0.3, 0.3, 0.14, DARK); g.box(-0.02, 2.16, 0.215, 0.16, 0.18, 0.01, lit(C.white, 0.4)); },
};
const hydrant: TownModel = { solid: post(0.2), build: (g) => { const c = C.red; g.cyl(0, 0, 0, 0.17, 0.08, c, 0.17, 14); g.cyl(0, 0.06, 0, 0.12, 0.5, c, 0.115, 14); g.cyl(0, 0.52, 0, 0.16, 0.05, c, 0.16, 14); g.ball(0, 0.58, 0, 0.13, 0.12, 0.13, c, 14, 9); g.cyl(0, 0.68, 0, 0.03, 0.06, c, 0.03, 7); for (const s of SIDES) g.with(M4.of(M4.move(s * 0.1, 0.42, 0), M4.rz((-s * PI) / 2)), (q) => { q.cyl(0, 0, 0, 0.05, 0.08, c, 0.05, 10); q.cyl(0, 0.07, 0, 0.065, 0.03, C.silver, 0.06, 10); }); g.with(M4.of(M4.move(0, 0.38, 0.1), M4.rx(PI / 2)), (q) => { q.cyl(0, 0, 0, 0.065, 0.08, c, 0.065, 12); q.cyl(0, 0.07, 0, 0.08, 0.03, C.silver, 0.075, 12); }); } };
const postBox: TownModel = { solid: box(0.75, 0.6, 1.3), build: (g) => { const c = of('gloss', rgb('#3467B8')); for (const x of SIDES) for (const z of SIDES) g.box(x * 0.28, 0, z * 0.22, 0.08, 0.2, 0.08, DARK); g.box(0, 0.16, 0, 0.72, 0.8, 0.58, c); g.with(M4.of(M4.move(-0.36, 0.96, 0), M4.rz(-PI / 2)), (q) => q.cyl(0, 0, 0, 0.29, 0.72, c, 0.29, 20)); g.box(0, 1.0, 0.27, 0.5, 0.05, 0.05, DARK); g.box(0, 0.5, 0.3, 0.42, 0.24, 0.01, C.white); g.box(0, 0.6, 0.306, 0.34, 0.05, 0.01, C.red); } };
const trashCan: TownModel = { solid: post(0.3), build: (g) => { const c = of('metal', rgb('#4B8F6B')); g.cyl(0, 0.06, 0, 0.23, 0.66, shade(c, 0.6), 0.29, 16); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; g.tube((t) => [Math.cos(a) * (0.245 + t * 0.06), 0.03 + t * 0.72, Math.sin(a) * (0.245 + t * 0.06)], 0.014, c, 2, 5); } for (const [y, r] of [[0.04, 0.25], [0.4, 0.28], [0.75, 0.31]]) g.tube((t) => [Math.cos(t * PI * 2) * r, y, Math.sin(t * PI * 2) * r], 0.02, c, 20, 6); } };
const newsstand: TownModel = {
  solid: box(2.9, 1.7, 2.6),
  build: (g) => {
    const c = of('paint', rgb('#2E7D74')); g.box(0, 0, -0.15, 2.8, 2.4, 1.3, c); g.box(0, 2.4, 0, 3.2, 0.14, 1.9, shade(c, 0.7)); g.box(0, 2.54, 0, 2.9, 0.12, 1.6, c); g.box(0, 0.95, 0.52, 2.4, 1.2, 0.05, WARM); g.box(0, 0.85, 0.6, 2.7, 0.08, 0.5, C.wood);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) g.with(M4.of(M4.move(-1.05 + i * 0.35, r ? 0.94 : 0.2, r ? 0.68 : 0.66), M4.rx(-0.35)), (q) => { const k = MAGAZINES[(i * 3 + r) % MAGAZINES.length]; q.box(0, 0, 0, 0.27, 0.36, 0.02, k); q.box(0, 0.24, 0.012, 0.2, 0.07, 0.01, C.white); q.ball(0, 0.12, 0.014, 0.07, 0.07, 0.01, shade(k, 1.25), 9, 6); });
    g.box(0, 0, 0.5, 2.6, 0.16, 0.5, shade(c, 0.7)); g.with(M4.move(0, 0, 0.5), (q) => awning(q, 0, 2.42, 2.9, 0.75, (i) => (i % 2 ? WHITE : c), 9));
  },
};
const MAGAZINES = ['#E8536A', '#FFC83D', '#6CB9EC', '#9A66D0', '#8CCB5E', '#F487B0'].map(rgb);
/** A little wooden stand with rows of folded maps, and a big red map pin on top. */
const mapStand: TownModel = {
  solid: box(1.6, 0.9, 1.5),
  build: (g) => {
    if (LOOK.rich) { richMapStand(g); return; }
    const wood = rgb('#C98B52'), low = shade(wood, 0.8), red = rgb('#E03A2E'), papers = ['#8CCB5E', '#6CB9EC', '#F6D58A', '#F487B0'].map(rgb);
    g.box(0, 0, 0, 1.4, 0.86, 0.7, wood); g.box(0, 0, 0, 1.46, 0.1, 0.76, low); g.box(0, 0.86, 0, 1.6, 0.07, 0.9, low);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) g.with(M4.of(M4.move(-0.6 + i * 0.24, 0.94 + r * 0.14, 0.24 - r * 0.24), M4.rx(-0.4)), (q) => { q.box(0, 0, 0, 0.18, 0.27, 0.03, papers[(i + r) % 4]); q.box(0, 0.15, 0.017, 0.13, 0.06, 0.008, WHITE); });
    for (const s of SIDES) g.cyl(s * 0.68, 0.9, -0.32, 0.035, 1.25, low, 0.035, 8);
    g.box(0, 2.0, -0.32, 1.5, 0.12, 0.1, low); g.with(M4.move(0, 0, -0.3), (q) => awning(q, 0, 2.12, 1.6, 0.8, (i) => (i % 2 ? WHITE : red), 7));
    g.cyl(0, 2.12, -0.32, 0.005, 0.34, red, 0.16, 16); g.ball(0, 2.58, -0.32, 0.22, 0.22, 0.22, red, 18, 12); for (const s of SIDES) g.ball(0, 2.58, -0.32 + s * 0.19, 0.09, 0.09, 0.05, WHITE, 12, 8);
  },
};
/** Pretzels and hot dogs under a striped umbrella. */
const snackCart: TownModel = {
  solid: box(2.1, 1.2, 1.4),
  build: (g) => {
    const steel = of('steel', rgb('#DCE3EA')); for (const x of [-0.65, 0.65]) wheel(g, x, 0.5, 0.26); g.box(0, 0.3, 0, 2, 0.75, 1.0, steel); g.box(0, 0.42, 0.51, 1.7, 0.5, 0.02, C.red); g.box(0, 1.05, 0, 2.1, 0.06, 1.1, C.silver); g.box(-0.45, 1.1, -0.1, 0.9, 0.42, 0.6, SHINE); g.box(-0.45, 1.52, -0.1, 0.96, 0.05, 0.66, C.silver);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) g.with(M4.of(M4.move(-0.72 + i * 0.27, 1.2 + k * 0.17, 0.22), M4.rx(-0.3)), (q) => q.tube((t) => { const a = t * PI * 2; return [Math.sin(a) * 0.085 * (1 + 0.35 * Math.cos(a * 2)), Math.cos(a) * 0.065, 0]; }, 0.02, rgb('#B4682F'), 18, 6));
    for (let i = 0; i < 4; i++) g.with(M4.of(M4.move(0.3 + i * 0.17, 1.16, 0.12), M4.rx(PI / 2)), (q) => { q.ball(0, 0, 0, 0.06, 0.17, 0.05, rgb('#EDBB6E'), 10, 8); q.ball(0, 0, -0.035, 0.033, 0.18, 0.03, rgb('#C9493A'), 9, 7); });
    for (const [x, c] of [[0.35, C.red], [0.5, C.yolk]] as [number, Rgb][]) { g.cyl(x, 1.1, -0.3, 0.045, 0.2, c, 0.045, 10); g.cyl(x, 1.3, -0.3, 0.03, 0.08, c, 0.005, 8); }
    g.cyl(0.15, 1.1, -0.2, 0.03, 1.35, C.silver, 0.03, 8); for (let i = 0; i < 10; i++) { const a0 = (i / 10) * PI * 2, a1 = ((i + 1) / 10) * PI * 2; g.add([[0.15, 2.75, -0.2], [0.15 + Math.cos(a0) * 1.35, 2.28, -0.2 + Math.sin(a0) * 1.35], [0.15 + Math.cos(a1) * 1.35, 2.28, -0.2 + Math.sin(a1) * 1.35]], [[0, 1, 2]], of('cloth', i % 2 ? WHITE : rgb('#F2B53C')), true); } g.ball(0.15, 2.78, -0.2, 0.06, 0.06, 0.06, C.red, 10, 7);
  },
};
const planter: TownModel = { solid: box(2.4, 0.9, 0.8), build: (g) => { g.box(0, 0, 0, 2.4, 0.55, 0.9, CONCRETE); g.box(0, 0.5, 0, 2.5, 0.1, 1.0, shade(CONCRETE, 1.1)); for (let i = 0; i < 9; i++) { const x = -1.0 + i * 0.25, z = (i % 2) * 0.24 - 0.12; g.ball(x, 0.68, z, 0.22, 0.2, 0.24, i % 2 ? C.leaf : C.lime, 9, 6); g.ball(x, 0.9, z + 0.06, 0.09, 0.07, 0.09, BLOOMS[i % BLOOMS.length], 8, 5); } } };
const BLOOMS = ['#F58FB0', '#FFC83D', '#FFFFFF', '#E8536A'].map((c) => of('petal', rgb(c)));
const cafeTable = (color: string): TownModel => ({
  solid: post(1.0, 1),
  build: (g) => {
    const c = rgb(color); g.cyl(0, 0, 0, 0.24, 0.04, DARK, 0.22, 16); g.cyl(0, 0, 0, 0.035, 2.5, DARK, 0.03, 8); g.cyl(0, 0.7, 0, 0.44, 0.04, WHITE, 0.44, 24);
    for (let i = 0; i < 8; i++) { const a0 = (i / 8) * PI * 2, a1 = ((i + 1) / 8) * PI * 2, e = 1.3; g.add([[0, 2.72, 0], [Math.cos(a0) * e, 2.22, Math.sin(a0) * e], [Math.cos(a1) * e, 2.22, Math.sin(a1) * e], [Math.cos(a1) * e, 2.08, Math.sin(a1) * e], [Math.cos(a0) * e, 2.08, Math.sin(a0) * e]], [[0, 1, 2], [1, 4, 3], [1, 3, 2]], of('cloth', i % 2 ? WHITE : c), true); }
    for (const a of [0.4, 2.5, 4.6]) g.with(M4.of(M4.ry(a), M4.move(0, 0, 0.78)), (q) => { q.cyl(0, 0.43, 0, 0.2, 0.05, c, 0.2, 16); q.tube((t) => [Math.sin((t - 0.5) * 2.4) * 0.2, 0.62 + Math.cos((t - 0.5) * 3) * 0.22, Math.cos((t - 0.5) * 2.4) * 0.2], 0.022, c, 12, 6); for (const [x, z] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) q.cyl(x, 0, z, 0.017, 0.44, c, 0.017, 6); });
    g.cyl(0.18, 0.74, 0.1, 0.04, 0.08, C.white, 0.05, 10); g.cyl(-0.16, 0.74, -0.12, 0.04, 0.12, C.orange, 0.05, 10);
  },
});
const ironFence: TownModel = { solid: box(4, 0.2, 1), build: (g) => { for (const y of [0.18, 0.86]) g.box(0, y, 0, 4, 0.05, 0.05, DARK); for (let i = 0; i <= 16; i++) { const x = -2 + i * 0.25; g.cyl(x, 0, 0, 0.018, 1.0, DARK, 0.018, 5); g.ball(x, 1.04, 0, 0.035, 0.05, 0.035, GOLD, 6, 5); } } };
const busStop: TownModel = { solid: post(0.1, 3), build: (g) => { g.cyl(0, 0, 0, 0.16, 0.06, DARK, 0.14, 12); g.cyl(0, 0.05, 0, 0.045, 2.7, C.silver, 0.045, 9); g.with(M4.of(M4.move(0, 2.45, 0.06), M4.rx(PI / 2)), (q) => { q.cyl(0, 0, 0, 0.36, 0.05, rgb('#2E63B8'), 0.36, 26); q.cyl(0, 0.045, 0, 0.29, 0.02, C.white, 0.29, 26); }); g.box(0, 2.38, 0.145, 0.34, 0.2, 0.02, rgb('#DE3B3A')); g.box(0, 2.48, 0.158, 0.28, 0.07, 0.01, SHINE); for (const x of [-0.1, 0.1]) g.ball(x, 2.37, 0.15, 0.04, 0.04, 0.02, DARK, 9, 6); } };

// ---------- the railway over the end of the streets ----------
const STEEL = of('metal', rgb('#5F8C86'));
const railPost: TownModel = { solid: SIDES.map((s): Solid => ({ at: [s * 1.9, 0], half: [0.3, 0.3], high: 6 })), build: (g) => { for (const s of SIDES) { g.box(s * 1.9, 0, 0, 0.7, 0.5, 0.7, CONCRETE); g.box(s * 1.9, 0.5, 0, 0.4, 5.6, 0.4, STEEL); for (const k of SIDES) g.tube((t) => [s * 1.9, 5.0 + t * 1.1, k * (0.2 + t * 1.2)], 0.08, STEEL, 4, 6); g.tube((t) => [s * (1.7 - t * 1.1), 5.0 + t * 1.1, 0], 0.08, STEEL, 4, 6); } g.box(0, 6.05, 0, 5, 0.4, 0.5, STEEL); } };
/** 300 meters of track on girders, running along z. */
const railDeck: TownModel = {
  build: (g) => {
    const long = 300; for (const s of SIDES) { g.box(s * 2.2, 6.4, 0, 0.3, 1.0, long, STEEL); g.box(s * 2.2, 7.4, 0, 0.5, 0.1, long, shade(STEEL, 1.15)); g.box(s * 0.75, 7.0, 0, 0.12, 0.16, long, C.silver); g.box(s * 2.45, 8.2, 0, 0.06, 0.06, long, STEEL); }
    g.box(0, 6.5, 0, 4.3, 0.2, long, C.dark); for (let i = 0; i < long / 4; i++) for (const s of SIDES) { g.box(s * 2.38, 6.4, -long / 2 + 2 + i * 4, 0.12, 1.0, 0.3, shade(STEEL, 0.85)); g.box(s * 2.45, 7.4, -long / 2 + 2 + i * 4, 0.06, 0.85, 0.06, STEEL); }
  },
};

/** One pigeon. Its wings are drawn apart, because they flap. */
export const pigeon = (g: MeshBuilder): void => {
  const gray = of('fur', rgb('#9AA3BC')), neck = of('fur', rgb('#5FA08F'));
  g.ball(0, 0.14, -0.01, 0.075, 0.075, 0.12, gray, 14, 10); g.ball(0, 0.21, 0.07, 0.05, 0.07, 0.05, neck, 12, 8); g.ball(0, 0.275, 0.085, 0.046, 0.044, 0.05, gray, 12, 8); g.with(M4.of(M4.move(0, 0.27, 0.13), M4.rx(PI / 2)), (q) => q.cyl(0, 0, 0, 0.013, 0.04, DARK, 0.002, 7));
  for (const s of SIDES) { g.ball(s * 0.04, 0.285, 0.105, 0.01, 0.011, 0.008, C.orange, 7, 5); g.cyl(s * 0.03, 0, 0.0, 0.007, 0.08, C.red, 0.007, 5); } g.ball(0, 0.15, -0.15, 0.04, 0.015, 0.08, shade(gray, 0.75), 9, 6);
};
/** It lies along +x from the shoulder. */
export const pigeonWing = (g: MeshBuilder): void => { g.ball(0.1, 0, -0.02, 0.12, 0.014, 0.07, rgb('#8A93AE'), 10, 6); g.ball(0.17, -0.002, -0.05, 0.07, 0.01, 0.055, rgb('#5E6580'), 9, 5); };

export const CITY_MODELS = {
  taxi: car('#FFC62E', true), carRed: car('#E2504A'), carBlue: car('#5AA0DE'), carMint: car('#74C9A8'), carWhite: car('#F6F1F4'),
  doubleDecker: { solid: box(BUS.wide, BUS.long, 3.2), build: doubleDecker },
  brownstoneRed: brownstone('#B4604C', '#2F7D6B'), brownstoneBrown: brownstone('#97654C', '#C23B3B'), brownstoneCream: brownstone('#D9B48C', '#4B6CB0'), brownstoneRose: brownstone('#C27B78', '#5B3A8E'),
  theatre, library, fashionHouse, rink, zamboniPad, standLong, standShort, goldenSkater, bigApple, parkArch, lobbyCanopy, cityLamp, trafficLight, hydrant, postBox, trashCan, newsstand, mapStand, snackCart, planter, ironFence, busStop, railPost, railDeck,
  cafeTableRed: cafeTable('#E8536A'), cafeTableBlue: cafeTable('#4F92D6'), cafeTableYellow: cafeTable('#F2B53C'),
  flagSun: flag(['#FFC83D', '#FF9A2B']), flagSea: flag(['#6CB9EC', '#FFFFFF', '#3E7FC4']), flagLeaf: flag(['#8CCB5E', '#FFFFFF', '#3E9A5B']), flagRose: flag(['#F487B0', '#E8536A']), flagPlum: flag(['#9A66D0', '#FFFFFF']),
} satisfies Record<string, TownModel>;

