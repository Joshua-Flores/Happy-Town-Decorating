import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { LILAC, MINT, PALE, PINK, plate, ring, SIDES, SKY, soft, TAU, WHITE, WOOD, type Draw } from './bits';
import { of } from '../engine/surfaces';
import { C as COLORS, PI, rgb, shade } from './palette';

/** Their eyes shine, and the rest is fur. */
const C = { ...COLORS, ink: of('gloss', COLORS.ink) };

// ---------- stuffed animals ----------
interface Animal { body: Rgb; belly: Rgb; ears: 'round' | 'long' | 'point' | 'flop' | 'none'; bow?: Rgb }
/** A plushie sitting down, about 0.42 m tall. */
export function plush(g: MeshBuilder, { body, belly, ears, bow }: Animal): void {
  g.ball(0, 0.13, 0, 0.12, 0.13, 0.105, body, 18, 12); g.ball(0, 0.125, 0.045, 0.082, 0.092, 0.072, belly, 14, 10);
  for (const s of SIDES) {
    g.with(M4.of(M4.move(s * 0.09, 0.045, 0.1), M4.ry(s * 0.35)), (q) => { q.ball(0, 0, 0, 0.05, 0.046, 0.085, body, 12, 8); q.ball(0, 0.002, 0.07, 0.034, 0.034, 0.02, belly, 10, 7); });
    g.with(M4.of(M4.move(s * 0.115, 0.17, 0.035), M4.rz(s * 0.7)), (q) => q.ball(0, -0.025, 0, 0.036, 0.075, 0.038, body, 10, 8));
  }
  g.ball(0, 0.305, 0.015, 0.118, 0.105, 0.105, body, 20, 14);
  for (const s of SIDES) {
    if (ears === 'round') { g.ball(s * 0.088, 0.39, 0, 0.042, 0.042, 0.026, body, 12, 8); g.ball(s * 0.088, 0.388, 0.014, 0.025, 0.025, 0.018, belly, 10, 7); }
    if (ears === 'long') g.with(M4.of(M4.move(s * 0.045, 0.385, 0), M4.rz(s * -0.16)), (q) => { q.ball(0, 0.055, 0, 0.032, 0.09, 0.022, body, 12, 9); q.ball(0, 0.055, 0.012, 0.017, 0.065, 0.014, belly, 9, 7); });
    if (ears === 'point') g.with(M4.of(M4.move(s * 0.07, 0.375, 0), M4.rz(s * -0.35)), (q) => q.cyl(0, 0, 0, 0.042, 0.08, body, 0.004, 9));
    if (ears === 'flop') g.with(M4.of(M4.move(s * 0.1, 0.375, 0.01), M4.rz(s * 0.35)), (q) => q.ball(0, -0.06, 0, 0.034, 0.08, 0.03, shade(body, 0.8), 12, 9));
    g.ball(s * 0.043, 0.318, 0.111, 0.013, 0.016, 0.009, C.ink, 9, 7); g.ball(s * 0.04, 0.324, 0.119, 0.004, 0.005, 0.003, C.white, 6, 4);
    g.ball(s * 0.072, 0.284, 0.097, 0.019, 0.012, 0.01, PINK, 8, 6);
  }
  g.ball(0, 0.282, 0.112, 0.036, 0.027, 0.02, belly, 12, 8); g.ball(0, 0.294, 0.131, 0.012, 0.009, 0.007, C.ink, 8, 6);
  if (bow) { for (const s of SIDES) g.with(M4.of(M4.move(s * 0.038, 0.212, 0.095), M4.rz(s * 0.3)), (q) => q.ball(0, 0, 0, 0.038, 0.027, 0.016, bow, 10, 7)); g.ball(0, 0.212, 0.103, 0.014, 0.014, 0.012, shade(bow, 0.82), 8, 6); }
}
export const TEDDY: Animal = { body: rgb('#C98F5A'), belly: rgb('#F3D7AE'), ears: 'round', bow: C.red };
export const BUNNY: Animal = { body: rgb('#FBE8EC'), belly: PINK, ears: 'long', bow: LILAC };
const KITTY: Animal = { body: rgb('#9FA6C4'), belly: rgb('#EDEBF5'), ears: 'point', bow: C.yolk };
const PANDA: Animal = { body: rgb('#FFFFFF'), belly: rgb('#4A4058'), ears: 'round', bow: MINT };
/** The same animal in another color. */
const dyed = (a: Animal, c?: Rgb): Animal => (c ? { ...a, body: c } : a);
export const at = (g: MeshBuilder, x: number, y: number, z: number, turn: number, size: number, lean: number, fn: Draw) => g.with(M4.of(M4.move(x, y, z), M4.ry(turn), M4.rz(lean), M4.scale(size)), fn);

const octopus: Draw = (g, c = rgb('#F2879B')) => {
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; g.tube((t) => [Math.cos(a) * (0.05 + t * 0.14), 0.075 - Math.sin(t * PI * 0.9) * 0.035 + (t > 0.75 ? (t - 0.75) * 0.12 : 0), Math.sin(a) * (0.05 + t * 0.14)], (t) => 0.036 - t * 0.017, i % 2 ? c : shade(c, 0.92), 9, 8); }
  g.ball(0, 0.2, 0, 0.13, 0.135, 0.125, c, 20, 14);
  for (const s of SIDES) { g.ball(s * 0.045, 0.19, 0.116, 0.02, 0.026, 0.011, C.ink, 10, 7); g.ball(s * 0.04, 0.2, 0.126, 0.007, 0.008, 0.004, C.white, 6, 4); g.ball(s * 0.083, 0.155, 0.1, 0.02, 0.013, 0.012, rgb('#FFC2CB'), 8, 6); }
  g.tube((t) => { const a = PI * (1.15 + t * 0.7); return [Math.cos(a) * 0.02, 0.166 + Math.sin(a) * 0.014, 0.122]; }, 0.004, C.ink, 7, 5);
};
const unicorn: Draw = (g, c = C.white) => {
  const mane = [rgb('#F59DB6'), rgb('#FFD166'), rgb('#8ED1B2'), rgb('#8CC4EA')];
  g.ball(0, 0.19, -0.03, 0.105, 0.1, 0.16, c, 18, 12);
  for (const s of SIDES) for (const z of [-0.13, 0.07]) { g.cyl(s * 0.06, 0.02, z, 0.034, 0.12, c, 0.036, 9); g.cyl(s * 0.06, 0, z, 0.038, 0.032, LILAC, 0.036, 9); }
  g.with(M4.of(M4.move(0, 0.25, 0.09), M4.rx(0.35)), (q) => q.ball(0, 0.03, 0, 0.06, 0.09, 0.06, c, 12, 9));
  g.ball(0, 0.345, 0.14, 0.078, 0.076, 0.085, c, 16, 11); g.ball(0, 0.322, 0.205, 0.05, 0.042, 0.042, rgb('#FBD3DD'), 12, 8);
  g.with(M4.of(M4.move(0, 0.41, 0.165), M4.rx(0.4)), (q) => q.cyl(0, 0, 0, 0.022, 0.1, C.gold, 0.002, 10));
  for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.05, 0.405, 0.115), M4.rz(s * -0.3)), (q) => q.cyl(0, 0, 0, 0.02, 0.045, c, 0.003, 7)); g.ball(s * 0.055, 0.355, 0.2, 0.012, 0.017, 0.01, C.ink, 8, 6); }
  for (let i = 0; i < 6; i++) g.ball(Math.sin(i * 2) * 0.012, 0.42 - i * 0.036, 0.09 - i * 0.018, 0.034, 0.034, 0.036, mane[i % 4], 9, 7);
  for (let i = 0; i < 4; i++) g.ball(0, 0.22 - i * 0.035, -0.19 - Math.sin(i) * 0.02, 0.03, 0.034, 0.028, mane[i], 9, 7);
};
const penguin: Draw = (g, c = rgb('#4C5C86')) => {
  g.ball(0, 0.185, 0, 0.125, 0.18, 0.11, c, 20, 14); g.ball(0, 0.16, 0.03, 0.095, 0.145, 0.088, C.white, 16, 12); g.ball(0, 0.285, 0.035, 0.088, 0.062, 0.076, C.white, 14, 9);
  for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.122, 0.19, 0), M4.rz(s * 0.4)), (q) => q.ball(0, -0.02, 0, 0.022, 0.082, 0.05, c, 10, 8)); g.ball(s * 0.05, 0.018, 0.05, 0.042, 0.02, 0.06, C.orange, 10, 6); g.ball(s * 0.038, 0.298, 0.106, 0.011, 0.015, 0.008, C.ink, 8, 6); g.ball(s * 0.063, 0.268, 0.097, 0.015, 0.01, 0.008, PINK, 7, 5); }
  g.ball(0, 0.272, 0.118, 0.022, 0.012, 0.022, C.orange, 9, 6);
  ring(g, 0.1, 0.232, 0.02, C.red); g.box(0.05, 0.13, 0.102, 0.036, 0.1, 0.018, C.red);
};
const frog: Draw = (g, c = rgb('#86C766')) => {
  g.ball(0, 0.11, 0, 0.13, 0.11, 0.12, c, 18, 12); g.ball(0, 0.095, 0.045, 0.092, 0.08, 0.082, rgb('#E4F2BE'), 14, 10); g.ball(0, 0.205, 0.02, 0.12, 0.076, 0.1, c, 18, 11);
  for (const s of SIDES) { g.ball(s * 0.066, 0.275, 0.04, 0.042, 0.042, 0.04, c, 12, 8); g.ball(s * 0.066, 0.28, 0.068, 0.026, 0.028, 0.016, C.white, 10, 7); g.ball(s * 0.066, 0.28, 0.081, 0.013, 0.017, 0.007, C.ink, 8, 6); g.ball(s * 0.135, 0.04, 0.03, 0.05, 0.042, 0.08, c, 12, 8); g.ball(s * 0.1, 0.018, 0.13, 0.042, 0.018, 0.034, shade(c, 0.88), 9, 6); g.ball(s * 0.09, 0.19, 0.095, 0.018, 0.011, 0.01, PINK, 7, 5); }
  g.tube((t) => { const a = PI * (1.1 + t * 0.8); return [Math.cos(a) * 0.056, 0.205 + Math.sin(a) * 0.026, 0.118]; }, 0.005, shade(c, 0.45), 10, 5);
};

// Friends made from the same sitting body, with something of their own added.
const friend = (a: Animal, extra: (g: MeshBuilder, c: Rgb) => void = () => {}): Draw => (g, c) => { plush(g, dyed(a, c)); extra(g, c ?? a.body); };
const tail = (g: MeshBuilder, c: Rgb, tip: Rgb, r = 0.05) => { g.tube((t) => [0.08 + t * 0.12, 0.05 + t * t * 0.17, -0.1 - Math.sin(t * PI) * 0.05], (t) => r * (0.5 + Math.sin(t * PI) * 0.7), c, 10, 9); g.ball(0.2, 0.225, -0.1, r * 0.62, r * 0.8, r * 0.62, tip, 10, 7); };
const LION = rgb('#F5C063'), GRAY = rgb('#A9AEC2'), CREAM = rgb('#FFF3DE');
export const kittyPlush: Draw = (g) => plush(g, KITTY);
const kitty = friend(KITTY, (g, c) => { tail(g, c, c, 0.03); for (const s of SIDES) for (const k of [0, 1]) g.tube((t) => [s * (0.05 + t * 0.08), 0.29 - k * 0.018 + t * 0.012 * (1 - k * 2), 0.118 - t * 0.02], 0.003, C.white, 3, 5); });
const puppy = friend({ body: rgb('#E2B27C'), belly: CREAM, ears: 'flop', bow: C.red }, (g, c) => { g.ball(-0.045, 0.325, 0.094, 0.036, 0.04, 0.018, shade(c, 0.72), 12, 8); g.ball(-0.043, 0.318, 0.113, 0.013, 0.016, 0.009, C.ink, 9, 7); g.ball(0, 0.26, 0.128, 0.014, 0.018, 0.007, rgb('#F2788F'), 8, 6); tail(g, c, c, 0.022); });
const pandaPlush = friend(PANDA, (g) => { for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.045, 0.316, 0.098), M4.rz(s * 0.5)), (q) => q.ball(0, 0, 0, 0.027, 0.036, 0.016, PANDA.belly, 12, 8)); g.ball(s * 0.043, 0.32, 0.114, 0.011, 0.014, 0.008, C.ink, 9, 7); g.ball(s * 0.04, 0.326, 0.121, 0.005, 0.006, 0.003, C.white, 6, 4); g.ball(s * 0.088, 0.39, 0, 0.044, 0.044, 0.029, PANDA.belly, 12, 8); } });
const fox = friend({ body: rgb('#F08A4B'), belly: CREAM, ears: 'point' }, (g, c) => { tail(g, c, CREAM, 0.06); for (const s of SIDES) g.ball(s * 0.06, 0.275, 0.075, 0.05, 0.036, 0.04, CREAM, 12, 8); });
const koala = friend({ body: GRAY, belly: rgb('#EDEBF5'), ears: 'none' }, (g, c) => { for (const s of SIDES) { g.ball(s * 0.125, 0.365, 0, 0.066, 0.062, 0.032, c, 14, 9); g.ball(s * 0.127, 0.362, 0.018, 0.043, 0.04, 0.022, rgb('#F7D3DC'), 12, 8); } g.ball(0, 0.302, 0.128, 0.022, 0.032, 0.016, C.ink, 12, 8); });
const elephant = friend({ body: rgb('#9DB4DC'), belly: rgb('#DDE7F8'), ears: 'none' }, (g, c) => { for (const s of SIDES) g.with(M4.of(M4.move(s * 0.155, 0.32, -0.005), M4.ry(s * -0.35)), (q) => { q.ball(0, 0, 0, 0.085, 0.095, 0.02, c, 16, 10); q.ball(0, 0, 0.012, 0.06, 0.07, 0.014, PINK, 14, 9); }); g.tube((t) => [0, 0.295 - Math.sin(t * PI * 0.62) * 0.105, 0.105 + t * 0.12], (t) => 0.032 - t * 0.011, c, 12, 10); });
const pig = friend({ body: rgb('#F7AFC0'), belly: rgb('#FFDCE4'), ears: 'point' }, (g, c) => { g.with(M4.of(M4.move(0, 0.29, 0.11), M4.rx(PI / 2)), (q) => q.cyl(0, 0, 0, 0.042, 0.034, shade(c, 0.9), 0.038, 16)); for (const s of SIDES) g.ball(s * 0.014, 0.291, 0.145, 0.006, 0.011, 0.004, shade(c, 0.55), 7, 5); });
const lion = friend({ body: LION, belly: CREAM, ears: 'none' }, (g, c) => { const mane = c === LION ? rgb('#C9743A') : shade(c, 0.72); for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU; g.ball(Math.cos(a) * 0.118, 0.308 + Math.sin(a) * 0.108, -0.012, 0.042, 0.042, 0.042, mane, 9, 7); } for (const s of SIDES) g.ball(s * 0.08, 0.405, 0.03, 0.03, 0.03, 0.018, c, 10, 7); g.tube((t) => [0.08 + t * 0.12, 0.04 + t * t * 0.16, -0.1], 0.012, c, 8, 7); g.ball(0.2, 0.215, -0.1, 0.028, 0.034, 0.028, mane, 9, 7); });
const mouse = friend({ body: rgb('#C7C2D6'), belly: rgb('#FFE3EA'), ears: 'none', bow: SKY }, (g, c) => { for (const s of SIDES) { g.ball(s * 0.1, 0.405, -0.005, 0.066, 0.066, 0.022, c, 14, 10); g.ball(s * 0.1, 0.405, 0.012, 0.045, 0.045, 0.014, PINK, 12, 8); } g.tube((t) => [0.05 + t * 0.17, 0.03 + Math.sin(t * 5) * 0.018 + t * 0.05, -0.1 - t * 0.02], 0.008, PINK, 12, 6); });
const tiger = friend({ body: rgb('#F59B45'), belly: CREAM, ears: 'round' }, (g, c) => { tail(g, c, C.ink, 0.026); for (const x of [-0.035, 0, 0.035]) g.with(M4.of(M4.move(x, 0.395 - Math.abs(x) * 0.5, 0.062), M4.rx(-0.7)), (q) => q.ball(0, 0, 0, 0.008, 0.028, 0.008, C.ink, 7, 5)); for (const s of SIDES) for (const y of [0.13, 0.17]) g.with(M4.of(M4.move(s * 0.112, y, 0), M4.rz(PI / 2)), (q) => q.ball(0, 0, 0, 0.008, 0.02, 0.05, C.ink, 7, 6)); });
const lamb = friend({ body: rgb('#FFF6EA'), belly: rgb('#F6D9C2'), ears: 'flop' }, (g, c) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; g.ball(Math.cos(a) * 0.055, 0.405 + (i % 2) * 0.012, Math.sin(a) * 0.05 + 0.01, 0.036, 0.032, 0.036, c, 9, 7); } g.ball(0, 0.425, 0.01, 0.045, 0.034, 0.045, c, 10, 7); for (let i = 0; i < 14; i++) { const a = PI * (0.95 + (i % 7) / 6.2); g.ball(Math.cos(a) * 0.105, 0.09 + Math.floor(i / 7) * 0.075, Math.sin(a) * 0.092, 0.036, 0.036, 0.036, c, 8, 6); } });
const reindeer = friend({ body: rgb('#B98058'), belly: CREAM, ears: 'flop', bow: rgb('#4FA35C') }, (g) => { for (const s of SIDES) { g.tube((t) => [s * (0.045 + t * 0.075), 0.39 + t * 0.12, -0.01], 0.011, C.dark, 7, 7); g.tube((t) => [s * (0.085 + t * 0.045), 0.445 + t * 0.015, -0.01], 0.009, C.dark, 4, 6); } g.ball(0, 0.294, 0.135, 0.021, 0.019, 0.016, C.red, 12, 8); });
const axolotl = friend({ body: rgb('#FBB4C8'), belly: rgb('#FFE3EA'), ears: 'none' }, (g, c) => { for (const s of SIDES) for (let i = 0; i < 3; i++) g.with(M4.of(M4.move(s * 0.1, 0.33 + (i - 1) * 0.035, -0.02), M4.rz(s * (-1.15 - (i - 1) * -0.5))), (q) => { q.ball(0, 0.05, 0, 0.014, 0.062, 0.014, shade(c, 0.78), 8, 7); q.ball(0, 0.1, 0, 0.02, 0.02, 0.016, shade(c, 0.7), 8, 6); }); g.tube((t) => [0.04 + t * 0.15, 0.05 + t * 0.03, -0.09 - t * 0.02], (t) => 0.045 - t * 0.03, c, 8, 8); });
const WING = [[-0.02, -0.02], [0.05, -0.06], [0.08, -0.03], [0.12, -0.03], [0.15, 0.02], [0.18, 0.12], [0.07, 0.09]];
const dragonPlush = friend({ body: rgb('#7CC98B'), belly: rgb('#FFF0B8'), ears: 'none' }, (g, c) => { for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.05, 0.39, 0), M4.rz(s * -0.35)), (q) => q.cyl(0, 0, 0, 0.018, 0.075, C.yolk, 0.003, 9)); g.with(M4.of(M4.move(s * 0.08, 0.2, -0.09), M4.ry(s * 0.5)), (q) => plate(q, (s > 0 ? WING : [...WING].reverse()).map(([x, y]) => [x * s, y]), 1, 0.012, C.yolk)); } for (let i = 0; i < 5; i++) g.ball(0, 0.41 - i * 0.065, -0.07 - Math.sin(i * 0.7) * 0.05, 0.012, 0.024, 0.022, C.yolk, 7, 6); g.tube((t) => [t * 0.18, 0.05 - t * 0.015, -0.1 - Math.sin(t * 3) * 0.02], (t) => 0.045 - t * 0.035, c, 9, 8); });

const eyes = (g: MeshBuilder, x: number, y: number, z: number, s = 1) => { for (const k of SIDES) { g.ball(k * x, y, z, 0.013 * s, 0.017 * s, 0.008 * s, C.ink, 9, 7); g.ball(k * x - 0.003 * s, y + 0.006 * s, z + 0.007 * s, 0.005 * s, 0.006 * s, 0.003 * s, C.white, 6, 4); } };
const smile = (g: MeshBuilder, y: number, z: number, s = 1) => g.tube((t) => { const a = PI * (1.15 + t * 0.7); return [Math.cos(a) * 0.02 * s, y + Math.sin(a) * 0.014 * s, z]; }, 0.004 * s, C.ink, 7, 5);
const duck: Draw = (g, c = C.yolk) => {
  g.ball(0, 0.115, -0.02, 0.13, 0.115, 0.155, c, 20, 13); g.with(M4.of(M4.move(0, 0.16, -0.16), M4.rx(-0.7)), (q) => q.ball(0, 0.02, 0, 0.05, 0.06, 0.026, c, 10, 8)); g.ball(0, 0.285, 0.05, 0.1, 0.095, 0.095, c, 18, 12);
  for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.125, 0.13, -0.03), M4.rx(0.25)), (q) => q.ball(0, 0, 0, 0.024, 0.058, 0.09, shade(c, 0.9), 12, 8)); g.ball(s * 0.055, 0.012, 0.07, 0.04, 0.014, 0.055, C.orange, 10, 6); }
  g.ball(0, 0.268, 0.15, 0.042, 0.015, 0.04, C.orange, 12, 7); eyes(g, 0.043, 0.305, 0.134); for (const k of [-0.3, 0.2]) g.with(M4.of(M4.move(0, 0.37, 0.04), M4.rz(k)), (q) => q.ball(0, 0.02, 0, 0.011, 0.03, 0.011, c, 7, 6));
};
const turtle: Draw = (g, c = rgb('#6DB57A')) => {
  const skin = rgb('#B9DD8A'); g.ball(0, 0.1, -0.02, 0.17, 0.05, 0.19, CREAM, 20, 9); g.with(M4.move(0, 0.1, -0.02), (q) => q.lathe([[0.175, 0], [0.17, 0.05], [0.13, 0.12], [0.07, 0.155], [0.001, 0.165]], c, 24)); g.with(M4.move(0, 0.1, -0.02), (q) => ring(q, 0.176, 0.005, 0.017, shade(c, 0.8)));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.ball(Math.cos(a) * 0.105, 0.225, Math.sin(a) * 0.105 - 0.02, 0.034, 0.017, 0.034, shade(c, 1.2), 9, 6); } g.ball(0, 0.26, -0.02, 0.04, 0.014, 0.04, shade(c, 1.2), 10, 6);
  for (const x of SIDES) for (const z of [-0.13, 0.11]) g.ball(x * 0.13, 0.04, z, 0.048, 0.042, 0.055, skin, 11, 8); g.ball(0, 0.18, 0.22, 0.078, 0.075, 0.075, skin, 16, 11); eyes(g, 0.034, 0.195, 0.284); smile(g, 0.168, 0.293);
};
const whale: Draw = (g, c = rgb('#6FA9DE')) => {
  g.ball(0, 0.15, 0.02, 0.17, 0.15, 0.2, c, 22, 14); g.ball(0, 0.1, 0.045, 0.145, 0.105, 0.182, rgb('#E6F2FB'), 18, 12); g.tube((t) => [0, 0.14 + t * t * 0.17, -0.13 - t * 0.13], (t) => 0.085 - t * 0.055, c, 9, 10);
  for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.055, 0.33, -0.275), M4.rz(s * -0.45)), (q) => q.ball(0, 0, 0, 0.07, 0.02, 0.045, c, 12, 7)); g.with(M4.of(M4.move(s * 0.175, 0.1, 0.03), M4.rz(s * -0.5)), (q) => q.ball(s * 0.02, 0, 0, 0.06, 0.016, 0.042, shade(c, 0.9), 11, 7)); }
  eyes(g, 0.085, 0.175, 0.188); smile(g, 0.135, 0.222, 1.4); for (const s of SIDES) g.tube((t) => [s * t * 0.05, 0.3 + Math.sin(t * PI * 0.7) * 0.085, 0.02], 0.009, rgb('#BFE6F7'), 7, 6);
};
const dino: Draw = (g, c = rgb('#8CCB8F')) => {
  g.ball(0, 0.14, 0, 0.115, 0.135, 0.12, c, 18, 12); g.ball(0, 0.13, 0.045, 0.082, 0.105, 0.085, rgb('#FFF0B8'), 14, 10); g.tube((t) => [0, 0.1 - t * 0.055, -0.08 - t * 0.2], (t) => 0.082 - t * 0.066, c, 9, 10); g.ball(0, 0.33, 0.035, 0.105, 0.088, 0.105, c, 18, 12); g.ball(0, 0.3, 0.105, 0.08, 0.055, 0.07, c, 14, 9);
  for (const s of SIDES) { g.ball(s * 0.075, 0.035, 0.045, 0.05, 0.036, 0.075, c, 11, 8); g.with(M4.of(M4.move(s * 0.1, 0.19, 0.075), M4.rx(-0.8)), (q) => q.ball(0, 0, 0, 0.022, 0.045, 0.022, c, 9, 7)); g.ball(s * 0.022, 0.32, 0.17, 0.005, 0.005, 0.003, shade(c, 0.5), 6, 4); }
  eyes(g, 0.06, 0.355, 0.125, 1.1); smile(g, 0.285, 0.174, 1.4); for (const [y, z, r] of [[0.42, 0.01, 0.028], [0.38, -0.06, 0.034], [0.29, -0.085, 0.036], [0.2, -0.125, 0.038], [0.14, -0.19, 0.03], [0.1, -0.245, 0.02]]) g.ball(0, y, z, 0.013, r, r, C.orange, 9, 7);
};
const hedgehog: Draw = (g, c = rgb('#A9764E')) => {
  g.ball(0, 0.125, 0, 0.13, 0.125, 0.13, CREAM, 18, 12); for (let i = 0; i < 46; i++) { const v = 0.1 + (i / 46) * 0.8, a = i * 2.4, r = Math.sin(v * PI); const d = [Math.cos(a) * r, Math.cos(v * PI) * 0.95, Math.sin(a) * r]; if (d[2] > 0.34 && d[1] < 0.72) continue; g.with(M4.of(M4.move(d[0] * 0.115, 0.135 + d[1] * 0.11, d[2] * 0.115 - 0.01), M4.ry(Math.atan2(d[0], d[2])), M4.rx(Math.acos(d[1] / Math.hypot(...d)))), (q) => q.cyl(0, 0, 0, 0.032, 0.075, i % 3 ? c : shade(c, 0.82), 0.004, 6)); }
  eyes(g, 0.042, 0.155, 0.118); g.ball(0, 0.128, 0.138, 0.017, 0.015, 0.014, C.ink, 10, 7); smile(g, 0.098, 0.13); for (const s of SIDES) { g.ball(s * 0.06, 0.015, 0.09, 0.034, 0.016, 0.034, shade(c, 1.1), 9, 6); g.ball(s * 0.085, 0.09, 0.1, 0.022, 0.026, 0.02, CREAM, 9, 7); }
};
const bee: Draw = (g, c = C.yolk) => {
  for (let i = 0; i < 5; i++) { const z = 0.1 - i * 0.055, r = 0.12 * Math.sin(PI * (0.3 + i * 0.13)); g.ball(0, 0.13, z, r, r * 0.98, 0.046, i % 2 ? C.ink : c, 18, 10); } g.ball(0, 0.14, 0.13, 0.098, 0.094, 0.085, c, 18, 12);
  for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.06, 0.225, -0.01), M4.rz(s * -0.7), M4.ry(s * 0.3)), (q) => q.ball(0, 0.07, 0, 0.05, 0.082, 0.014, rgb('#E3F3FB'), 12, 9)); g.tube((t) => [s * (0.03 + t * 0.03), 0.22 + t * 0.085, 0.13 + t * 0.03], 0.006, C.ink, 5, 6); g.ball(s * 0.06, 0.31, 0.16, 0.015, 0.015, 0.015, C.ink, 8, 6); } eyes(g, 0.042, 0.155, 0.207, 1.1); smile(g, 0.128, 0.213, 1.2);
};
const snake: Draw = (g, c = rgb('#8CCB5E')) => { g.tube((t) => { const a = t * TAU * 2.2, r = 0.17 - t * 0.09; return [Math.cos(a) * r, 0.045 + t * 0.13, Math.sin(a) * r]; }, (t) => 0.012 + 0.036 * Math.min(1, t * 5), (_, v) => (Math.floor(v * 26) % 3 ? c : shade(c, 0.72)), 70, 9); g.with(M4.move(0.045, 0.21, 0.06), (q) => { q.ball(0, 0, 0, 0.065, 0.055, 0.075, c, 16, 11); eyes(q, 0.032, 0.022, 0.062); smile(q, -0.008, 0.074); q.box(0, -0.032, 0.095, 0.01, 0.004, 0.05, C.red); }); };

const big = (size: number, one: Draw, back = -0.05): Draw => (g, c) => at(g, 0, 0, back, 0, size, 0, (q) => one(q, c));

export const PLUSHIES = {
  giantTeddy: (g, c) => at(g, 0, 0, -0.06, 0, 3.15, 0, (q) => plush(q, dyed(TEDDY, c))),
  giantBunny: (g, c) => at(g, 0, 0, -0.04, 0, 2.75, 0, (q) => plush(q, dyed(BUNNY, c))),
  giantCat: (g, c = rgb('#B9B4D6')) => { soft(g, 0, 0, 0, 1.2, 0.68, 0.7, c, 2.6); for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.34, 0.58, 0.02), M4.rz(s * -0.3)), (q) => { q.cyl(0, 0, 0, 0.14, 0.24, c, 0.012, 12); q.with(M4.move(0, 0.03, 0.06), (r) => r.cyl(0, 0, 0, 0.08, 0.14, PINK, 0.008, 10)); }); g.ball(s * 0.22, 0.42, 0.335, 0.04, 0.055, 0.022, C.ink, 12, 8); g.ball(s * 0.205, 0.44, 0.355, 0.014, 0.017, 0.006, C.white, 7, 5); g.ball(s * 0.36, 0.31, 0.3, 0.06, 0.036, 0.024, PINK, 10, 7); g.ball(s * 0.3, 0.07, 0.34, 0.14, 0.075, 0.1, WHITE, 14, 9); for (const k of [0, 1]) g.tube((t) => [s * (0.42 + t * 0.2), 0.36 - k * 0.06 + t * 0.03 * (1 - k * 2), 0.27 - t * 0.12], 0.007, WHITE, 4, 5); } g.ball(0, 0.36, 0.355, 0.026, 0.018, 0.014, C.ink, 9, 6); for (const s of SIDES) g.tube((t) => { const a = PI * (1 + t); return [s * 0.035 + Math.cos(a) * 0.035, 0.335 + Math.sin(a) * 0.025, 0.35]; }, 0.007, C.ink, 8, 5); g.tube((t) => [0.5 + t * 0.12, 0.2 + Math.sin(t * PI) * 0.22, -0.1 + t * 0.25], (t) => 0.075 - t * 0.02, c, 12, 9); },
  plushPile: (g) => { at(g, -0.34, 0, 0.08, 0.4, 1.35, 0.08, (q) => plush(q, TEDDY)); at(g, 0.36, 0, 0.1, -0.4, 1.3, -0.06, (q) => plush(q, KITTY)); at(g, 0.02, 0, 0.3, 0, 1.1, 0, (q) => plush(q, PANDA)); at(g, 0, 0.1, -0.24, 0.1, 1.5, 0, (q) => plush(q, BUNNY)); at(g, -0.5, 0, -0.26, 0.7, 1.2, 0.15, frog); at(g, 0.5, 0, -0.24, -0.6, 1.15, -0.1, octopus); g.ball(0, 0.06, -0.12, 0.5, 0.12, 0.38, LILAC, 20, 9); },
  plushBasket: (g) => { g.lathe([[0.001, 0.02], [0.28, 0.02], [0.35, 0.36], [0.34, 0.36], [0.001, 0.3]], (u, v) => (Math.round(v * 4 + Math.floor(u * 24)) % 2 ? WOOD : PALE), 24); for (const y of [0.13, 0.25, 0.37]) ring(g, 0.29 + y * 0.16, y, 0.026, y > 0.3 ? PALE : WOOD); at(g, -0.13, 0.24, 0.06, 0.3, 1.0, 0.14, (q) => plush(q, BUNNY)); at(g, 0.13, 0.24, 0.05, -0.25, 1.0, -0.12, (q) => plush(q, TEDDY)); at(g, 0, 0.27, -0.13, 0, 1.12, 0, penguin); },
  teddy: (g, c) => plush(g, dyed(TEDDY, c)), bunny: (g, c) => plush(g, dyed(BUNNY, c)), unicorn, octopus, penguin, frog,
  kitty, puppy, pandaPlush, fox, koala, elephant, pig, lion, mouse, tiger, lamb, reindeer, axolotl, dragonPlush, duck, turtle, whale, dino, hedgehog, bee, snake,
  giantPanda: big(3.0, pandaPlush), giantUnicorn: big(2.9, unicorn, 0.02), giantPenguin: big(3.0, penguin), giantFrog: big(3.0, frog), giantOctopus: big(2.8, octopus, 0), giantDuck: big(2.9, duck, 0.02), giantDino: big(3.0, dino, 0.16), giantWhale: big(3.0, whale, 0.1), giantTurtle: big(3.0, turtle, -0.05),
  plushHammock: (all, c = LILAC) => all.with(M4.scale(0.8, 0.8, 0.8), (g) => { const w = 0.62; for (const s of SIDES) g.ball(s * w, 0.22, 0.03, 0.03, 0.03, 0.03, C.gold, 10, 7); g.grid((u, v) => { const x = (u * 2 - 1) * w, k = 1 - (x / w) ** 2; return [x, 0.22 - k * (0.2 + 0.2 * Math.sin(v * PI)) + (v > 0.5 ? 0.0 : 0.0), 0.02 + v * 0.34 * (0.15 + k * 0.85)]; }, 22, 10, (u, v) => ((Math.floor(u * 22) + Math.floor(v * 10)) % 2 ? c : shade(c, 0.86))); at(g, -0.24, -0.13, 0.17, 0.2, 0.9, 0.1, (q) => plush(q, TEDDY)); at(g, 0.02, -0.17, 0.2, 0, 0.92, 0, (q) => frog(q)); at(g, 0.27, -0.11, 0.17, -0.2, 0.88, -0.1, (q) => plush(q, BUNNY)); }),
  plushTower: (g, c) => { at(g, 0, 0, 0, 0, 2.2, 0, (q) => elephant(q, c)); at(g, 0, 0.86, 0, 0.15, 1.5, 0, (q) => pig(q)); at(g, 0, 1.44, 0, -0.1, 1.05, 0, (q) => duck(q)); },
  plushTrain: (g, c = C.red) => { [[-0.62, c], [0, SKY], [0.62, C.yolk]].forEach(([x, k], i) => { const p = k as Rgb, X = x as number; soft(g, X, 0.09, 0, 0.52, 0.22, 0.36, p, 7); g.box(X, 0.29, 0, 0.5, 0.03, 0.34, shade(p, 0.85)); for (const s of SIDES) for (const z of SIDES) g.with(M4.of(M4.move(X + s * 0.15, 0.08, z * 0.17), M4.rx(PI / 2)), (q) => q.cyl(0, -0.02, 0, 0.08, 0.04, WOOD, 0.08, 18)); if (i < 2) g.box(X + 0.31, 0.13, 0, 0.12, 0.03, 0.04, WOOD); }); at(g, -0.62, 0.28, 0, 0, 1.05, 0, (q) => plush(q, TEDDY)); at(g, 0, 0.28, 0, 0, 1.0, 0, (q) => lamb(q)); at(g, 0.62, 0.28, 0, 0, 1.0, 0, (q) => fox(q)); },
} satisfies Record<string, Draw>;
