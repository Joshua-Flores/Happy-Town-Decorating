import { M4 } from '../engine/math';
import type { MeshBuilder } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { badge, crescent, disc, hoop, plate, rnd, soft, STAR } from './bits';
import { posedAnimal } from './animals';
import { lion } from './city';
import { build, C, lit, mixc, PI, rgb, shade } from './palette';

// Things that are only in the pictures of the library books. Fronts face +z, feet at y = 0, unless it says something else.
const SIDES = [-1, 1], WHITE = rgb('#FFFDF6'), ICING = rgb('#F58BB5'), BRASS = of('metal', rgb('#D9A63E')), STEEL = of('steel', rgb('#C9CBD8')), BARK = of('wood', rgb('#8A5E40')), LEAF = of('leaf', rgb('#4FA35C')), DEEP = of('leaf', rgb('#2C7A50')), GLOW = lit(rgb('#FFF3C4'), 0.75);
type Draw = (g: MeshBuilder) => void;

const eye = (g: MeshBuilder, x: number, y: number, z: number, r: number) => { g.ball(x, y, z, r, r * 1.25, r * 0.5, C.ink, 12, 8); g.ball(x - r * 0.3, y + r * 0.45, z + r * 0.4, r * 0.34, r * 0.34, r * 0.2, WHITE, 8, 6); };
const smile = (g: MeshBuilder, y: number, z: number, w: number, thick: number) => g.tube((t) => { const a = PI * (1 + t); return [Math.cos(a) * w, y + Math.sin(a) * w * 0.75, z + Math.abs(Math.sin(a)) * 0.02]; }, thick, C.ink, 12, 6);
/** The moon, with its middle at 0. It is as wide as 2. */
const moon = (shy: boolean): Draw => (g) => {
  g.ball(0, 0, 0, 1, 1, 1, GLOW, 36, 24);
  for (const [a, b, r] of [[0.95, 0.5, 0.2], [-1.0, -0.35, 0.16], [0.75, -0.62, 0.13], [-0.72, 0.75, 0.15], [2.4, 0.2, 0.25], [-2.2, -0.3, 0.2]]) g.with(M4.of(M4.ry(a), M4.rx(-b), M4.move(0, 0, 0.972)), (q) => q.ball(0, 0, 0, r, r, 0.04, lit(rgb('#F2DC9C'), 0.55), 16, 8));
  for (const s of SIDES) { eye(g, s * 0.27, 0.12, 0.95, 0.075); g.ball(s * 0.46, -0.08, 0.875, 0.11, 0.07, 0.03, lit(rgb('#FFAE9E'), shy ? 0.5 : 0.25), 12, 7); }
  if (shy) g.tube((t) => [-0.07 + t * 0.14, -0.15 + Math.sin(t * PI * 2) * 0.018, 0.99], 0.02, C.ink, 10, 6); else smile(g, -0.1, 0.965, 0.14, 0.022);
};
const star = (face: boolean): Draw => (g) => {
  const c = lit(rgb('#FFD85C'), 0.6);
  g.with(M4.move(0, 0, -0.14), (q) => plate(q, STAR, 1, 0.28, c));
  if (face) { for (const s of SIDES) { eye(g, s * 0.2, 0.08, 0.16, 0.065); g.ball(s * 0.36, -0.08, 0.145, 0.085, 0.05, 0.03, lit(rgb('#FF9E7A'), 0.3), 10, 6); } smile(g, -0.08, 0.15, 0.11, 0.02); }
};
/** About as wide as 2, standing on 0. */
const cloud: Draw = (g) => { const c = lit(rgb('#FFFFFF'), 0.12); for (const [x, y, z, r] of [[0, 0.42, 0, 0.48], [-0.55, 0.3, 0.05, 0.34], [0.56, 0.32, 0.03, 0.36], [-0.26, 0.24, 0.26, 0.3], [0.28, 0.22, 0.28, 0.3], [0.9, 0.2, 0, 0.22], [-0.88, 0.19, 0, 0.21]]) g.ball(x, y, z, r, r * 0.86, r * 0.9, c, 20, 14); };
const opener = (g: MeshBuilder, y: number, w: number, h: number) => { for (const s of SIDES) g.box(s * (w / 2), y, 0, 0.1, h, 0.12, BRASS); g.box(0, y + h, 0, w + 0.1, 0.1, 0.12, BRASS); };
/** An elevator that stands by itself, seen from the front, with its doors open. */
const elevatorBox = (open: boolean): Draw => (g) => {
  const inside = lit(rgb('#FFE7B0'), 0.28), wood = rgb('#A8623E');
  g.box(0, 0, -0.9, 1.5, 2.2, 0.08, inside); for (const s of SIDES) g.box(s * 0.75, 0, -0.45, 0.08, 2.2, 0.95, wood); g.box(0, 2.2, -0.45, 1.66, 0.14, 1.06, BRASS); g.box(0, -0.06, -0.45, 1.66, 0.1, 1.06, BRASS);
  opener(g, 0, 1.5, 2.1); if (open) for (const s of SIDES) g.box(s * 0.62, 0.04, 0.01, 0.2, 2.06, 0.05, STEEL);
  g.with(M4.move(0, 2.48, 0.04), (q) => { q.ball(0, 0, 0, 0.17, 0.17, 0.05, rgb('#5B2B52'), 20, 8); q.with(M4.move(0, 0, 0.045), (p) => plate(p, STAR, 0.1, 0.02, GLOW)); });
};
const potato = (glow: number): Draw => (g) => {
  const red = C.red, gold = C.gold, bump = (a: number, y: number) => 1 + 0.42 * Math.max(0, Math.cos(a - 0.1)) * Math.sin(y * 2.4 + 0.9) * (0.55 + 0.45 * Math.cos(y * 7.5)) + 0.1 * Math.max(0, Math.cos(a - 1.2));
  g.grid((u, v) => { const a = u * PI * 2, b = v * PI, r = Math.sin(b) * 0.19 * bump(a, v); return [Math.cos(a) * r, 0.19 + Math.cos(b) * 0.17, Math.sin(a) * r]; }, 32, 16, (u, v) => { const rib = Math.abs(Math.sin(u * PI * 9)) < 0.2; return glow ? lit(mixc(rib ? red : rgb('#FF7A3C'), C.yolk, Math.sin(v * PI) ** 2 * 0.45), glow) : rib ? shade(red, 0.75) : red; });
  g.cyl(0, 0.34, 0, 0.075, 0.035, gold, 0.06, 14); g.cyl(0, 0.005, 0, 0.06, 0.03, gold, 0.075, 14); g.tube((t) => [Math.cos(PI * t) * 0.06, 0.37 + Math.sin(PI * t) * 0.07, 0], 0.008, C.ink, 10, 5); g.cyl(0, -0.1, 0, 0.022, 0.1, gold, 0.012, 8);
};
const toe = (g: MeshBuilder, x: number, z: number) => { const c = rgb('#4E7E3E'); g.ball(x, 0.006, z, 0.045, 0.006, 0.04, c, 12, 5); for (const d of [-0.035, 0, 0.035]) g.ball(x + d, 0.006, z - 0.055 + Math.abs(d) * 0.4, 0.015, 0.006, 0.018, c, 8, 5); };

export const STORY_THINGS = {
  stoneLion: (g) => lion(g, 0),
  /** On the nose of a stone lion that stands in the same place. */
  salt: (g) => { for (let i = 0; i < 9; i++) g.ball((rnd(i) - 0.5) * 0.11, 0.715 + rnd(i + 20) * 0.03, 1.03 + (rnd(i + 40) - 0.5) * 0.05, 0.011, 0.01, 0.011, WHITE, 6, 5); },
  iceSheet: (g) => { g.box(0, -0.03, 0, 10, 0.04, 7, rgb('#D8F0FA')); g.box(0, 0.011, -0.4, 10, 0.004, 0.1, rgb('#E86A6A')); g.box(0, 0, -3.5, 10, 0.85, 0.1, WHITE); g.box(0, 0.85, -3.5, 10, 0.08, 0.16, rgb('#F2B53C')); for (const r of [1.1, 1.18, 1.9]) g.tube((t) => [Math.cos(t * 5) * r - 0.2, 0.014, 0.5 + Math.sin(t * 5) * r * 0.7], 0.008, WHITE, 30, 4); },
  /** A window with New York at night behind it. It hangs with its bottom at 0. */
  cityWindow: (g) => {
    g.box(0, 0, -0.05, 1.9, 1.5, 0.03, lit(rgb('#3B4A9C'), 0.3));
    [[-0.75, 0.6], [-0.48, 0.92], [-0.18, 0.5], [0.12, 1.12], [0.42, 0.72], [0.72, 0.98]].forEach(([x, h], i) => { g.box(x, 0, -0.03, 0.27, h, 0.02, rgb(['#2A2F6B', '#343A7E'][i % 2])); for (let y = 0.08; y < h - 0.08; y += 0.13) for (const d of [-0.07, 0.01, 0.09]) if (rnd(i * 31 + y * 70 + d * 50) > 0.45) g.box(x + d, y, -0.015, 0.035, 0.055, 0.01, GLOW); });
    frame(g);
  },
  skyWindow: (g) => { g.box(0, 0, -0.05, 1.9, 1.5, 0.03, lit(rgb('#7CC4F4'), 0.45)); g.with(M4.of(M4.move(-0.35, 0.85, -0.04), M4.scale(0.32, 0.34, 0.05)), cloud); g.with(M4.of(M4.move(0.5, 0.5, -0.04), M4.scale(0.26, 0.28, 0.05)), cloud); g.ball(0.6, 1.2, -0.03, 0.15, 0.15, 0.02, lit(rgb('#FFE28A'), 0.6), 18, 8); frame(g); },
  moonShy: moon(true),
  moonHappy: moon(false),
  moonThin: (g) => crescent(g, 0, 0, 0, 0.9, GLOW),
  /** From left to right, with its middle at 0. */
  branch: (g) => { g.tube((t) => [-1.7 + t * 3.4, Math.sin(t * 5) * 0.05, Math.cos(t * 4) * 0.03], (t) => 0.085 - t * 0.03, BARK, 16, 9); for (const [x, a] of [[-1.3, 0.7], [-0.2, -0.6], [0.7, 0.8], [1.4, -0.5]]) for (const k of [0, 1]) g.with(M4.of(M4.move(x + k * 0.1, 0.06, 0.02), M4.rz(a + k * 0.9), M4.rx(0.3)), (q) => q.ball(0, 0.15, 0, 0.075, 0.15, 0.02, k ? DEEP : LEAF, 12, 8)); },
  letter: (g) => { g.box(0, 0, 0, 0.3, 0.38, 0.012, WHITE); for (let i = 0; i < 4; i++) g.box(-0.02 + (i % 2) * 0.01, 0.27 - i * 0.06, 0.008, 0.2 - (i % 2) * 0.03, 0.014, 0.004, rgb('#8D84A8')); badge(g, STAR, 0.08, 0.06, 0.008, 0.035, rgb('#F2B53C'), 0.006); },
  postcard: (g) => { g.box(0, 0, 0, 0.3, 0.012, 0.21, WHITE); g.box(0, 0.01, 0, 0.27, 0.006, 0.18, rgb('#F7D9A0')); g.box(0, 0.012, -0.05, 0.27, 0.007, 0.08, rgb('#6CC6E0')); g.ball(0.07, 0.018, -0.045, 0.03, 0.005, 0.03, rgb('#FFD25C'), 12, 5); },
  fireflies: (g) => { for (let i = 0; i < 16; i++) { const r = 0.016 + rnd(i + 60) * 0.012; g.ball((rnd(i) - 0.5) * 4, (rnd(i + 20) - 0.5) * 1.2, (rnd(i + 40) - 0.5) * 1.6, r, r, r, lit(rgb('#F6F38A'), 0.95), 8, 6); } },
  suitcase: (g) => { const c = rgb('#D9693E'); soft(g, 0, 0.02, 0, 0.5, 0.36, 0.18, c, 3); for (const x of [-0.14, 0.14]) g.box(x, 0.015, 0, 0.045, 0.37, 0.19, rgb('#7A3E26')); g.tube((t) => [Math.cos(PI * t) * 0.08, 0.38 + Math.sin(PI * t) * 0.06, 0], 0.014, rgb('#7A3E26'), 10, 6); g.with(M4.move(0.02, 0.19, 0.092), (q) => plate(q, STAR, 0.05, 0.01, C.yolk)); },
  parasol: (g) => { g.cyl(0, 0, 0, 0.03, 2.0, WHITE, 0.03, 10); const n = 10; g.lathe([[1.05, 1.62], [0.8, 1.84], [0.42, 2.0], [0.001, 2.08]], (u) => (Math.floor(u * n) % 2 ? rgb('#F4685E') : WHITE), 40); g.ball(0, 2.1, 0, 0.05, 0.05, 0.05, C.yolk, 10, 7); },
  towel: (g) => { for (let i = 0; i < 6; i++) g.box(0, 0.003, -0.75 + i * 0.3, 0.95, 0.025, 0.3, rgb(['#5AB8D8', '#FFF6EA'][i % 2])); },
  icePop: (g) => { soft(g, 0, 0.1, 0, 0.13, 0.27, 0.06, rgb('#F4685E'), 3); g.box(0, 0.25, 0, 0.126, 0.06, 0.062, rgb('#FFD25C')); g.box(0, 0, 0, 0.032, 0.12, 0.016, rgb('#E3C08A')); },
  /** A small house for a fox, with its name next to the door. */
  foxHouse: (g) => {
    const wall = rgb('#FBE8C8'), roof = rgb('#C9553A'), door = rgb('#3E8C78');
    g.box(0, 0, -0.6, 1.9, 1.35, 1.2, wall); g.box(0, 0, -0.6, 1.96, 0.16, 1.26, rgb('#B98A62'));
    g.add([[-1.15, 1.3, 0.2], [1.15, 1.3, 0.2], [0, 2.25, 0.2], [-1.15, 1.3, -1.4], [1.15, 1.3, -1.4], [0, 2.25, -1.4]], [[0, 1, 2], [3, 5, 4], [0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2], [0, 3, 4], [0, 4, 1]], roof, true);
    g.add([[-0.9, 1.33, 0.215], [0.9, 1.33, 0.215], [0, 2.07, 0.215]], [[0, 1, 2]], wall, true); g.box(0.55, 1.75, -0.9, 0.24, 0.65, 0.24, rgb('#B98A62'));
    g.box(0, 0.05, 0.01, 0.66, 0.95, 0.06, door); g.ball(0, 1.0, 0.01, 0.33, 0.24, 0.035, door, 20, 10); g.ball(0.22, 0.52, 0.06, 0.035, 0.035, 0.03, BRASS, 10, 7); g.box(0, 0.01, 0.35, 0.75, 0.03, 0.42, rgb('#C79A5E'));
    disc(g, 0, 1.62, 0.2, 0.17, 0.04, rgb('#FFE7A0')); hoop(g, 0, 1.62, 0.25, 0.17, 0.022, WHITE);
    // F O X
    g.box(0.66, 0.6, 0.02, 0.46, 0.26, 0.03, WHITE);
    const ink = C.ink, bar = (x: number, y: number, w: number, h: number, turn = 0) => g.with(M4.of(M4.move(x, y, 0.04), M4.rz(turn)), (q) => q.box(0, -h / 2, 0, w, h, 0.01, ink));
    bar(0.5, 0.73, 0.025, 0.15); bar(0.53, 0.793, 0.08, 0.025); bar(0.522, 0.73, 0.06, 0.022); hoop(g, 0.66, 0.73, 0.042, 0.055, 0.013, ink, 18); bar(0.8, 0.73, 0.025, 0.17, 0.6); bar(0.8, 0.73, 0.025, 0.17, -0.6);
  },
  /** On the door and the mat of that house. */
  icing: (g) => { for (const [x, y, z, r] of [[0.24, 0.62, 0.06, 0.05], [0.2, 0.44, 0.055, 0.035], [-0.1, 0.7, 0.05, 0.045], [0.02, 0.55, 0.05, 0.03]]) g.ball(x, y, z, r, r * 1.2, 0.018, ICING, 12, 7); for (const [x, z, r] of [[-0.15, 0.35, 0.07], [0.12, 0.42, 0.05], [0.05, 0.26, 0.04]]) g.ball(x, 0.045, z, r, 0.014, r * 0.8, ICING, 12, 6); },
  emptyPlate: (g) => { g.lathe([[0.001, 0.005], [0.14, 0.005], [0.2, 0.035], [0.205, 0.045], [0.135, 0.02], [0.001, 0.018]], rgb('#A8D8EC'), 30); for (let i = 0; i < 9; i++) g.ball((rnd(i) - 0.5) * 0.2, 0.026, (rnd(i + 9) - 0.5) * 0.2, 0.011, 0.008, 0.01, i % 3 ? rgb('#C98B4E') : ICING, 7, 5); },
  footprints: (g) => { for (let i = 0; i < 6; i++) toe(g, (i % 2 ? 0.07 : -0.07) + Math.sin(i * 0.6) * 0.04, 0.6 - i * 0.24); g.tube((t) => [Math.sin(t * 16) * 0.05, 0.004, 0.65 - t * 1.35], 0.008, rgb('#5C8E48'), 40, 4); },
  /** The wall of an elevator with its buttons, with its bottom left corner near 0. */
  elevatorButtons: (g) => {
    g.box(0, 0, 0, 0.62, 1.08, 0.04, BRASS);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) disc(g, -0.17 + x * 0.17, 0.12 + y * 0.145, 0.018, 0.052, 0.03, y === 3 && x === 1 ? GLOW : WHITE, 18);
    disc(g, 0, 0.915, 0.018, 0.09, 0.03, rgb('#5B2B52'), 24); g.with(M4.move(0, 0.915, 0.05), (q) => plate(q, STAR, 0.06, 0.015, GLOW));
  },
  flyingElevator: (g) => { elevatorBox(true)(g); for (const x of [-0.45, 0, 0.45]) g.with(M4.move(x, -0.2, -0.4), (q) => q.cyl(0, -0.45 + Math.abs(x) * 0.5, 0, 0.005, 0.5 - Math.abs(x) * 0.5, lit(rgb('#FFE7A0'), 0.7), 0.06, 10)); },
  openElevator: elevatorBox(true),
  cloud,
  star: star(false),
  starHappy: star(true),
  eyes: (g) => { for (const s of SIDES) { g.ball(s * 0.13, 0, 0, 0.1, 0.1, 0.04, lit(rgb('#FFD75E'), 0.8), 20, 12); g.ball(s * 0.13, 0, 0.035, 0.045, 0.05, 0.02, C.ink, 14, 9); } },
  /** Over the back of someone who lies down, facing the same way. */
  blanket: (g) => { g.grid((u, v) => { const a = (u - 0.5) * 2.6, r = 0.34 + Math.sin(u * 20) * 0.012; return [Math.sin(a) * r * 1.05, Math.max(0.01, Math.cos(a) * r), -0.5 + v * 0.9]; }, 24, 8, (u, v) => ((Math.floor(u * 8) + Math.floor(v * 4)) % 2 ? rgb('#5A78C8') : rgb('#F6D88A'))); },
  /** Water with the moon in it. */
  pool: (g) => { g.ball(0, 0.0, 0, 1.25, 0.02, 0.62, rgb('#3C5CA8'), 36, 6); g.ball(0.25, 0.014, 0.05, 0.34, 0.012, 0.14, GLOW, 24, 6); for (const [x, z] of [[-0.5, 0.2], [0.8, -0.1]]) g.ball(x, 0.02, z, 0.14, 0.01, 0.09, LEAF, 14, 5); },
  potatoLantern: potato(0),
  potatoLanternLit: potato(0.7),
  bookPile: (g) => { ['#E4639A', '#4F92D6', '#F2B53C', '#5FB48C', '#8D62C9', '#E8683E'].forEach((c, i) => g.with(M4.of(M4.move((rnd(i) - 0.5) * 0.06, i * 0.065, 0), M4.ry((rnd(i + 7) - 0.5) * 0.8)), (q) => { q.box(0, 0, 0, 0.36, 0.06, 0.26, rgb(c)); q.box(0.008, 0.01, 0.006, 0.35, 0.04, 0.262, WHITE); })); },
} satisfies Record<string, Draw>;
/** A fox with a detective hat, and icing on one ear. */
const detective = (): MeshBuilder => {
  const wool = rgb('#8A6A4C'), check = rgb('#6E523A');
  return posedAnimal('fox', 'sit', { more: (q) => {
    q.with(M4.of(M4.move(0, 0.115, -0.005), M4.rx(-0.08)), (p) => { p.lathe([[0.135, 0], [0.13, 0.05], [0.09, 0.095], [0.001, 0.112]], (u) => (Math.floor(u * 14) % 2 ? wool : check), 28); for (const s of SIDES) p.with(M4.of(M4.move(0, 0.008, s * 0.12), M4.rx(s * 0.22)), (o) => o.ball(0, 0, 0, 0.1, 0.01, 0.07, wool, 18, 6)); p.ball(0, 0.115, 0, 0.018, 0.014, 0.018, check, 9, 6); });
    for (const [x, y, r] of [[0.118, 0.175, 0.022], [0.106, 0.15, 0.015]]) q.ball(x, y, 0.03, r, r * 1.1, 0.014, ICING, 10, 7);
  } });
};
export type StoryThingId = keyof typeof STORY_THINGS | 'foxDetective';
export const storyThing = (id: StoryThingId): MeshBuilder => (id === 'foxDetective' ? detective() : build(STORY_THINGS[id]));

function frame(g: MeshBuilder): void { for (const s of SIDES) g.box(s * 0.97, -0.05, 0, 0.1, 1.6, 0.1, WHITE); for (const y of [-0.08, 1.48]) g.box(0, y, 0, 2.04, 0.1, 0.12, WHITE); g.box(0, 0, 0, 0.05, 1.5, 0.05, WHITE); g.box(0, 0.72, 0, 1.9, 0.05, 0.05, WHITE); }
