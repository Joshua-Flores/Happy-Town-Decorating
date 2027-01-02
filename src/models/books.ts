import { bookOf, BOOKS, thingOf, type BookId, type BookThingId } from '../data/books';
import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { crescent, disc, hoop, plate, STAR, type Draw } from './bits';
import { C, rgb, shade } from './palette';

// A library book at her house: it stands a little open, so that you see its front. 0.24 m wide and 0.32 m high.
const SIDES = [-1, 1], PAPER = rgb('#FFF6E4'), GOLD = of('metal', rgb('#FFD45E')), WHITE = rgb('#FFF9EE');
/** What is on the front of each, in the middle of a circle that is as wide as 2. */
const FRONTS: Record<BookId, (g: MeshBuilder) => void> = {
  lions: (g) => { disc(g, 0, 0, 0, 0.72, 0.1, rgb('#D89A48')); for (const s of SIDES) disc(g, s * 0.5, 0.55, 0, 0.2, 0.1, rgb('#D89A48'), 14); disc(g, 0, -0.04, 0.1, 0.48, 0.06, rgb('#FFE7C0')); dots(g, 0.17); disc(g, 0, -0.14, 0.17, 0.1, 0.05, C.ink, 12); },
  moon: (g) => crescent(g, 0.12, 0, 0.08, 0.68, GOLD),
  glitz: (g) => { for (const s of SIDES) { disc(g, s * 0.38, 0, 0, 0.34, 0.1, C.ink); hoop(g, s * 0.38, 0, 0.1, 0.34, 0.06, GOLD); } g.box(0, 0.06, 0.05, 0.2, 0.08, 0.08, GOLD); },
  sloth: (g) => { for (const [a, c] of [[0.5, '#8FD07A'], [-0.5, '#BFE8A0']] as const) g.with(M4.of(M4.move(0, -0.5, 0.05), M4.rz(a)), (q) => q.ball(0, 0.62, 0, 0.26, 0.58, 0.06, rgb(c), 16, 10)); },
  penguin: (g) => { disc(g, 0, 0, 0, 0.5, 0.1, GOLD); for (let i = 0; i < 8; i++) g.with(M4.rz((i * Math.PI) / 4), (q) => q.box(0, 0.6, 0.04, 0.1, 0.22, 0.06, GOLD)); },
  fox: (g) => { hoop(g, -0.1, 0.14, 0.06, 0.44, 0.1, GOLD); disc(g, -0.1, 0.14, 0, 0.42, 0.04, rgb('#CDEBF7')); g.with(M4.of(M4.move(0.22, -0.2, 0.05), M4.rz(0.78)), (q) => q.box(0, -0.66, 0, 0.16, 0.6, 0.1, WHITE)); },
  elevator: (g) => plate(g, STAR, 0.78, 0.12, WHITE),
  tiger: (g) => { disc(g, 0, 0, 0, 0.66, 0.1, rgb('#F2913C')); for (const s of SIDES) disc(g, s * 0.5, 0.5, 0, 0.2, 0.1, rgb('#F2913C'), 14); dots(g, 0.24); for (const y of [0.3, 0.44]) g.box(0, y, 0.1, 0.4 - y * 0.3, 0.07, 0.04, C.ink); disc(g, 0, -0.16, 0.1, 0.09, 0.06, C.ink, 12); },
  lantern: (g) => { g.ball(0, 0, 0.06, 0.52, 0.42, 0.1, rgb('#FF9A3C'), 22, 12); for (const y of [0.4, -0.52]) g.box(0, y, 0.05, 0.4, 0.12, 0.1, GOLD); g.box(0, -0.8, 0.05, 0.08, 0.26, 0.06, GOLD); },
  robot: (g) => { g.box(0, -0.46, 0.05, 1.05, 0.86, 0.1, WHITE); g.box(0, -0.32, 0.11, 0.84, 0.5, 0.04, C.ink); for (const s of SIDES) disc(g, s * 0.2, -0.06, 0.12, 0.1, 0.05, rgb('#8FE6F2'), 14); g.box(0, 0.4, 0.05, 0.06, 0.24, 0.06, WHITE); disc(g, 0, 0.7, 0, 0.1, 0.1, GOLD, 14); },
};
function dots(g: MeshBuilder, x: number): void { for (const s of SIDES) disc(g, s * x, 0.1, 0.13, 0.07, 0.06, C.ink, 12); }

const book = (id: BookId): Draw => (g) => {
  const c: Rgb = rgb(bookOf(id).color), w = 0.225, h = 0.31, open = 0.34, x = -w / 2, z = 0.035;
  const side = (turn: number, fn: (q: MeshBuilder) => void) => g.with(M4.of(M4.move(x, 0, z), M4.ry(turn)), fn);
  side(0.1, (q) => {
    q.box(w / 2, 0, 0, w, h, 0.008, c); q.box(w / 2 - 0.004, 0.006, -0.012, w - 0.014, h - 0.012, 0.016, PAPER);
    for (const y of [0.014, h - 0.02]) q.box(w / 2, y, 0.004, w - 0.024, 0.006, 0.004, GOLD);
    q.with(M4.of(M4.move(w / 2, h * 0.52, 0.004), M4.scale(0.082)), FRONTS[id]);
  });
  side(0.1 + open, (q) => { q.box(w / 2, 0, -0.012, w, h, 0.008, c); q.box(w / 2 - 0.004, 0.006, 0, w - 0.014, h - 0.012, 0.016, PAPER); });
  g.cyl(x, 0, z - 0.005, 0.011, h, shade(c, 0.85), 0.011, 10);
};

export const BOOK_MODELS = Object.fromEntries(BOOKS.map((b) => [thingOf(b.id), book(b.id)])) as Record<BookThingId, Draw>;
