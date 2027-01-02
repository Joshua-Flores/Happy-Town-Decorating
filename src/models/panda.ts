import { FURS, type PandaLook } from '../data/panda';
import { M4, type Mat4 } from '../engine/math';
import { of } from '../engine/surfaces';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { HEART, plate, STAR } from './bits';
import { SIDES } from './body';
import { build, C, lit, PI, rgb, shade } from './palette';

// Your panda, in pieces that move. About two thirds as tall as you, feet at y = 0, facing +z.
/** 'joy' closes its eyes and opens its mouth, 'asleep' only closes its eyes. */
export type PandaFace = 'calm' | 'joy' | 'asleep';
export type PandaPose = 'stand' | 'sit' | 'eat' | 'sleep' | 'roll';

/** How a pose is put together. Angles are radians and turn around the x axis; positions are meters. */
export interface Posture {
  /** The middle of its body: height, how far forward, and how far it tips back. */
  y: number; z: number; tip: number;
  head: [number, number]; nod: number;
  front: number; hind: number;
  /** How far the front paws come together. */
  paws: number;
  /** Lying on its back. */
  over: number;
}
export const POSTURES: Record<PandaPose, Posture> = {
  stand: { y: 0.42, z: -0.04, tip: 0, head: [0.62, 0.36], nod: 0, front: 0, hind: 0, paws: 0, over: 0 },
  sit: { y: 0.34, z: -0.06, tip: -1.12, head: [0.8, 0.07], nod: 0, front: -0.62, hind: -1.36, paws: 0.1, over: 0 },
  eat: { y: 0.34, z: -0.06, tip: -1.12, head: [0.79, 0.09], nod: 0.08, front: -1.55, hind: -1.36, paws: 0.75, over: 0 },
  sleep: { y: 0.24, z: -0.06, tip: 0.05, head: [0.25, 0.37], nod: 0.12, front: -1.35, hind: 1.3, paws: -0.25, over: 0 },
  roll: { y: 0.34, z: -0.02, tip: 0, head: [0.36, 0.42], nod: -0.1, front: -0.45, hind: 0.5, paws: -0.25, over: 1 },
};
export const mixPosture = (a: Posture, b: Posture, t: number): Posture => {
  const m = (p: number, q: number) => p + (q - p) * t;
  return { y: m(a.y, b.y), z: m(a.z, b.z), tip: m(a.tip, b.tip), head: [m(a.head[0], b.head[0]), m(a.head[1], b.head[1])], nod: m(a.nod, b.nod), front: m(a.front, b.front), hind: m(a.hind, b.hind), paws: m(a.paws, b.paws), over: m(a.over, b.over) };
};

const SHOULDER = [0.165, -0.03, 0.2], HIP = [0.17, -0.06, -0.2];
export interface Joints { body: Mat4; head: Mat4; front: Mat4[]; hind: Mat4[] }
/** Where every piece goes. `swing` is how far the legs are through a step, from -1 to 1, and `breath` makes it bigger and smaller. */
export function joints(p: Posture, swing = 0, breath = 0, look = 0): Joints {
  const all = M4.of(M4.move(0, 0.3, 0), M4.rz(p.over * PI), M4.move(0, -0.3, 0)), trunk = M4.of(all, M4.move(0, p.y, p.z), M4.rx(p.tip)), at = ([x, y, z]: number[], s: number) => M4.pt(trunk, [s * x, y, z]);
  const leg = (joint: number[], s: number, turn: number, inward: number) => M4.of(M4.move(...at(joint, s)), M4.rz(p.over * PI), M4.rx(turn), M4.rz(-s * inward));
  return {
    body: M4.of(trunk, M4.scale(1 + breath, 1 + breath, 1)),
    head: M4.of(all, M4.move(0, p.head[0], p.head[1]), M4.ry(look), M4.rx(p.nod)),
    front: SIDES.map((s) => leg(SHOULDER, s, p.front + swing * s, p.paws)), hind: SIDES.map((s) => leg(HIP, s, p.hind - swing * s, 0.1 - Math.abs(p.tip) * 0.34)),
  };
}

const furOf = (look: PandaLook) => { const f = FURS.find((k) => k.id === look.fur)!; return { light: of('fur', rgb(f.light)), dark: of('fur', rgb(f.dark)), nose: of('gloss', rgb(f.nose)), cheek: rgb(f.cheek) }; };

function body(g: MeshBuilder, { light, dark }: ReturnType<typeof furOf>): void {
  // One smooth shape, with the dark band over the shoulders painted on.
  g.grid((u, v) => { const a = u * PI * 2, b = v * PI, s = Math.sin(b), z = Math.cos(b), fat = 1 - z * 0.08; return [Math.cos(a) * s * 0.265 * fat, Math.sin(a) * s * 0.25 * fat, z * 0.36]; }, 30, 26, (_, v) => (v > 0.2 && v < 0.43 ? dark : light));
  g.ball(0, 0.07, -0.36, 0.075, 0.07, 0.06, light, 12, 9);
}
function leg(g: MeshBuilder, { dark }: ReturnType<typeof furOf>, front: boolean): void {
  g.lathe([[0.001, 0.09], [0.085, 0.06], [0.108, 0], [0.105, -0.16], [0.1, -0.27], [0.112, -0.33], [0.095, -0.372], [0.001, -0.385]], dark, 18);
  g.ball(0, -0.335, 0.035, 0.1, 0.055, 0.11, dark, 14, 9);
  // Pads under the paws.
  const pad = rgb('#E79AA6');
  g.ball(0, -0.383, 0.035, 0.045, 0.012, 0.045, pad, 10, 6);
  for (const x of [-0.048, 0, 0.048]) g.ball(x, -0.378, 0.105 - Math.abs(x) * 0.4, 0.018, 0.012, 0.018, pad, 8, 5);
  if (!front) g.ball(0, 0.0, 0.0, 0.12, 0.12, 0.12, dark, 14, 9);
}

/** Just the shape of the head, to draw a bright line around without scribbling over the face. */
function headShape(g: MeshBuilder, { light }: ReturnType<typeof furOf>): void { g.ball(0, 0, 0, 0.27, 0.235, 0.23, light, 24, 16); for (const s of SIDES) g.with(M4.of(M4.move(s * 0.195, 0.2, -0.02), M4.rz(s * -0.5)), (q) => q.ball(0, 0, 0, 0.084, 0.081, 0.046, light, 14, 9)); }
function head(g: MeshBuilder, look: PandaLook, { light, dark, nose, cheek }: ReturnType<typeof furOf>, mood: PandaFace): void {
  g.ball(0, 0, 0, 0.275, 0.24, 0.235, light, 30, 20);
  for (const s of SIDES) { g.ball(s * 0.095, -0.075, 0.055, 0.17, 0.13, 0.15, light, 18, 12); g.with(M4.of(M4.move(s * 0.195, 0.2, -0.02), M4.rz(s * -0.5)), (q) => { q.ball(0, 0, 0, 0.088, 0.085, 0.05, dark, 16, 11); q.ball(0, -0.004, 0.03, 0.05, 0.05, 0.03, shade(cheek, 0.92), 12, 8); }); }
  const closed = mood !== 'calm' || look.eyes === 'smiley';
  for (const s of SIDES) {
    // Everything on the face sits on the curve of the head.
    const on = (x: number, y: number, out: number, turn: number, fn: (q: MeshBuilder) => void) => { const z = 0.235 * Math.sqrt(Math.max(0.05, 1 - (x / 0.275) ** 2 - (y / 0.24) ** 2)); g.with(M4.of(M4.move(x, y, z + out), M4.ry(Math.atan2(x, 0.3)), M4.rx(-y * 1.6), M4.rz(turn)), fn); };
    const ex = s * 0.105, ey = 0.028;
    on(ex, ey, -0.014, 0, (q) => {
      if (look.patches === 'round') q.ball(0, 0, 0, 0.076, 0.076, 0.024, dark, 18, 11);
      else if (look.patches === 'hearts') q.with(M4.of(M4.rz(s * 0.12), M4.move(0, -0.008, 0.004)), (p) => plate(p, HEART, 0.093, 0.02, dark));
      else if (look.patches === 'stars') q.with(M4.of(M4.rz(s * 0.15), M4.move(0, 0, 0.004)), (p) => plate(p, STAR, 0.108, 0.02, dark));
      else q.with(M4.of(M4.rz(s * -0.6), M4.move(0, -0.012, 0)), (p) => p.ball(0, 0, 0, 0.066, 0.09, 0.024, dark, 18, 12));
    });
    const ink = look.fur === 'flipped' ? C.ink : C.white;
    if (closed) on(ex, ey, 0.014, 0, (q) => q.tube((t) => { const a = mood === 'asleep' ? PI * (1.12 + t * 0.76) : PI * (0.12 + t * 0.76); return [Math.cos(a) * 0.036, Math.sin(a) * 0.032 - (mood === 'asleep' ? -0.012 : 0.012), 0]; }, 0.0095, ink, 12, 7));
    else on(ex, ey, 0.006, 0, (p) => p.using('gloss', (q) => {
      const k = look.eyes === 'sparkle' ? 1.16 : 1;
      q.ball(0, 0, 0, 0.041 * k, 0.045 * k, 0.018, C.white, 16, 11); q.ball(0, -0.002, 0.009, 0.033 * k, 0.038 * k, 0.015, rgb('#4A2F2A'), 14, 10); q.ball(0, 0, 0.017, 0.02 * k, 0.025 * k, 0.009, C.ink, 12, 8);
      q.ball(-0.012, 0.014, 0.025, 0.011 * k, 0.013 * k, 0.005, lit(C.white, 1), 9, 6);
      if (look.eyes === 'sparkle') { q.ball(0.015, -0.013, 0.024, 0.0075, 0.0085, 0.004, lit(C.white, 1), 8, 6); q.ball(0.014, 0.014, 0.025, 0.005, 0.005, 0.004, lit(C.white, 1), 7, 5); }
    }));
    if (look.eyes === 'lashes') on(ex, ey, 0.014, 0, (q) => { for (const a of [0.12, 0.26, 0.4]) { const dx = Math.cos(a * PI) * s, dy = Math.sin(a * PI) * (mood === 'asleep' ? -1 : 1); q.tube((t) => [dx * (0.038 + t * 0.03), dy * (0.04 + t * 0.026), -t * 0.004], (t) => 0.008 * (1 - t * 0.55), ink, 3, 6); } });
    if (look.cheeks === 'hearts') on(s * 0.175, -0.088, 0.03, 0, (q) => plate(q, HEART, 0.038, 0.012, shade(cheek, 0.94)));
    if (look.cheeks === 'freckles') for (const [x, y] of [[0.15, -0.07], [0.19, -0.075], [0.17, -0.1]]) on(s * x, y, 0.033, 0, (q) => q.ball(0, 0, 0, 0.009, 0.009, 0.006, shade(cheek, 0.72), 8, 5));
  }
  g.ball(0, -0.092, 0.2, 0.098, 0.07, 0.062, light, 18, 12);
  g.ball(0, -0.058, 0.255, 0.036, 0.024, 0.02, nose, 12, 8); g.ball(-0.01, -0.05, 0.273, 0.01, 0.006, 0.004, lit(C.white, 0.5), 7, 5);
  const line = look.fur === 'flipped' ? C.white : nose;
  if (mood === 'joy') { g.ball(0, -0.125, 0.236, 0.036, 0.03, 0.026, rgb('#7A1D2C'), 14, 9); g.ball(0, -0.138, 0.248, 0.022, 0.014, 0.017, C.pink, 10, 6); }
  else for (const s of SIDES) g.tube((t) => { const a = PI * (1 + t); return [s * 0.026 + Math.cos(a) * 0.026, -0.098 + Math.sin(a) * 0.02, 0.262]; }, 0.0065, line, 9, 6);
}

/** Two bamboo sticks it holds with both paws. */
export const snack = (): MeshBuilder => build((g) => g.with(M4.rz(-PI / 2 + 0.25), (q) => { const c: Rgb = rgb('#8CC265'), d = rgb('#5E9C4E'); q.cyl(0, -0.24, 0, 0.026, 0.48, c, 0.024, 10); for (const y of [-0.13, 0.02, 0.16]) q.cyl(0, y, 0, 0.031, 0.018, d, 0.031, 10); for (const [y, a] of [[0.22, 0.6], [0.2, -0.7], [0.12, 0.9]]) q.with(M4.of(M4.move(0, y, 0), M4.rz(a)), (p) => p.ball(0, 0.085, 0, 0.026, 0.09, 0.007, rgb('#5FAE58'), 9, 7)); }));

export const pandaParts = (look: PandaLook): { body: MeshBuilder; heads: Record<PandaFace, MeshBuilder>; shape: MeshBuilder; front: MeshBuilder; hind: MeshBuilder } => {
  const fur = furOf(look), face = (mood: PandaFace) => build((g) => head(g, look, fur, mood), 'skin');
  return { body: build((g) => body(g, fur), 'skin'), heads: { calm: face('calm'), joy: face('joy'), asleep: face('asleep') }, shape: build((g) => headShape(g, fur)), front: build((g) => leg(g, fur, true), 'skin'), hind: build((g) => leg(g, fur, false), 'skin') };
};
/** The whole panda in one piece, sitting, for the pictures on the buttons. */
export const sittingPanda = (look: PandaLook, mood: PandaFace = 'calm', pose: PandaPose = 'sit'): MeshBuilder => build((g) => {
  const fur = furOf(look), j = joints(POSTURES[pose]);
  g.with(j.body, (q) => body(q, fur)); g.with(j.head, (q) => head(q, look, fur, mood));
  j.front.forEach((m) => g.with(m, (q) => leg(q, fur, true))); j.hind.forEach((m) => g.with(m, (q) => leg(q, fur, false)));
}, 'skin');

/** Little shapes that float up: hearts when it is happy, and Zs when it sleeps. */
export const FLOATS = {
  heart: (g: MeshBuilder) => plate(g, HEART, 0.075, 0.03, lit(rgb('#FF7FA2'), 0.35)),
  z: (g: MeshBuilder) => { const c = lit(rgb('#B9A7F0'), 0.35); g.box(0, 0.075, 0, 0.12, 0.028, 0.03, c); g.box(0, -0.075, 0, 0.12, 0.028, 0.03, c); g.with(M4.rz(-0.68), (q) => q.box(0, -0.07, 0, 0.028, 0.15, 0.03, c)); },
};
