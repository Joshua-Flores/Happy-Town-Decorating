import { M4, type Vec3 } from '../engine/math';
import type { MeshBuilder } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { around, disc, hoop, legs, plate, ring, rnd, soft, STAR, TAU } from './bits';
import { build, C, lit, PI, rgb, shade } from './palette';

// What stands in the library. Fronts face +z, feet at y = 0.
const SIDES = [-1, 1], OAK = of('wood', rgb('#A9693F')), DARK = of('wood', rgb('#7E4A2E')), BRASS = of('metal', rgb('#D9A63E')), PAPER = rgb('#FFF6E4'), GLOW = lit(of('glass', rgb('#FFE9A8')), 0.6);
const SPINES = ['#C94F4F', '#3E7CB8', '#E0A93A', '#4E9A68', '#8459B0', '#DD7A4A', '#2F8F94', '#E58AAE', '#6B4A8C', '#F2E2C0', '#4A5E9E', '#A93E5C'].map((c) => of('cloth', rgb(c)));

/** How big a book on a rack is. At home they are smaller. */
export const RACK_BOOK = { wide: 0.43, high: 0.58, deep: 0.045 };
/** A row of books seen from their backs, from x to x + wide. `seed` decides which ones. */
function row(g: MeshBuilder, x: number, y: number, z: number, wide: number, high: number, deep: number, seed: number): void {
  let at = x + 0.01;
  for (let i = 0; at < x + wide - 0.05; i++) {
    const n = seed + i * 1.37, w = 0.035 + rnd(n) * 0.04, h = high * (0.7 + rnd(n + 50) * 0.26), c = SPINES[Math.floor(rnd(n + 90) * SPINES.length)];
    if (at + w > x + wide) break;
    if (rnd(n + 7) < 0.045) { at += 0.06 + rnd(n) * 0.08; continue; } // somebody is reading this one
    g.box(at + w / 2, y, z - rnd(n + 3) * 0.03, w - 0.004, h, deep, c);
    if (w > 0.05) for (const k of [0.16, 0.8]) g.box(at + w / 2, y + h * k, z - rnd(n + 3) * 0.03 + 0.002, w - 0.002, 0.014, deep, shade(c, 1.35));
    at += w;
  }
}
/** 2 m wide and 3.3 m high. */
const bookcase = (seed: number) => (g: MeshBuilder): void => {
  const high = 3.3, deep = 0.42, rows = 8, base = 0.16, step = (high - base - 0.12) / rows;
  g.box(0, 0, -deep / 2 + 0.02, 2, high, 0.04, shade(DARK, 0.8));
  for (const x of [-0.97, 0, 0.97]) g.box(x, 0, 0, 0.06, high, deep, OAK);
  g.box(0, 0, 0.01, 2.0, base, deep + 0.02, DARK);
  for (let i = 0; i <= rows; i++) g.box(0, base + i * step - 0.02, 0, 1.96, 0.04, deep - 0.02, OAK);
  for (let i = 0; i < rows; i++) for (const s of SIDES) row(g, s < 0 ? -0.94 : 0.03, base + i * step + 0.02, -0.03, 0.91, step - 0.06, 0.26, seed * 100 + i * 31 + (s > 0 ? 400 : 0));
  g.box(0, high, 0.02, 2.0, 0.09, deep + 0.06, OAK); g.box(0, high + 0.09, 0.03, 2.0, 0.06, deep + 0.1, shade(OAK, 1.15));
};
/** Green glass over a warm light, on a brass foot. */
const lamp = (g: MeshBuilder, x: number, y: number, z: number): void => void g.with(M4.move(x, y, z), (q) => {
  q.cyl(0, 0, 0, 0.085, 0.025, BRASS, 0.07, 18); q.cyl(0, 0.02, 0, 0.013, 0.33, BRASS, 0.013, 10);
  q.with(M4.move(0, 0.34, 0), (p) => { p.grid((u, v) => { const a = (v - 0.5) * PI * 0.98, r = 0.075; return [(u - 0.5) * 0.34, Math.cos(a) * r, Math.sin(a) * r * 1.15]; }, 10, 10, lit(of('glass', rgb('#3FA274')), 0.28)); for (const s of SIDES) p.ball(s * 0.17, 0.02, 0, 0.012, 0.055, 0.075, rgb('#2F7E5A'), 10, 8); p.box(0, 0.005, 0, 0.3, 0.02, 0.05, GLOW); });
});

export const LIBRARY_THINGS = {
  caseA: bookcase(1),
  caseB: bookcase(2),
  caseC: bookcase(3),
  /** Books stand on its ledge. Under it is more to read. */
  rack: (g) => {
    g.box(0, 0, 0, 2.8, 0.1, 0.56, DARK); for (const s of SIDES) g.box(s * 1.38, 0, 0, 0.06, 1.62, 0.5, OAK); g.box(0, 0.1, -0.13, 2.72, 1.52, 0.03, shade(OAK, 0.82));
    // More books on the back of it.
    g.with(M4.ry(PI), (q) => { [0.1, 0.51, 0.92, 1.3].forEach((y, i) => { if (i) q.box(0, y - 0.04, 0.19, 2.72, 0.04, 0.11, OAK); row(q, -1.33, y, i < 3 ? 0.18 : 0.21, 2.66, i < 3 ? 0.33 : 0.27, i < 3 ? 0.1 : 0.06, 600 + i * 41); }); });
    g.box(0, 0.47, 0.0, 2.72, 0.04, 0.44, OAK); row(g, -1.33, 0.1, 0.05, 2.66, 0.35, 0.24, 777); row(g, -1.33, 0.51, 0.05, 2.66, 0.34, 0.24, 888);
    g.box(0, 0.87, 0.03, 2.8, 0.05, 0.52, OAK); g.box(0, 0.92, 0.265, 2.8, 0.045, 0.03, BRASS);
    g.with(M4.of(M4.move(0, 0.92, 0.09), M4.rx(-0.3)), (q) => q.box(0, 0, -0.03, 2.72, 0.72, 0.03, shade(OAK, 1.12)));
    g.box(0, 1.62, -0.06, 2.9, 0.36, 0.12, OAK); g.box(0, 1.98, -0.06, 3, 0.06, 0.18, shade(OAK, 1.15));
  },
  frontDesk: (g) => {
    g.box(0, 0, 0, 2.7, 0.96, 0.6, OAK); g.box(0, 0, 0.02, 2.78, 0.12, 0.64, DARK); g.box(0, 0.96, 0.02, 2.96, 0.06, 0.78, shade(OAK, 1.2));
    for (const x of [-0.98, 0, 0.98]) { g.box(x, 0.22, 0.305, 0.84, 0.62, 0.012, shade(OAK, 0.82)); g.box(x, 0.27, 0.313, 0.74, 0.52, 0.012, shade(OAK, 1.1)); }
    g.with(M4.move(0, 0.53, 0.326), (q) => plate(q, STAR, 0.15, 0.02, BRASS));
    lamp(g, -1.15, 1.02, 0.05);
    // A pile of books, a stamp and a little bell.
    ['#3E7CB8', '#E0A93A', '#C94F4F'].forEach((c, i) => g.with(M4.of(M4.move(0.95, 1.02 + i * 0.06, 0.02), M4.ry(0.2 - i * 0.25)), (q) => { q.box(0, 0, 0, 0.34, 0.055, 0.25, rgb(c)); q.box(0.008, 0.009, 0.005, 0.334, 0.037, 0.246, PAPER); }));
    g.cyl(-0.55, 1.02, 0.12, 0.035, 0.03, DARK, 0.035, 12); g.cyl(-0.55, 1.05, 0.12, 0.012, 0.06, DARK, 0.012, 8); g.ball(-0.55, 1.125, 0.12, 0.028, 0.024, 0.028, OAK, 12, 8);
    g.cyl(0.5, 1.02, 0.18, 0.055, 0.014, DARK, 0.055, 16); g.lathe([[0.001, 0.07], [0.03, 0.062], [0.048, 0.03], [0.05, 0.014]], BRASS, 18); 
    g.with(M4.move(0.5, 1.03, 0.18), (q) => { q.ball(0, 0.015, 0, 0.048, 0.042, 0.048, BRASS, 16, 10); q.ball(0, 0.062, 0, 0.01, 0.01, 0.01, BRASS, 8, 6); });
  },
  /** Books go in through the slot. Its sign says so. */
  returnsBox: (g) => {
    const c = rgb('#2F8F94'); soft(g, 0, 0, 0, 0.84, 1.12, 0.62, c, 9); g.box(0, 0, 0, 0.8, 0.1, 0.6, shade(c, 0.7)); g.box(0, 0.76, 0.3, 0.64, 0.13, 0.03, rgb('#1E3E50')); g.box(0, 0.89, 0.32, 0.7, 0.03, 0.07, BRASS); g.box(0, 0.74, 0.32, 0.7, 0.03, 0.07, BRASS);
    // One that is just going in.
    g.with(M4.of(M4.move(0.06, 0.79, 0.36), M4.ry(0.12)), (q) => { q.box(0, 0, 0, 0.36, 0.055, 0.26, rgb('#DD7A4A')); q.box(0, 0.01, 0.006, 0.34, 0.036, 0.262, PAPER); });
  },
  bookCart: (g) => {
    for (const s of SIDES) { g.box(s * 0.44, 0.1, 0, 0.04, 0.86, 0.42, OAK); for (const z of [-0.15, 0.15]) disc(g, s * 0.4, 0.06, z - 0.02, 0.06, 0.04, DARK, 16); }
    for (const [y, seed] of [[0.18, 5], [0.57, 9]]) { g.box(0, y, 0, 0.86, 0.03, 0.4, shade(OAK, 1.1)); row(g, -0.41, y + 0.03, 0.02, 0.74, 0.3, 0.22, seed * 61); }
  },
  /** Two green lamps stand on it, and somebody left a book open. */
  readingTable: (g) => {
    legs(g, 2.1, 0.8, 0.7, DARK, 0.05); g.box(0, 0.62, 0, 2.2, 0.08, 0.9, OAK); soft(g, 0, 0.69, 0, 2.36, 0.06, 1.06, shade(OAK, 1.18), 12);
    for (const s of SIDES) lamp(g, s * 0.62 + 0.22, 0.75, 0);
    g.with(M4.of(M4.move(-0.1, 0.752, 0.3), M4.ry(-0.14)), (q) => { for (const s of SIDES) q.with(M4.rz(s * 0.07), (p) => { p.box(s * 0.11, 0, 0, 0.22, 0.014, 0.3, PAPER); for (let i = 0; i < 6; i++) p.box(s * 0.11, 0.014, -0.1 + i * 0.04, 0.16 - (i % 3) * 0.02, 0.002, 0.009, rgb('#9A8FA8')); }); });
  },
  /** Hangs from the ceiling, with its light at LAMP_LOW. */
  ringLamp: (g) => {
    g.cyl(0, -0.05, 0, 0.16, 0.05, BRASS, 0.12, 18); g.cyl(0, -1.25, 0, 0.018, 1.22, BRASS, 0.018, 8); g.ball(0, -1.28, 0, 0.07, 0.07, 0.07, BRASS, 14, 10);
    ring(g, 0.72, -1.55, 0.032, BRASS, 40);
    around(4, (x, z) => g.tube((t) => [x * 0.72 * t, -1.28 - t * 0.27, z * 0.72 * t], 0.012, BRASS, 4, 6));
    around(8, (x, z) => { g.cyl(x * 0.72, -1.56, z * 0.72, 0.045, 0.04, BRASS, 0.05, 12); g.ball(x * 0.72, -1.45, z * 0.72, 0.085, 0.09, 0.085, GLOW, 14, 10); });
  },
  bigClock: (g) => {
    disc(g, 0, 0.55, 0.0, 0.58, 0.08, OAK, 44); disc(g, 0, 0.55, 0.06, 0.5, 0.03, PAPER, 40); hoop(g, 0, 0.55, 0.09, 0.5, 0.025, BRASS, 44);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.with(M4.of(M4.move(Math.sin(a) * 0.42, 0.55 + Math.cos(a) * 0.42, 0.09), M4.rz(-a)), (q) => q.box(0, -0.03, 0, i % 3 ? 0.014 : 0.03, 0.06, 0.008, C.ink)); }
    for (const [a, long, w] of [[1.2, 0.24, 0.032], [-0.9, 0.36, 0.022]]) g.with(M4.of(M4.move(0, 0.55, 0.1), M4.rz(-a)), (q) => q.box(0, -0.03, 0, w, long, 0.01, C.ink));
    g.ball(0, 0.55, 0.11, 0.03, 0.03, 0.015, BRASS, 12, 8);
  },
  /** Leans against a bookcase behind it. */
  ladder: (g) => g.with(M4.of(M4.move(0, 0, 0.62), M4.rx(-0.2)), (q) => { for (const s of SIDES) q.box(s * 0.22, 0, 0, 0.045, 3.1, 0.07, shade(OAK, 1.2)); for (let i = 1; i < 10; i++) q.box(0, i * 0.31, 0, 0.42, 0.03, 0.09, shade(OAK, 1.05)); }),
} satisfies Record<string, (g: MeshBuilder) => void>;
export type LibraryThingId = keyof typeof LIBRARY_THINGS;
export const libraryThing = (id: LibraryThingId): MeshBuilder => build(LIBRARY_THINGS[id]);
/** How much floor each takes: how wide and how deep. Without it she walks under or past it. */
export const TAKES: Partial<Record<LibraryThingId, [number, number]>> = { caseA: [2, 0.42], caseB: [2, 0.42], caseC: [2, 0.42], rack: [2.9, 0.6], frontDesk: [2.96, 0.78], returnsBox: [0.84, 0.62], bookCart: [0.92, 0.44], readingTable: [2.36, 1.06], ladder: [0.5, 0.66] };
/** Where they shine: on a table and under a ring of lights. */
export const SHINES: Partial<Record<LibraryThingId, { at: Vec3; color: Vec3; reach: number }[]>> = {
  ringLamp: [{ at: [0, -1.7, 0], color: [0.8, 0.62, 0.38], reach: 6.5 }],
  readingTable: [{ at: [0.22, 1.05, 0.1], color: [0.6, 0.48, 0.28], reach: 2.4 }],
};

/** A book on a rack, without what is on the front of it. The front faces +z, and the spine is on its left. */
export const rackBook = (color: string): MeshBuilder => build((g) => { const { wide: w, high: h, deep: d } = RACK_BOOK, c = rgb(color); g.box(0, 0, 0, w, h, 0.008, c); g.box(0, 0, d, w, h, 0.008, c); g.box(-w / 2 + 0.005, 0, d / 2, 0.012, h, d, shade(c, 0.88)); g.box(0.004, 0.01, d / 2, w - 0.02, h - 0.02, d - 0.008, PAPER); });
