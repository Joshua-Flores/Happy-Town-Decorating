/** What she can do on the ice, in the order of the number keys. `kind` says what her body does: whirl around on one spot, fly, or hold still while she glides. */
export const TRICKS = [
  { is: 'spin', name: 'Spin', kind: 'spin' },
  { is: 'jump', name: 'Jump', kind: 'jump' },
  { is: 'pose', name: 'Spiral', kind: 'glide' },
  { is: 'sit', name: 'Sit spin', kind: 'spin' },
  { is: 'camel', name: 'Camel spin', kind: 'spin' },
  { is: 'axel', name: 'Axel', kind: 'jump' },
  { is: 'split', name: 'Split jump', kind: 'jump' },
  { is: 'eagle', name: 'Spread eagle', kind: 'glide' },
] as const;
export type Trick = (typeof TRICKS)[number]['is'];

/** Radians: back (or forward below 0), out to the side (or across the other leg below 0), toes turned out, knee bent, toes pointed. */
type Leg = [back: number, out: number, turned: number, knee: number, toes?: number];
/** Radians: up from her side, and then around to the front. */
type Arm = [up: number, front: number];
interface Body { /** Forward from her hips, and her shoulders turned to the left. */ lean?: number; twist?: number; right: Leg; left: Leg; arms: Arm | [right: Arm, left: Arm]; /** Which foot she stands on: 0 is right, 1 is left. */ on?: number; /** All of her, tipped over forward, or backward below 0. */ tip?: number; /** 1 puts that foot exactly under her, 0 her hips. */ over?: number }
/** All of the above in a row, so that two can be mixed. See `P` for the order. */
export type Pose = readonly number[];
export const P = { lean: 0, twist: 1, right: 2, left: 7, armRight: 12, armLeft: 14, on: 16, over: 17, tip: 18 } as const;
const pose = ({ lean = 0, twist = 0, right, left, arms, on = 0.5, over = 1, tip = 0 }: Body): Pose => {
  const [r, l] = (typeof arms[0] === 'number' ? [arms, arms] : arms) as [Arm, Arm], leg = ([a, b, c, d, e = 0]: Leg) => [a, b, c, d, e];
  return [lean, twist, ...leg(right), ...leg(left), ...r, ...l, on, over, tip];
};
/** What her body does over time. */
export type Keys = readonly (readonly [t: number, pose: Pose])[];

// ---------- skating around ----------
export const STAND = pose({ lean: 0.03, right: [-0.08, 0.04, 0.2, 0.18], left: [-0.08, 0.04, 0.2, 0.18], arms: [0.3, 0.1], over: 0 });
/** Gliding on both feet, knees soft. */
export const COAST = pose({ lean: 0.14, right: [-0.08, 0.05, 0.06, 0.4], left: [-0.28, 0.05, 0.06, 0.44], arms: [[0.95, 0.15], [0.95, 0.3]], over: 0 });
/** Toes in and heels out, to slow down. */
export const BRAKE = pose({ lean: 0.1, right: [-0.3, 0.3, -0.5, 0.62], left: [-0.3, 0.3, -0.5, 0.62], arms: [0.9, 0.7], over: 0 });

const mirrored = (p: Pose): Pose => [p[0], -p[1], ...p.slice(7, 12), ...p.slice(2, 7), p[14], p[15], p[12], p[13], 1 - p[16], p[17], p[18]];
export const mirror = mirrored;

/** Two long strokes, one on each foot: she glides on a bent knee, pushes the other leg out and back, and brings it in again. */
const stroke: [number, Pose][] = [
  [0, pose({ lean: 0.24, right: [-0.16, 0.12, 0.4, 0.62], left: [-0.24, 0.02, 0.06, 0.52], arms: [[1, 0], [1, 0]], on: 0.5, over: 0.6 })],
  [0.25, pose({ lean: 0.32, twist: 0.1, right: [0.5, 0.42, 0.8, 0.08, 0.35], left: [-0.36, 0.02, 0.06, 0.78], arms: [[1, 0.45], [1.05, -0.35]], on: 1, over: 0.6 })],
  [0.55, pose({ lean: 0.26, twist: 0.08, right: [0.82, 0.24, 0.6, 0.18, 0.6], left: [-0.18, 0.02, 0.05, 0.38], arms: [[1.05, 0.4], [1.1, -0.3]], on: 1, over: 0.6 })],
  [0.82, pose({ lean: 0.22, right: [0.12, 0.05, 0.25, 0.85, 0.35], left: [-0.2, 0.05, 0.15, 0.46], arms: [[1, 0.1], [1, 0]], on: 1, over: 0.6 })],
];
export const STROKES: Keys = [...stroke, ...stroke.map(([t, p]) => [t + 1, mirrored(p)] as const)];
/** The same around a curve to the left: her right foot crosses over in front, and her left one pushes under and behind it. */
const around = { lean: 0.24, twist: 0.32, arms: [[1.15, 0.5], [1.15, -0.35]] as [Arm, Arm], over: 0.6 };
export const CROSSOVERS: Keys = [
  [0, pose({ ...around, right: [-0.1, 0.1, 0.3, 0.6], left: [-0.24, 0.03, 0, 0.55], on: 0.5 })],
  [0.25, pose({ ...around, right: [0.3, 0.5, 0.6, 0.08, 0.3], left: [-0.34, 0, 0, 0.74], on: 1 })],
  [0.55, pose({ ...around, right: [0.02, 0.42, 0.25, 0.5, 0.3], left: [-0.2, -0.02, 0, 0.45], on: 1 })],
  [0.82, pose({ ...around, right: [-0.55, -0.12, 0, 0.8, 0.1], left: [-0.1, -0.08, 0.1, 0.5], on: 1 })],
  [1, pose({ ...around, right: [-0.42, -0.38, -0.05, 0.5], left: [0.05, -0.15, 0.2, 0.5], on: 0.5 })],
  [1.25, pose({ ...around, right: [-0.36, -0.25, 0, 0.74], left: [0.36, -0.5, 0.3, 0.06, 0.4], on: 0 })],
  [1.55, pose({ ...around, right: [-0.2, -0.08, 0, 0.45], left: [0.36, -0.28, 0.2, 0.5, 0.4], on: 0 })],
  [1.82, pose({ ...around, right: [-0.16, 0, 0.15, 0.5], left: [-0.1, 0.1, 0.05, 0.8, 0.2], on: 0 })],
];

// ---------- landing ----------
/** Backward on her right foot, with a soft knee, her left leg far behind her and her arms open. Every spin and every jump ends like this. */
const TOUCH = pose({ lean: 0.14, right: [-0.1, 0, 0.05, 0.22, 0.3], left: [0.45, 0.2, 0.3, 0.25, 0.5], arms: [1.15, 0.5], on: 0 });
const SINK = pose({ lean: 0.34, right: [-0.4, 0, 0.05, 0.9], left: [0.8, 0.2, 0.5, 0.08, 0.6], arms: [[1.35, 0.1], [1.3, 0.6]], on: 0 });
const HELD = pose({ lean: 0.3, right: [-0.24, 0, 0.05, 0.5], left: [1.12, 0.2, 0.55, 0.05, 0.6], arms: [[1.4, 0], [1.35, 0.55]], on: 0 });
export const LANDING = { touch: TOUCH, sink: SINK, held: HELD, done: COAST };

// ---------- tricks ----------
/** Her arms and one leg wide, before she turns. */
const WIDE = pose({ lean: 0.16, twist: -0.4, right: [0.75, 0.25, 0.5, 0.15, 0.5], left: [-0.3, 0.02, 0.1, 0.65], arms: [[1.35, 0.5], [1.35, -0.4]], on: 1 });
const HUG: Arm = [0.95, 1.5];

/** `start` is while she gets ready. The times of `keys` go from 0 to 1, over the turns or the flight. */
export const MOVES: Record<Trick, { start: Pose; keys: Keys }> = {
  // Slow and wide, and then arms and leg in: that makes it fast.
  spin: { start: WIDE, keys: (() => {
    const open = pose({ lean: 0.05, right: [-0.75, 0.55, 0.4, 0.12, 0.5], left: [-0.04, 0, 0, 0.1], arms: [1.35, 0.5], on: 1 });
    const high = pose({ right: [-0.24, -0.2, 0, 0.3, 0.6], left: [0, 0, 0, 0.02], arms: [2.5, 0.1], on: 1 });
    return [[0, open], [0.2, open], [0.42, pose({ right: [-0.75, -0.05, 0.1, 1.2, 0.7], left: [0, 0, 0, 0.03], arms: HUG, on: 1 })], [0.6, high], [0.84, high], [1, TOUCH]] as Keys;
  })() },
  // Down on one leg, as if there were a chair, with the other one straight in front.
  sit: { start: WIDE, keys: (() => {
    const low = pose({ lean: 0.62, right: [-1.42, 0.12, 0.3, 0.08, 0.5], left: [-1.3, 0.02, 0, 2.05], arms: [1.25, 1.35], on: 1 });
    return [[0, pose({ lean: 0.2, right: [-0.8, 0.5, 0.4, 0.12, 0.5], left: [-0.3, 0, 0, 0.6], arms: [1.35, 0.5], on: 1 })], [0.22, low], [0.84, low], [1, TOUCH]] as Keys;
  })() },
  // Flat like a table: her body to the front, one leg to the back.
  camel: { start: WIDE, keys: (() => {
    const flat = pose({ lean: 1.28, right: [1.62, 0.05, 0.6, 0.05, 0.6], left: [-0.05, 0, 0, 0.1], arms: [1.45, -0.35], on: 1 });
    return [[0, pose({ lean: 0.5, right: [0.9, 0.15, 0.5, 0.1, 0.6], left: [-0.16, 0, 0, 0.36], arms: [1.4, 0], on: 1 })], [0.2, flat], [0.84, flat], [1, TOUCH]] as Keys;
  })() },
  // A waltz jump: one leg swings through, half a turn.
  jump: { start: pose({ lean: 0.28, right: [0.6, 0.15, 0.3, 0.3, 0.4], left: [-0.42, 0, 0.05, 0.98], arms: [0.85, -0.9], on: 1 }), keys: [
    [0, pose({ lean: 0.05, right: [-0.8, 0.1, 0.1, 0.7, 0.5], left: [0.08, 0, 0, 0.02, 0.5], arms: [1.2, 1.1], on: 1 })],
    [0.45, pose({ lean: 0.06, right: [-0.8, 0.1, 0, 0.08, 0.7], left: [0.7, 0.1, 0.2, 0.1, 0.7], arms: [1.35, 0.4], on: 1 })],
    [1, TOUCH],
  ] },
  // One and a half turns, as thin as a pencil.
  axel: { start: pose({ lean: 0.34, right: [0.75, 0.15, 0.3, 0.25, 0.4], left: [-0.5, 0, 0.05, 1.15], arms: [0.9, -1.1], on: 1 }), keys: (() => {
    const thin = pose({ right: [0, 0, 0, 0.03, 0.8], left: [-0.22, -0.22, 0, 0.32, 0.8], arms: HUG, on: 0 });
    return [[0, pose({ lean: 0.04, right: [-1, 0.05, 0.1, 1.1, 0.5], left: [0.08, 0, 0, 0.02, 0.5], arms: [1.1, 1.3], on: 1 })], [0.28, thin], [0.74, thin], [1, TOUCH]] as Keys;
  })() },
  // Legs as far apart as they go.
  split: { start: pose({ lean: 0.3, right: [0.5, 0.12, 0.3, 0.3, 0.4], left: [-0.46, 0, 0.05, 1.05], arms: [0.85, -0.7], on: 1 }), keys: (() => {
    const wide = pose({ lean: 0.1, right: [-1.45, 0.05, 0.1, 0.03, 0.8], left: [1.4, 0.05, 0.2, 0.04, 0.8], arms: [1.5, 0], on: 0.5 });
    return [[0, pose({ lean: 0.05, right: [-0.8, 0.1, 0.1, 0.5, 0.6], left: [0.08, 0, 0, 0.02, 0.5], arms: [1.2, 0.8], on: 1 })], [0.36, wide], [0.62, wide], [1, TOUCH]] as Keys;
  })() },
  // Her leg high behind her, like a bird.
  pose: { start: pose({ lean: 0.4, right: [0.8, 0.12, 0.5, 0.1, 0.6], left: [-0.2, 0, 0, 0.45], arms: [1.3, 0.1], on: 1 }), keys: [[0, pose({ lean: 0.92, right: [1.8, 0.08, 0.5, 0.03, 0.6], left: [-0.03, 0, 0, 0.06], arms: [1.45, -0.12], on: 1 })]] },
  // Heels to each other and toes apart, sideways around a big curve.
  eagle: { start: pose({ lean: 0.08, right: [-0.2, 0.3, 0.8, 0.45], left: [-0.2, 0.3, 0.8, 0.45], arms: [1.2, 0.2], over: 0 }), keys: [[0, pose({ lean: -0.1, right: [0, 0.5, 1.5, 0.06], left: [0, 0.5, 1.5, 0.06], arms: [1.45, -0.05], over: 0 })]] },
};

// ---------- falling ----------
const down = { over: 0, on: 0.5 };
const STAGGER = pose({ ...down, lean: 0.1, right: [-0.2, 0.2, 0.1, 0.5], left: [-0.2, 0.2, 0.1, 0.5], arms: [1.5, 0] }), GET_UP = pose({ ...down, lean: 0.62, right: [-0.75, 0.22, 0.2, 1.5], left: [-0.75, 0.22, 0.2, 1.5], arms: [1.1, 0.7] });
/** In seconds. First her legs run without getting anywhere and her arms turn like a windmill; then down, a long slide, a moment with stars around her head, and up again. */
export const FALLS: Record<'bottom' | 'belly', Keys> = (() => {
  const flying = pose({ ...down, tip: -0.75, lean: 0.35, right: [-1.5, 0.3, 0.2, 0.15, 0.2], left: [-1.8, 0.35, 0.2, 0.05, 0.2], arms: [2.1, 0.3] }), sliding = pose({ ...down, tip: -0.5, lean: 0.25, right: [-1.65, 0.5, 0.3, 0.1, 0.1], left: [-1.4, 0.45, 0.3, 0.25, 0.1], arms: [1.9, 0.2] }), sitting = pose({ ...down, tip: -0.12, lean: 0.2, right: [-1.42, 0.42, 0.3, 0.12, 0.1], left: [-1.42, 0.42, 0.3, 0.12, 0.1], arms: [0.45, -0.5] });
  const diving = pose({ ...down, tip: 0.95, lean: -0.1, right: [0.3, 0.2, 0.2, 0.4, 0.6], left: [0.5, 0.2, 0.2, 0.7, 0.6], arms: [2.3, 0.4] }), penguin = pose({ ...down, tip: 1.5, lean: -0.32, right: [0.1, 0.25, 0.2, 0.9, 0.6], left: [0.1, 0.25, 0.2, 1.2, 0.6], arms: [1.75, -0.25] }), looking = pose({ ...down, tip: 1.5, lean: -0.6, right: [0.05, 0.2, 0.2, 1.4, 0.6], left: [0.05, 0.2, 0.2, 1.1, 0.6], arms: [2.0, 0.9] });
  const all = (a: Pose, b: Pose, c: Pose): Keys => [[0, STAGGER], [0.42, STAGGER], [0.72, a], [0.95, b], [1.9, b], [2.15, c], [2.75, c], [3.15, GET_UP], [3.6, STAND]];
  return { bottom: all(flying, sliding, sitting), belly: all(diving, penguin, looking) };
})();
