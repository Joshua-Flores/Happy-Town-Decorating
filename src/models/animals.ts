import type { AnimalId, AnimalPose } from '../data/zoo';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { of, type Material } from '../engine/surfaces';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { build, C, lit, PI, rgb, shade } from './palette';

// The animals in the zoo, in pieces that move. Measured in meters, feet at y = 0, facing +z.
const SIDES = [-1, 1];
type Draw = (g: MeshBuilder) => void;

/** How an animal holds itself. Angles are radians and positions are meters. */
export interface Stance {
  /** How high the middle of its body is above the spot it is on, how far its nose tips down, and how far it is rolled over. */
  y: number; tip: number; roll: number;
  /** The head never tips with the body. `nod` is down, and `turn` is to the side. */
  nod: number; turn: number;
  front: number; hind: number;
  /** How far the front legs, arms or flippers stick out sideways. */
  spread: number;
  /** The tail: down, and curled around to one side. */
  tail: number; curl: number;
  /** One leg pulled up under the body: 1 is all the way. */
  tuck: number;
}
const STAND: Stance = { y: 0, tip: 0, roll: 0, nod: 0, turn: 0, front: 0, hind: 0, spread: 0, tail: 0, curl: 0, tuck: 0 };
export const mixStance = (a: Stance, b: Stance, t: number): Stance => Object.fromEntries((Object.keys(a) as (keyof Stance)[]).map((k) => [k, a[k] + (b[k] - a[k]) * t])) as unknown as Stance;

interface Limb { draw: Draw; at: Vec3; end: 'front' | 'hind'; side: number }
/** Everything is placed from the middle of the body. */
interface Animal {
  body: Draw;
  head: { at: Vec3; draw: (g: MeshBuilder, asleep: boolean) => void };
  limbs: Limb[];
  tail?: { at: Vec3; draw: Draw };
  /** Something it holds, and the pose it holds it in. */
  holds?: { at: Vec3; draw: Draw; when: AnimalPose };
  /** Not every animal does everything. */
  stances: Partial<Record<AnimalPose, Partial<Stance>>> & { walk: Partial<Stance> };
  /** For pictures: which pose, and how far around it is turned. */
  picture: { pose: AnimalPose; turn: number };
}
/** The same leg on both sides. `draw` makes the one on the right, with x pointing outwards. */
const both = (end: Limb['end'], [x, y, z]: Vec3, draw: (g: MeshBuilder, side: number) => void): Limb[] => SIDES.map((side) => ({ end, side, at: [side * x, y, z], draw: (g) => draw(g, side) }));

// ---------- shared parts ----------
const NOSE = of('gloss', C.ink);
/** What each one is covered in. */
const coatOf = (id: AnimalId): Material => (id === 'seal' ? 'skin' : 'fur');
function eyes(g: MeshBuilder, x: number, y: number, z: number, r: number, asleep: boolean, ink: Rgb = C.ink): void { g.using('gloss', () => openEyes(g, x, y, z, r, asleep, ink)); }
function openEyes(g: MeshBuilder, x: number, y: number, z: number, r: number, asleep: boolean, ink: Rgb): void {
  for (const s of SIDES) {
    if (asleep) { g.tube((t) => { const a = PI * (1.1 + t * 0.8); return [s * x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 0.8 + r * 0.4, z + r * 0.35]; }, r * 0.26, ink, 10, 6); continue; }
    g.ball(s * x, y, z, r, r * 1.12, r * 0.6, ink, 14, 10);
    g.ball(s * x - r * 0.3, y + r * 0.38, z + r * 0.5, r * 0.34, r * 0.38, r * 0.16, lit(C.white, 1), 8, 6);
    g.ball(s * x + r * 0.32, y - r * 0.34, z + r * 0.52, r * 0.17, r * 0.19, r * 0.1, lit(C.white, 1), 7, 5);
  }
}
/** Two little curves under the nose. */
function smile(g: MeshBuilder, y: number, z: number, r: number, ink: Rgb = C.ink): void { for (const s of SIDES) g.tube((t) => { const a = PI * (1 + t); return [s * r + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, z - Math.abs(Math.cos(a)) * r * 0.1]; }, r * 0.22, ink, 9, 6); }
/** A leg that hangs down from 0, with a paw. */
const leg = (long: number, r: number, color: Rgb, paw: Rgb = color): Draw => (g) => {
  g.lathe([[0.001, r * 1.02], [r * 0.5, r * 0.9], [r * 0.86, r * 0.56], [r * 1.05, 0], [r, -long * 0.4], [r * 0.82, -long * 0.75], [r * 0.85, -long + r * 0.4], [0.001, -long + r * 0.2]], color, 14);
  g.ball(0, -long + r * 0.5, r * 0.35, r * 1.05, r * 0.56, r * 1.35, paw, 12, 8);
};

/** Closes the end of a tail with a round tip. */
const tip = (t: number): number => Math.sqrt(Math.max(0.004, 1 - Math.max(0, (t - 0.84) / 0.16) ** 2));

// ---------- penguin ----------
const penguin = (dark: Rgb, bib: Rgb, chick: boolean): Animal => {
  const beak = of('gloss', chick ? rgb('#5B5568') : rgb('#F08A35'));
  return {
    body: (g) => {
      g.ball(0, 0, 0, 0.245, 0.37, 0.225, dark, 28, 18);
      g.ball(0, -0.035, 0.052, 0.2, 0.325, 0.19, bib, 24, 16);
      if (!chick) g.ball(0, 0.2, 0.115, 0.115, 0.1, 0.09, rgb('#FFD879'), 16, 10); // the yellow chest of a king penguin
      g.with(M4.of(M4.move(0, -0.3, -0.16), M4.rx(0.7)), (q) => q.ball(0, -0.04, 0, 0.08, 0.12, 0.035, dark, 12, 8));
    },
    head: {
      at: [0, 0.37, 0.015],
      draw: (g, asleep) => {
        g.ball(0, 0.03, 0, 0.185, 0.175, 0.175, chick ? rgb('#4A4558') : dark, 26, 16);
        if (chick) for (const s of SIDES) g.ball(s * 0.075, 0.015, 0.07, 0.108, 0.115, 0.115, C.white, 18, 12);
        else for (const s of SIDES) g.ball(s * 0.135, -0.005, 0.035, 0.06, 0.085, 0.085, rgb('#FFB53B'), 14, 10);
        for (const s of SIDES) if (!chick) g.ball(s * 0.075, 0.04, 0.137, 0.045, 0.05, 0.034, C.white, 14, 9);
        eyes(g, 0.075, 0.04, chick ? 0.172 : 0.164, 0.026, asleep);
        g.with(M4.of(M4.move(0, -0.012, 0.165), M4.rx(0.12)), (q) => { q.ball(0, 0.008, 0.035, 0.04, 0.022, 0.085, beak, 12, 8); q.ball(0, -0.012, 0.028, 0.032, 0.014, 0.068, shade(beak, 0.8), 12, 6); });
      },
    },
    limbs: [
      ...both('front', [0.215, 0.17, 0], (g, s) => g.with(M4.rz(s * 0.16), (q) => { q.ball(0, -0.17, 0, 0.034, 0.21, 0.085, dark, 14, 12); q.ball(-s * 0.014, -0.17, 0.002, 0.026, 0.185, 0.07, bib, 12, 10); })),
      ...both('hind', [0.105, -0.375, 0.05], (g) => { g.ball(0, -0.008, 0.03, 0.075, 0.032, 0.115, of('skin', rgb('#F08A35')), 14, 8); for (const x of [-0.042, 0, 0.042]) g.ball(x, -0.012, 0.13, 0.024, 0.02, 0.035, of('skin', rgb('#F08A35')), 8, 6); }),
    ],
    stances: {
      walk: { y: 0.42, spread: 0.28 },
      slide: { y: 0.235, tip: 1.5, nod: -0.1, front: 0.9, hind: 1.7, spread: 0.7 },
      swim: { y: 0.1, tip: 1.45, nod: -0.1, front: 0.6, hind: 1.7, spread: 0.9 },
    },
    picture: { pose: 'walk', turn: 0.35 },
  };
};

// ---------- otter ----------
const otter = (): Animal => {
  const fur = rgb('#7B5138'), dark = rgb('#5A3828'), pale = rgb('#E4C9A4');
  return {
    body: (g) => { g.ball(0, 0, 0, 0.175, 0.16, 0.42, fur, 24, 20); g.ball(0, -0.035, 0.04, 0.14, 0.135, 0.35, shade(pale, 0.86), 20, 16); g.ball(0, 0.03, 0.3, 0.14, 0.13, 0.17, shade(pale, 0.94), 18, 12); },
    head: {
      at: [0, 0.075, 0.43],
      draw: (g, asleep) => {
        g.ball(0, 0, 0, 0.165, 0.145, 0.15, pale, 26, 16);
        for (const s of SIDES) { g.ball(s * 0.135, 0.07, -0.02, 0.036, 0.034, 0.024, fur, 10, 7); g.ball(s * 0.05, -0.045, 0.115, 0.068, 0.052, 0.052, C.cream, 14, 10); }
        g.ball(0, -0.012, 0.158, 0.04, 0.026, 0.022, NOSE, 12, 8);
        eyes(g, 0.078, 0.028, 0.124, 0.024, asleep);
        smile(g, -0.045, 0.168, 0.024);
        for (const s of SIDES) for (const k of [-1, 0, 1]) g.tube((t) => [s * (0.075 + t * 0.11), -0.045 + k * 0.016 + t * k * 0.03, 0.15 - t * 0.05], 0.0028, C.white, 4, 4);
      },
    },
    limbs: [
      ...both('front', [0.11, -0.05, 0.24], (g) => { g.ball(0, -0.05, 0, 0.044, 0.09, 0.044, fur, 12, 9); g.ball(0, -0.13, 0.012, 0.045, 0.036, 0.048, dark, 12, 8); }),
      ...both('hind', [0.1, -0.04, -0.34], (g) => { g.ball(0, -0.05, -0.02, 0.05, 0.08, 0.05, fur, 12, 8); g.ball(0, -0.12, -0.02, 0.075, 0.095, 0.028, dark, 14, 9); }),
    ],
    tail: { at: [0, -0.01, -0.38], draw: (g) => g.ball(0, 0, -0.15, 0.065, 0.034, 0.2, dark, 14, 10) },
    holds: { at: [0, -0.19, 0.14], when: 'float', draw: (g) => { const shell = of('gloss', rgb('#F4A6A0')); g.ball(0, 0, 0, 0.075, 0.032, 0.066, shell, 14, 8); for (let i = -2; i <= 2; i++) g.tube((t) => [i * 0.026 * (0.3 + t), -0.026 - Math.sin(t * PI) * 0.006, -0.05 + t * 0.1], 0.006, shade(shell, 0.82), 6, 5); } },
    stances: { walk: { y: 0.09, front: -0.5, hind: 1.1 }, swim: { y: 0.075, tip: -0.12, front: 1.0, hind: 1.2, tail: 0.1 }, float: { y: 0.095, tip: 0.34, roll: PI, nod: -0.25, turn: PI, front: 0.75, hind: 0.35, spread: -0.25 } },
    picture: { pose: 'float', turn: 2.55 },
  };
};

// ---------- red panda ----------
const redPanda = (): Animal => {
  const fur = rgb('#CE5F2B'), dark = rgb('#40252C'), white = rgb('#FFF3E4'), light = rgb('#EFA468');
  return {
    body: (g) => { g.ball(0, 0, 0, 0.175, 0.17, 0.3, fur, 24, 18); g.ball(0, -0.048, 0.01, 0.15, 0.135, 0.27, dark, 20, 14); },
    head: {
      at: [0, 0.15, 0.3],
      draw: (g, asleep) => {
        g.ball(0, 0, 0, 0.2, 0.165, 0.16, fur, 28, 18);
        for (const s of SIDES) {
          g.with(M4.of(M4.move(s * 0.145, 0.135, -0.015), M4.rz(s * -0.5)), (q) => { q.ball(0, 0, 0, 0.07, 0.078, 0.034, white, 16, 11); q.ball(0, -0.012, 0.02, 0.042, 0.05, 0.02, dark, 12, 8); });
          g.ball(s * 0.115, -0.055, 0.068, 0.072, 0.07, 0.075, white, 16, 11);
          g.with(M4.of(M4.move(s * 0.078, 0.085, 0.118), M4.rz(s * 0.35)), (q) => q.ball(0, 0, 0, 0.034, 0.02, 0.02, white, 12, 8));
          g.with(M4.of(M4.move(s * 0.083, -0.03, 0.137), M4.rz(s * 0.24)), (q) => q.ball(0, 0, 0, 0.02, 0.058, 0.014, shade(fur, 0.78), 10, 9)); // the red line under each eye
        }
        g.ball(0, -0.055, 0.125, 0.066, 0.05, 0.062, white, 16, 11);
        g.ball(0, -0.034, 0.184, 0.026, 0.018, 0.016, NOSE, 11, 8);
        eyes(g, 0.078, 0.025, 0.143, 0.026, asleep);
        smile(g, -0.064, 0.183, 0.018);
      },
    },
    limbs: [...both('front', [0.105, -0.07, 0.19], leg(0.31, 0.062, dark)), ...both('hind', [0.11, -0.07, -0.18], leg(0.31, 0.068, dark))],
    tail: { at: [0, 0.045, -0.26], draw: (g) => g.tube((t) => [0, 0.02 + Math.sin(t * 2.3) * 0.07, -t * 0.56], (t) => (0.05 + Math.sin(Math.min(1, t * 1.15) * PI * 0.78) * 0.055) * tip(t), (_, v) => (v > 0.93 ? dark : Math.floor(v * 9) % 2 ? light : fur), 36, 14) },
    stances: {
      walk: { y: 0.38 },
      sit: { y: 0.3, tip: -0.78, front: 0.1, hind: -1.3, tail: 0.25, curl: 0.6 },
      sleep: { y: 0.16, tip: 0.24, nod: 0.12, front: -1.45, hind: 1.4, tail: -0.05, curl: 2.3 },
      tall: { y: 0.51, tip: -1.24, front: -2.35, hind: -0.06, spread: 0.5, tail: -0.25 },
    },
    picture: { pose: 'sit', turn: 0.45 },
  };
};

// ---------- fox ----------
const fox = (): Animal => {
  const fur = rgb('#EE8434'), dark = rgb('#4A2C33'), white = rgb('#FFF6EA');
  return {
    body: (g) => { g.ball(0, 0, 0, 0.15, 0.155, 0.32, fur, 24, 18); g.ball(0, -0.02, 0.19, 0.125, 0.145, 0.155, white, 18, 12); g.ball(0, -0.055, -0.02, 0.105, 0.11, 0.26, white, 16, 12); },
    head: {
      at: [0, 0.2, 0.32],
      draw: (g, asleep) => {
        g.ball(0, 0, 0, 0.172, 0.15, 0.145, fur, 26, 16);
        for (const s of SIDES) {
          g.with(M4.of(M4.move(s * 0.092, 0.072, -0.012), M4.rz(s * -0.22)), (q) => { q.with(M4.scale(1, 1, 0.55), (p) => { p.cyl(0, 0, 0, 0.074, 0.13, fur, 0.026, 16); p.cyl(0, 0.125, 0, 0.0275, 0.06, dark, 0.003, 14); }); q.with(M4.of(M4.move(0, 0.01, 0.03), M4.rx(-0.12), M4.scale(1, 1, 0.3)), (p) => p.cyl(0, 0, 0, 0.044, 0.105, C.cream, 0.006, 14)); });
          g.ball(s * 0.09, -0.052, 0.056, 0.085, 0.07, 0.078, white, 16, 11);
        }
        g.with(M4.of(M4.move(0, -0.042, 0.12), M4.rx(0.1)), (q) => { q.ball(0, 0.012, 0.03, 0.054, 0.042, 0.1, fur, 16, 11); q.ball(0, -0.014, 0.03, 0.05, 0.034, 0.094, white, 16, 10); });
        g.ball(0, -0.03, 0.247, 0.025, 0.02, 0.018, NOSE, 11, 8);
        eyes(g, 0.077, 0.026, 0.127, 0.024, asleep);
      },
    },
    limbs: [...both('front', [0.085, -0.06, 0.2], leg(0.39, 0.043, fur, dark)), ...both('hind', [0.09, -0.06, -0.2], leg(0.39, 0.052, fur, dark))],
    tail: { at: [0, 0.03, -0.28], draw: (g) => g.tube((t) => [0, Math.sin(t * 2.6) * 0.05, -t * 0.54], (t) => (0.03 + Math.sin(Math.min(1, t * 1.08) * PI * 0.86) * 0.085) * tip(t), (_, v) => (v > 0.72 ? white : fur), 30, 14) },
    stances: {
      walk: { y: 0.45, tail: 0.3 },
      sit: { y: 0.34, tip: -0.82, front: 0.06, hind: -1.3, tail: 0.3, curl: 0.9 },
      sleep: { y: 0.14, tip: 0.22, nod: 0.1, front: -1.45, hind: 1.4, curl: 2.35 },
      pounce: { y: 0.5, tip: 0.3, nod: 0.25, front: -0.7, hind: 0.7, tail: -0.6 },
    },
    picture: { pose: 'sit', turn: 0.45 },
  };
};

// ---------- monkey ----------
const monkey = (): Animal => {
  const fur = rgb('#8A5636'), dark = rgb('#5E3826'), skin = of('skin', rgb('#F3CFA6'));
  return {
    body: (g) => { g.ball(0, 0, 0, 0.135, 0.14, 0.225, fur, 22, 16); g.ball(0, -0.04, 0.02, 0.105, 0.11, 0.185, skin, 18, 12); },
    head: {
      at: [0, 0.16, 0.2],
      draw: (g, asleep) => {
        g.ball(0, 0, 0, 0.17, 0.162, 0.15, fur, 26, 17);
        for (const s of SIDES) { g.ball(s * 0.17, 0.005, -0.005, 0.055, 0.06, 0.03, fur, 14, 9); g.ball(s * 0.174, 0.004, 0.014, 0.035, 0.04, 0.02, skin, 12, 8); g.ball(s * 0.055, 0.022, 0.085, 0.08, 0.082, 0.078, skin, 18, 12); }
        g.ball(0, -0.058, 0.096, 0.098, 0.068, 0.07, skin, 20, 12);
        g.ball(0, -0.028, 0.163, 0.02, 0.013, 0.012, dark, 10, 7);
        eyes(g, 0.06, 0.03, 0.152, 0.025, asleep);
        g.tube((t) => { const a = PI * (1.14 + t * 0.72); return [Math.cos(a) * 0.052, -0.042 + Math.sin(a) * 0.036, 0.163]; }, 0.005, dark, 12, 6);
        for (const [x, r] of [[-0.03, 0.3], [0, 0], [0.03, -0.3]]) g.with(M4.of(M4.move(x, 0.155, 0.035), M4.rz(r)), (q) => q.ball(0, 0.02, 0, 0.018, 0.045, 0.018, dark, 9, 7));
      },
    },
    limbs: [...both('front', [0.1, -0.02, 0.15], leg(0.36, 0.038, fur, skin)), ...both('hind', [0.09, -0.04, -0.15], leg(0.34, 0.045, fur, skin))],
    tail: { at: [0, 0.05, -0.2], draw: (g) => g.tube((t) => { const r = 0.17 * (1 - t * 0.55); return [0, t < 0.45 ? t * 0.7 : 0.315 + Math.sin((t - 0.45) * 9) * r * 0.55, -0.02 - t * 0.5 + (t > 0.45 ? (1 - Math.cos((t - 0.45) * 8)) * 0.1 : 0)]; }, (t) => 0.026 - t * 0.008, fur, 34, 9) },
    stances: {
      walk: { y: 0.37 },
      sit: { y: 0.27, tip: -1.02, front: -0.45, hind: -1.35, tail: 0.5 },
      swing: { y: -0.5, tip: -1.46, front: 3.05, hind: -0.35, tail: 0.4 },
    },
    picture: { pose: 'sit', turn: 0.4 },
  };
};

// ---------- sloth ----------
const sloth = (): Animal => {
  const fur = rgb('#A98F70'), pale = rgb('#F2E0C0'), dark = rgb('#5C4436'), claw = of('gloss', rgb('#EFE3CC'));
  const arm: Draw = (g) => { g.tube((t) => [0, 0.03 - t * 0.36, Math.sin(t * PI) * 0.02], (t) => 0.062 - t * 0.012, fur, 12, 12); g.ball(0, -0.33, 0, 0.055, 0.045, 0.05, fur, 12, 8); for (const x of [-0.028, 0, 0.028]) g.tube((t) => [x, -0.35 - Math.sin(t * 2.6) * 0.055, 0.045 - t * 0.09], 0.0095, claw, 8, 6); };
  return {
    body: (g) => { g.ball(0, 0, 0, 0.19, 0.17, 0.3, fur, 24, 18); g.ball(0, -0.04, 0.02, 0.15, 0.14, 0.24, shade(pale, 0.88), 18, 12); for (let i = 0; i < 7; i++) g.ball(Math.sin(i * 2.4) * 0.1, 0.12 + Math.cos(i * 1.7) * 0.012, -0.2 + i * 0.062, 0.05, 0.05, 0.075, i % 2 ? shade(fur, 0.9) : rgb('#93A06C'), 9, 7); },
    head: {
      at: [0, 0.0, 0.35],
      draw: (g, asleep) => {
        g.ball(0, 0.01, 0, 0.172, 0.158, 0.15, fur, 26, 17);
        g.ball(0, -0.008, 0.045, 0.148, 0.128, 0.122, pale, 24, 15);
        for (const s of SIDES) g.with(M4.of(M4.move(s * 0.082, 0.004, 0.138), M4.ry(s * 0.45), M4.rz(s * -1.05)), (q) => q.ball(0, -0.014, 0, 0.03, 0.062, 0.018, dark, 14, 10));
        eyes(g, 0.066, 0.012, 0.153, 0.021, asleep, C.ink);
        g.ball(0, -0.024, 0.166, 0.032, 0.022, 0.016, dark, 12, 8);
        g.tube((t) => { const a = PI * (1.12 + t * 0.76); return [Math.cos(a) * 0.062, -0.036 + Math.sin(a) * 0.04, 0.152 + Math.abs(Math.sin(a)) * 0.006]; }, 0.0052, dark, 14, 6);
      },
    },
    limbs: [...both('front', [0.13, -0.04, 0.2], arm), ...both('hind', [0.13, -0.04, -0.2], arm)],
    stances: { walk: { y: 0.36 }, hang: { y: -0.43, roll: PI, front: -0.16, hind: 0.16, spread: -0.18 }, nap: { y: -0.43, roll: PI, nod: 0.35, front: -0.05, hind: 0.05, spread: -0.18 } },
    picture: { pose: 'hang', turn: 1.0 },
  };
};

/** Little dots on an oval body. Each one is an angle from the top and how far along it is, from -1 to 1. */
const dots = (g: MeshBuilder, [rx, ry, rz]: Vec3, where: [number, number][], r: number, c: Rgb) => { for (const [a, v] of where) { const k = Math.sqrt(1 - v * v); g.with(M4.of(M4.move(Math.sin(a) * rx * k, Math.cos(a) * ry * k, rz * v), M4.rz(-a), M4.rx(Math.atan2(v * ry, k * rz))), (q) => q.ball(0, -0.002, 0, r, r * 0.3, r * 1.25, c, 10, 7)); } };
const whiskers = (g: MeshBuilder, x: number, y: number, z: number, long: number) => { for (const s of SIDES) for (const k of [-1, 0, 1]) g.tube((t) => [s * (x + t * long), y + k * 0.016 + t * k * 0.03, z - t * 0.05], 0.0028, C.white, 4, 4); };

// ---------- seal ----------
const seal = (pup: boolean): Animal => {
  const fur = pup ? rgb('#FBF6EE') : rgb('#8C93AC'), pale = pup ? C.white : rgb('#C6CBDA'), dark = pup ? rgb('#E9E0D6') : rgb('#666C88');
  return {
    body: (g) => {
      g.ball(0, 0, 0.1, 0.205, 0.185, 0.34, fur, 24, 18); g.ball(0, -0.012, -0.24, 0.145, 0.125, 0.33, fur, 20, 16); g.ball(0, 0.075, 0.33, 0.155, 0.15, 0.17, fur, 18, 12);
      g.ball(0, -0.035, 0.14, 0.18, 0.162, 0.33, pale, 22, 16);
      if (!pup) g.with(M4.move(0, 0, 0.1), (q) => dots(q, [0.205, 0.185, 0.34], [[0.2, -0.1], [-0.5, 0.15], [0.75, 0.25], [-0.95, -0.25], [1.05, -0.35], [0.35, -0.55], [-0.35, -0.6], [-0.15, 0.4]], 0.024, dark));
    },
    head: {
      at: [0, 0.17, 0.44],
      draw: (g, asleep) => {
        g.ball(0, 0, 0, 0.158, 0.142, 0.152, fur, 26, 16);
        for (const s of SIDES) g.ball(s * 0.044, -0.045, 0.115, 0.06, 0.048, 0.056, pale, 14, 10);
        g.ball(0, -0.012, 0.162, 0.03, 0.021, 0.018, NOSE, 12, 8);
        eyes(g, 0.075, 0.03, 0.127, 0.033, asleep);
        smile(g, -0.042, 0.172, 0.022);
        whiskers(g, 0.07, -0.045, 0.15, 0.1);
      },
    },
    limbs: [
      ...both('front', [0.165, -0.07, 0.2], (g, s) => g.with(M4.of(M4.rz(s * 0.95), M4.rx(0.35)), (q) => q.ball(0, -0.12, 0, 0.026, 0.155, 0.07, dark, 14, 10))),
      ...both('hind', [0.045, -0.02, -0.52], (g, s) => g.with(M4.ry(s * -0.38), (q) => q.ball(0, 0, -0.11, 0.055, 0.02, 0.14, dark, 14, 9))),
    ],
    stances: { walk: { y: 0.19, tip: -0.14, spread: 0.1 }, swim: { y: 0.03, tip: -0.04, front: 0.5, spread: 0.45 }, tall: { y: 0.33, tip: -0.62, nod: -0.32, spread: -0.1 }, sleep: { y: 0.175, tip: 0.04, nod: 0.1, spread: 0.1 } },
    picture: { pose: 'tall', turn: 0.75 },
  };
};

// ---------- flamingo ----------
const flamingo = (chick: boolean): Animal => {
  const pink = chick ? rgb('#C9C4CC') : rgb('#F792AC'), deep = chick ? rgb('#A7A1AE') : rgb('#EC6384'), leg = chick ? rgb('#8F8997') : rgb('#EE7A90'), black = rgb('#3B3040');
  return {
    body: (g) => { g.ball(0, 0, 0, 0.165, 0.155, 0.25, pink, 24, 18); g.with(M4.of(M4.move(0, 0.03, -0.2), M4.rx(0.35)), (q) => { q.ball(0, 0, -0.05, 0.1, 0.065, 0.14, deep, 14, 10); }); g.ball(0, 0.03, 0.16, 0.09, 0.09, 0.1, pink, 14, 10); },
    // The neck belongs to the head, so all of it bends down to the water.
    head: {
      at: [0, 0.06, 0.2],
      draw: (g, asleep) => {
        g.grid((u, t) => { const a = u * PI * 2, r = 0.052 - t * 0.015; return [Math.sin(a) * r, t * 0.64, Math.sin(t * PI * 1.9) * 0.1 + Math.cos(a) * r * (1 + Math.abs(Math.cos(t * PI * 1.9)) * 0.35)]; }, 14, 30, pink); // rings that lie flat, so the bends stay smooth
        g.ball(0, 0.665, 0.012, 0.078, 0.073, 0.092, pink, 20, 13);
        g.with(M4.of(M4.move(0, 0.648, 0.085), M4.rx(0.35)), (q) => q.ball(0, 0, 0.03, 0.036, 0.034, 0.066, chick ? rgb('#8F8997') : rgb('#FFE9D8'), 14, 9));
        g.with(M4.of(M4.move(0, 0.605, 0.158), M4.rx(1.05)), (q) => q.ball(0, 0, 0.012, 0.027, 0.026, 0.05, black, 12, 8));
        eyes(g, 0.055, 0.685, 0.062, 0.019, asleep);
      },
    },
    limbs: [
      ...both('front', [0.145, 0.075, 0], (g) => { g.ball(0, -0.09, -0.03, 0.03, 0.125, 0.19, deep, 16, 12); g.ball(0.002, -0.15, -0.13, 0.024, 0.075, 0.14, chick ? deep : black, 14, 9); g.ball(0, -0.05, 0.02, 0.034, 0.08, 0.14, pink, 14, 9); }),
      ...both('hind', [0.062, -0.1, -0.01], (g) => { g.cyl(0, -0.68, 0, 0.0145, 0.68, leg, 0.018, 9); g.ball(0, -0.34, 0, 0.028, 0.034, 0.028, deep, 10, 7); g.ball(0, -0.675, 0.035, 0.046, 0.014, 0.068, deep, 12, 7); }),
    ],
    stances: { walk: { y: 0.785 }, oneLeg: { y: 0.785, tuck: 1 }, sleep: { y: 0.785, tuck: 1, turn: 2.95, nod: 1.0 }, graze: { y: 0.775, tip: 0.2, nod: 2.5 }, tall: { y: 0.8, tip: -0.15, nod: -0.05, spread: 1.4 } },
    picture: { pose: 'oneLeg', turn: 0.85 },
  };
};

// ---------- deer ----------
const deer = (antlers: boolean): Animal => {
  const fur = rgb('#C58552'), pale = rgb('#FBE9D0'), hoof = of('gloss', rgb('#5A3B34')), horn = of('gloss', rgb('#B4906C'));
  return {
    body: (g) => {
      g.ball(0, 0, 0, 0.17, 0.18, 0.37, fur, 24, 18); g.ball(0, 0.0, 0.2, 0.148, 0.172, 0.19, fur, 18, 13); g.ball(0, -0.05, 0, 0.142, 0.14, 0.32, pale, 18, 14);
      dots(g, [0.17, 0.18, 0.37], [0.45, 0.95, 1.4].flatMap((a, k) => [-0.72, -0.42, -0.12, 0.18].flatMap((v): [number, number][] => [[a, v + k * 0.09], [-a, v + k * 0.09]])), 0.021, C.white);
    },
    head: {
      at: [0, 0.07, 0.29],
      draw: (g, asleep) => {
        g.tube((t) => [0, t * 0.38, t * 0.16], (t) => 0.1 - t * 0.03, fur, 16, 14); g.tube((t) => [0, 0.01 + t * 0.32, 0.045 + t * 0.15], (t) => 0.07 - t * 0.02, pale, 12, 10);
        g.ball(0, 0.42, 0.19, 0.125, 0.115, 0.125, fur, 24, 15);
        g.with(M4.of(M4.move(0, 0.385, 0.29), M4.rx(0.16)), (q) => { q.ball(0, 0.008, 0, 0.066, 0.055, 0.1, fur, 16, 11); q.ball(0, -0.014, 0.01, 0.062, 0.045, 0.096, pale, 16, 10); });
        g.ball(0, 0.396, 0.385, 0.026, 0.021, 0.018, NOSE, 11, 8);
        for (const s of SIDES) g.with(M4.of(M4.move(s * 0.115, 0.49, 0.15), M4.rz(s * -1.05), M4.ry(s * -0.3)), (q) => { q.ball(0, 0.07, 0, 0.048, 0.1, 0.022, fur, 14, 10); q.ball(0, 0.068, 0.012, 0.03, 0.075, 0.016, pale, 12, 9); });
        eyes(g, 0.08, 0.435, 0.272, 0.026, asleep);
        if (antlers) for (const s of SIDES) {
          const at = (t: number): Vec3 => [s * (0.05 + Math.sin(t * 1.9) * 0.17), 0.51 + t * 0.34, 0.15 - Math.sin(t * PI) * 0.06], tine = (from: number, to: Vec3) => { const a = at(from); g.tube((t) => [a[0] + (s * to[0]) * t, a[1] + to[1] * t, a[2] + to[2] * t], (t) => 0.014 - t * 0.007, horn, 6, 7); };
          g.tube(at, (t) => 0.021 - t * 0.011, horn, 16, 9); tine(0.25, [0.0, 0.1, 0.11]); tine(0.55, [0.09, 0.12, 0.03]); tine(0.78, [-0.07, 0.11, 0.02]);
        }
      },
    },
    limbs: [...both('front', [0.088, -0.07, 0.23], leg(0.53, 0.042, fur, hoof)), ...both('hind', [0.092, -0.07, -0.23], leg(0.53, 0.05, fur, hoof))],
    tail: { at: [0, 0.07, -0.34], draw: (g) => { g.ball(0, -0.05, -0.03, 0.042, 0.085, 0.032, fur, 12, 9); g.ball(0, -0.055, -0.045, 0.032, 0.07, 0.024, C.white, 12, 8); } },
    stances: { walk: { y: 0.6 }, graze: { y: 0.58, tip: 0.16, nod: 1.8, front: -0.1 }, sit: { y: 0.23, front: -1.45, hind: 1.45 }, sleep: { y: 0.22, turn: 2.35, nod: 0.95, front: -1.45, hind: 1.45 } },
    picture: { pose: 'walk', turn: 0.75 },
  };
};

// ---------- owl ----------
const owl = (snowy: boolean): Animal => {
  const fur = snowy ? rgb('#F6F1EA') : rgb('#9C7352'), dark = snowy ? rgb('#D9D2D0') : rgb('#74513D'), pale = snowy ? C.white : rgb('#F2DDBB'), beak = of('gloss', rgb('#F0A63C'));
  return {
    body: (g) => {
      g.ball(0, 0, 0, 0.172, 0.23, 0.162, fur, 24, 18); g.ball(0, -0.028, 0.045, 0.14, 0.19, 0.13, pale, 20, 15);
      for (let r = 0; r < 3; r++) for (let i = -1; i <= 1; i++) { const x = (i + (r % 2) * 0.5 - 0.25) * 0.07, y = 0.05 - r * 0.07, k = 1 - (x / 0.14) ** 2 - ((y + 0.028) / 0.19) ** 2; g.ball(x, y, 0.045 + 0.13 * Math.sqrt(Math.max(0, k)) - 0.004, 0.015, 0.021, 0.009, dark, 8, 6); }
    },
    head: {
      at: [0, 0.2, 0.015],
      draw: (g, asleep) => {
        g.ball(0, 0.07, 0, 0.182, 0.15, 0.155, fur, 28, 17);
        for (const s of SIDES) {
          g.ball(s * 0.074, 0.062, 0.072, 0.093, 0.096, 0.085, pale, 20, 13);
          if (!snowy) g.with(M4.of(M4.move(s * 0.12, 0.185, 0), M4.rz(s * -0.5)), (q) => q.ball(0, 0.02, 0, 0.032, 0.068, 0.026, dark, 11, 9));
          if (!asleep) g.ball(s * 0.074, 0.07, 0.135, 0.05, 0.053, 0.028, rgb('#FFC94A'), 18, 11);
        }
        eyes(g, 0.074, 0.07, asleep ? 0.15 : 0.154, 0.032, asleep);
        g.with(M4.of(M4.move(0, 0.025, 0.155), M4.rx(0.25)), (q) => q.ball(0, 0, 0, 0.021, 0.036, 0.022, beak, 11, 9));
      },
    },
    limbs: [
      ...both('front', [0.155, 0.1, -0.01], (g) => { g.ball(0, -0.12, 0, 0.034, 0.16, 0.105, fur, 16, 12); for (let i = 0; i < 4; i++) g.ball(0, -0.25 - (i === 1 ? 0.03 : i === 2 ? 0.015 : 0), 0.055 - i * 0.042, 0.021, 0.11, 0.032, i % 2 ? dark : shade(dark, 1.12), 10, 9); }),
      ...both('hind', [0.062, -0.2, 0.04], (g) => { for (const x of [-0.026, 0, 0.026]) g.ball(x, -0.012, 0.03, 0.014, 0.018, 0.036, beak, 9, 7); }),
    ],
    tail: { at: [0, -0.15, -0.1], draw: (g) => { for (const x of [-0.045, 0, 0.045]) g.ball(x, 0, -0.09, 0.035, 0.016, 0.12, dark, 11, 8); } },
    stances: { walk: { y: 0.1, tip: 1.05, spread: 1.5, hind: 1.3 }, sit: { y: 0.222, tail: -1.15 }, sleep: { y: 0.212, nod: 0.16, tail: -1.15 } },
    picture: { pose: 'sit', turn: 0.3 },
  };
};

// ---------- tiger ----------
const tiger = (): Animal => {
  const fur = rgb('#F0903A'), black = rgb('#3A2A35'), white = rgb('#FFF6EA');
  /** Stripes from the back down the sides, thinner lower down. `u` goes around, `v` along. */
  const striped = (u: number, v: number): Rgb => { const down = Math.abs(Math.atan2(Math.cos(u * PI * 2), -Math.sin(u * PI * 2))) / PI; return Math.sin(v * 46 + Math.sin(u * PI * 4) * 1.1) > 0.25 + down * 1.0 ? black : fur; };
  return {
    body: (g) => { g.with(M4.rx(PI / 2), (q) => q.ball(0, 0, 0, 0.185, 0.41, 0.19, striped, 40, 84)); g.ball(0, -0.055, 0.02, 0.15, 0.147, 0.36, white, 20, 15); g.ball(0, -0.01, 0.27, 0.13, 0.15, 0.14, white, 18, 12); },
    head: {
      at: [0, 0.17, 0.4],
      draw: (g, asleep) => {
        g.ball(0, 0, 0, 0.205, 0.172, 0.165, fur, 28, 18);
        for (const s of SIDES) {
          g.with(M4.of(M4.move(s * 0.142, 0.138, -0.02), M4.rz(s * -0.5)), (q) => { q.ball(0, 0, 0, 0.064, 0.066, 0.034, black, 16, 11); q.ball(0, -0.006, 0.02, 0.042, 0.045, 0.022, white, 12, 9); });
          g.ball(s * 0.118, -0.055, 0.068, 0.078, 0.07, 0.078, white, 16, 11);
          g.ball(s * 0.08, 0.075, 0.115, 0.045, 0.028, 0.036, white, 12, 8);
          for (const [y, long] of [[0.0, 0.055], [-0.045, 0.06]]) g.tube((t) => { const a = 1.28 - t * long * 5; return [s * Math.sin(a) * 0.2, y + t * 0.012, Math.cos(a) * 0.162 + (y < 0 ? 0.018 : 0.003)]; }, (t) => 0.011 * (1 - t * 0.8), black, 8, 7); // cheeks
          g.ball(s * 0.036, -0.062, 0.142, 0.052, 0.042, 0.05, white, 14, 10);
        }
        for (const [y, w] of [[0.098, 0.036], [0.128, 0.056], [0.155, 0.04]]) g.tube((t) => { const x = (t - 0.5) * 2 * w, k = 1 - (x / 0.205) ** 2 - (y / 0.172) ** 2; return [x, y + Math.abs(t - 0.5) * 0.022, 0.165 * Math.sqrt(Math.max(0, k)) + 0.002]; }, (t) => 0.003 + Math.sin(t * PI) * 0.009, black, 12, 7); // forehead
        g.ball(0, -0.03, 0.185, 0.032, 0.021, 0.018, of('gloss', rgb('#E98292')), 12, 8);
        eyes(g, 0.082, 0.03, 0.148, 0.027, asleep);
        smile(g, -0.055, 0.19, 0.021);
        whiskers(g, 0.075, -0.06, 0.165, 0.1);
      },
    },
    limbs: [...both('front', [0.105, -0.07, 0.24], leg(0.36, 0.07, fur, white)), ...both('hind', [0.11, -0.07, -0.24], leg(0.36, 0.076, fur, white))],
    tail: { at: [0, 0.05, -0.36], draw: (g) => g.tube((t) => [0, Math.sin(t * 2.8) * 0.06 + t * t * 0.14, -t * 0.62], (t) => (0.042 - t * 0.008) * tip(t), (_, v) => (v > 0.9 || Math.floor(v * 12) % 3 === 2 ? black : fur), 48, 12) },
    stances: { walk: { y: 0.43 }, sit: { y: 0.35, tip: -0.78, front: 0.08, hind: -1.3, tail: 0.2, curl: 0.8 }, sleep: { y: 0.18, tip: 0.2, nod: 0.12, front: -1.45, hind: 1.42, tail: -0.12, curl: 1.5 }, swim: { y: 0.0, tip: -0.16, front: -0.4, hind: 0.6, tail: 0.15 } },
    picture: { pose: 'sit', turn: 0.45 },
  };
};

// ---------- parrot ----------
const parrot = (main: Rgb, belly: Rgb, band: Rgb, ends: Rgb): Animal => ({
  body: (g) => { g.ball(0, 0, 0, 0.105, 0.165, 0.102, main, 22, 16); g.ball(0, -0.012, 0.028, 0.088, 0.14, 0.084, belly, 18, 13); },
  head: {
    at: [0, 0.15, 0.015],
    draw: (g, asleep) => {
      g.ball(0, 0.05, 0, 0.115, 0.108, 0.112, main, 24, 15);
      for (const s of SIDES) g.ball(s * 0.058, 0.045, 0.045, 0.062, 0.058, 0.062, C.white, 15, 10);
      eyes(g, 0.074, 0.06, 0.092, 0.026, asleep);
      const beak = of('gloss', rgb('#4A4150'));
      g.with(M4.of(M4.move(0, 0.05, 0.105), M4.rx(0.55)), (q) => q.ball(0, 0, 0.022, 0.036, 0.036, 0.058, beak, 14, 10));
      g.with(M4.of(M4.move(0, 0.008, 0.142), M4.rx(1.35)), (q) => q.ball(0, 0, 0, 0.022, 0.02, 0.038, beak, 11, 8));
      for (const [y, z, r] of [[0.155, -0.01, 0.4], [0.145, -0.05, 0.9]]) g.with(M4.of(M4.move(0, y, z), M4.rx(-r)), (q) => q.ball(0, 0.01, 0, 0.018, 0.045, 0.014, main, 9, 7));
    },
  },
  limbs: [
    ...both('front', [0.098, 0.085, -0.01], (g) => { g.ball(0, -0.07, 0, 0.028, 0.1, 0.075, main, 14, 10); g.ball(0, -0.145, -0.01, 0.024, 0.085, 0.068, band, 14, 10); for (let i = 0; i < 3; i++) g.ball(0, -0.225 - (i === 1 ? 0.025 : 0), 0.03 - i * 0.04, 0.018, 0.095, 0.028, i % 2 ? shade(ends, 0.85) : ends, 10, 8); }),
    ...both('hind', [0.04, -0.155, 0.025], (g) => { for (const x of [-0.016, 0.016]) g.ball(x, -0.012, 0.018, 0.013, 0.017, 0.032, of('skin', rgb('#6B6070')), 9, 6); }),
  ],
  tail: { at: [0, -0.115, -0.055], draw: (g) => { g.ball(0, 0, -0.17, 0.04, 0.016, 0.21, main, 13, 11); g.ball(0, 0.006, -0.28, 0.026, 0.014, 0.17, ends, 12, 10); } },
  stances: { walk: { y: 0.08, tip: 1.15, spread: 1.5, hind: 1.3 }, sit: { y: 0.172, tail: -1.2 }, sleep: { y: 0.165, nod: 0.25, tail: -1.2 }, tall: { y: 0.18, tip: -0.1, nod: -0.12, spread: 1.55, tail: -1.1 } },
  picture: { pose: 'sit', turn: 0.55 },
});

const RED = rgb('#E4433C'), BLUE = rgb('#2F7FD6'), YOLK = rgb('#FFC83D');
const ANIMALS: Record<AnimalId, Animal> = {
  penguin: penguin(rgb('#33304A'), rgb('#FFFDF6'), false), otter: otter(), seal: seal(false), flamingo: flamingo(false), redPanda: redPanda(), fox: fox(), deer: deer(true), owl: owl(false),
  monkey: monkey(), sloth: sloth(), tiger: tiger(), parrot: parrot(RED, shade(RED, 1.08), YOLK, BLUE),
};
/** The same animal, looking different: young ones, deer without antlers, a snowy owl and a blue parrot. They move the same way. */
const OTHERS: Partial<Record<AnimalId, Animal>> = { penguin: penguin(rgb('#A9A6B8'), rgb('#C9C7D4'), true), seal: seal(true), flamingo: flamingo(true), deer: deer(false), owl: owl(true), parrot: parrot(BLUE, YOLK, rgb('#2A9FC4'), rgb('#2456A8')) };
const animalOf = (id: AnimalId, other: boolean): Animal => (other && OTHERS[id]) || ANIMALS[id];

export const stanceOf = (id: AnimalId, pose: AnimalPose): Stance => ({ ...STAND, ...(ANIMALS[id].stances[pose] ?? ANIMALS[id].stances.walk) });
export const does = (id: AnimalId, pose: AnimalPose): boolean => pose in ANIMALS[id].stances;
export const holdsIn = (id: AnimalId, pose: AnimalPose): boolean => ANIMALS[id].holds?.when === pose;
/** How far its head is above the middle of its body, and in front of it. */
export const headOf = (id: AnimalId): Vec3 => ANIMALS[id].head.at;

/** What moves on top of the stance: how far through a step the legs are, how far a flipper or paw paddles, and where it looks. */
export interface Moves { step: number; paddle: number; look: number; wag: number }
export interface AnimalJoints { body: Mat4; head: Mat4; limbs: Mat4[]; tail: Mat4 | null; holds: Mat4 | null }
export function animalJoints(id: AnimalId, s: Stance, { step, paddle, look, wag }: Moves = { step: 0, paddle: 0, look: 0, wag: 0 }): AnimalJoints {
  const a = ANIMALS[id], body = M4.of(M4.move(0, s.y, 0), M4.rz(s.roll), M4.rx(s.tip)), at = (p: Vec3) => M4.move(...M4.pt(body, p));
  return {
    body,
    head: M4.of(at(a.head.at), M4.ry(s.turn + look), M4.rx(s.nod)),
    limbs: a.limbs.map(({ at: p, end, side }) => M4.of(at(p), M4.rz(s.roll), M4.rx(end === 'front' ? s.front + step * side + paddle * 0.5 : s.hind - step * side), M4.rz(end === 'front' ? side * (s.spread + paddle) : 0), M4.scale(1, end === 'hind' && side > 0 ? 1 - s.tuck * 0.68 : 1, 1))),
    tail: a.tail ? M4.of(at(a.tail.at), M4.rz(s.roll), M4.rx(s.tail), M4.ry(s.curl + wag)) : null,
    holds: a.holds ? M4.of(body, M4.move(...a.holds.at)) : null,
  };
}

export interface AnimalParts { body: MeshBuilder; awake: MeshBuilder; asleep: MeshBuilder; limbs: MeshBuilder[]; tail: MeshBuilder | null; holds: MeshBuilder | null }
export function animalParts(id: AnimalId, other = false): AnimalParts {
  const a = animalOf(id, other);
  const coat = coatOf(id);
  return { body: build(a.body, coat), awake: build((g) => a.head.draw(g, false), coat), asleep: build((g) => a.head.draw(g, true), coat), limbs: a.limbs.map((l) => build(l.draw, coat)), tail: a.tail ? build(a.tail.draw, coat) : null, holds: a.holds ? build(a.holds.draw) : null };
}
/** The whole animal in one piece, in any pose, for a picture in a book. `more` is what it has on its head. */
export const posedAnimal = (id: AnimalId, pose: AnimalPose, { asleep = false, look = 0, more }: { asleep?: boolean; look?: number; more?: Draw } = {}): MeshBuilder => build((g) => {
  const a = ANIMALS[id], j = animalJoints(id, stanceOf(id, pose), { step: pose === 'walk' ? 0.28 : 0, paddle: 0, look, wag: 0 });
  g.with(j.body, a.body); g.with(j.head, (q) => { a.head.draw(q, asleep); more?.(q); });
  a.limbs.forEach((l, i) => g.with(j.limbs[i], l.draw));
  if (a.tail) g.with(j.tail!, a.tail.draw);
  if (a.holds && holdsIn(id, pose)) g.with(j.holds!, a.holds.draw);
}, coatOf(id));
/** The whole animal in one piece, for its picture. The ones from the trees get a branch. */
export const animalPicture = (id: AnimalId): MeshBuilder => build((g) => {
  const a = ANIMALS[id], { pose, turn } = a.picture, s = stanceOf(id, pose), j = animalJoints(id, s, { step: 0, paddle: 0, look: id === 'sloth' ? -turn : id === 'otter' ? PI - turn : -turn * 0.7, wag: 0 });
  g.with(M4.ry(turn), (q) => {
    q.with(j.body, a.body); q.with(j.head, (p) => a.head.draw(p, false));
    a.limbs.forEach((l, i) => q.with(j.limbs[i], l.draw));
    if (a.tail) q.with(j.tail!, a.tail.draw);
    if (a.holds) q.with(j.holds!, a.holds.draw);
    if (id === 'sloth') q.with(M4.rx(PI / 2), (p) => p.cyl(0, -0.6, 0.02, 0.055, 1.2, of('wood', rgb('#7A5238')), 0.05, 12));
    if (id === 'owl' || id === 'parrot') q.with(M4.of(M4.move(-0.32, -0.045, 0.02), M4.rz(-PI / 2)), (p) => p.cyl(0, 0, 0, 0.045, 0.64, of('wood', rgb('#8A5E40')), 0.04, 12));
  });
}, coatOf(id));
