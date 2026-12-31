import { CONFIG } from '../config';
import { BRAKE, COAST, CROSSOVERS, FALLS, LANDING, mirror, MOVES, P, STAND, STROKES, type Keys, type Pose } from '../data/skateMoves';
import { clamp, M4, type Mat4, type Vec3 } from '../engine/math';
import { ICE_JOINTS } from '../models/avatar';
import { SIDES } from '../models/body';
import { kindOf, partsOf, type Skater } from './skater';

const smooth = (v: number) => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };
const mix = (a: Pose, b: Pose, k: number): Pose => (k <= 0 ? a : k >= 1 ? b : a.map((v, i) => v + (b[i] - v) * k));

/** Her pose at `t`, moving smoothly through all the keys. With `loop` the first one comes again after the last one, at that time. */
export function along(keys: Keys, t: number, loop = 0): Pose {
  const n = keys.length;
  if (n === 1 || (!loop && t <= keys[0][0])) return keys[0][1];
  if (!loop && t >= keys[n - 1][0]) return keys[n - 1][1];
  const key = (i: number): readonly [number, Pose] => { if (loop) { const k = keys[((i % n) + n) % n]; return [k[0] + Math.floor(i / n) * loop, k[1]]; } return keys[clamp(i, 0, n - 1)]; };
  let i = 0;
  while (key(i + 1)[0] <= t) i++;
  const [a, b, c, d] = [key(i - 1), key(i), key(i + 1), key(i + 2)], long = c[0] - b[0], k = (t - b[0]) / long, k2 = k * k, k3 = k2 * k;
  return b[1].map((v, j) => {
    // Where it stops between two keys that are the same, it doesn't swing past them.
    const slope = (p: typeof a, m: typeof a, q: typeof a) => { const before = m[1][j] - p[1][j], after = q[1][j] - m[1][j]; return before * after <= 0 || q[0] === p[0] ? 0 : ((before + after) / (q[0] - p[0])) * long; };
    return (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * slope(a, b, c) + (3 * k2 - 2 * k3) * c[1][j] + (k3 - k2) * slope(b, c, d);
  });
}

/** What her body does right now. */
export function poseOf(s: Skater, calm = false): Pose {
  const { fall } = s;
  if (!fall) return poseIn(s, s.trick);
  const { fall: { drop, scramble, dizzy } } = CONFIG.city.skating, { t } = fall, p = [...mix(poseIn(s, fall.trick), along(FALLS[fall.kind], t), smooth(t / 0.18))], busy = calm ? 0 : smooth(t / 0.12) * (1 - smooth((t - drop[0]) / 0.2)), sway = calm ? 0 : smooth((t - dizzy.from) / 0.2) * (1 - smooth((t - dizzy.to) / 0.2)), a = t * scramble.speed;
  // Running on the spot, with her arms going around.
  p[P.right] += Math.sin(a) * scramble.legs * busy; p[P.left] -= Math.sin(a) * scramble.legs * busy;
  p[P.right + 3] += (0.5 + Math.cos(a) * 0.5) * busy; p[P.left + 3] += (0.5 - Math.cos(a) * 0.5) * busy;
  p[P.armRight] += Math.sin(a * 0.7) * scramble.arms * busy; p[P.armLeft] += Math.cos(a * 0.7) * scramble.arms * busy;
  p[P.twist] += Math.sin(t * 7) * dizzy.sway * 2 * sway; p[P.lean] += Math.cos(t * 7) * dizzy.sway * sway;
  return p;
}
function poseIn(s: Skater, trick: Skater['trick']): Pose {
  const { full, blend, landing } = CONFIG.city.skating;
  const curve = s.crossing > 0 ? along(CROSSOVERS, s.stroke, 2) : mirror(along(CROSSOVERS, (s.stroke + 1) % 2, 2));
  const skating = mix(mix(mix(STAND, COAST, smooth(s.speed / full)), mix(along(STROKES, s.stroke, 2), curve, Math.abs(s.crossing)), smooth(s.push)), BRAKE, smooth(s.brake));
  if (!trick) return skating;
  const { is, t } = trick, { start, keys } = MOVES[is], { ready, main, held, end } = partsOf(is), at = keys.map(([k, p]) => [ready + k * (main - ready), p] as const);
  const all: Keys = kindOf(is) === 'glide'
    ? [[ready * 0.5, start], ...at, [main, keys[keys.length - 1][1]], [main + (end - main) * 0.5, start]]
    : [[ready * 0.65, start], ...at, [main + landing.sink, LANDING.sink], [main + landing.sink * 2.6, LANDING.held], [held, LANDING.held], [end, LANDING.done]];
  return mix(skating, along(all, t), smooth(t / Math.min(blend, ready * 0.65)) * smooth((end - t) / blend));
}

/** Where every piece of her is. The legs and arms are in the order of SIDES, and her right one comes first. */
export interface Stance { trunk: Mat4; arms: Mat4[]; thighs: Mat4[]; shins: Mat4[]; feet: Mat4[]; /** Where each blade touches the ice, or null. */ marks: ([number, number] | null)[]; /** The stars around her head after a fall. */ stars: Mat4 | null }

/** Where she touches the ice when she isn't on her feet: her bottom, back, belly, chest, and the front and back of her head. */
const SOFT: Vec3[] = [[0, 0.41, -0.15], [0, 0.43, -0.18], [0, 0.74, -0.18], [0, 0.46, 0.18], [0, 0.74, 0.17], [0, 1.02, 0.22], [0, 1.12, -0.27]];

/** From the pose to all of her pieces. She is put down so that the lowest blade is exactly on the ice. For people who prefer less motion she never whirls around. */
export function stanceOf(s: Skater, calm: boolean): Stance {
  const { ice, weave, fall: { dizzy } } = CONFIG.city.skating, p = poseOf(s, calm), { fall } = s, { hip, knee, ankle, shoulder, blade } = ICE_JOINTS, on = clamp(p[P.on], 0, 1), { up } = s;
  const spin = calm && s.trick?.is !== 'eagle' ? 0 : s.turned, sway = Math.sin(s.stroke * Math.PI) * s.push;
  const base = M4.of(M4.ry(s.facing + sway * weave.turn), M4.rz(-s.edge - sway * weave.lean), M4.ry(spin), M4.move(0, ICE_JOINTS.hip[1], 0), M4.rx(p[P.tip]), M4.move(0, -ICE_JOINTS.hip[1], 0)), about = (at: Vec3, ...turns: Mat4[]) => M4.of(M4.move(...at), ...turns, M4.move(-at[0], -at[1], -at[2]));
  const legs = SIDES.map((side, i) => {
    const [back, out, turned, bent, toes] = p.slice(i ? P.left : P.right), x = side * hip[0], flat = clamp((i ? on : 1 - on) * 2, 0, 1) * (1 - smooth(up / 0.2)) * (1 - clamp(Math.abs(p[P.tip]) * 4, 0, 1)); // the foot she stands on is flat, and in the air her toes point
    const thigh = about([x, hip[1], 0], M4.rz(side * out), M4.rx(back), M4.ry(side * turned)), shin = M4.of(thigh, about([x, knee, 0], M4.rx(bent)));
    return { thigh, shin, foot: M4.of(shin, about([x, ankle, 0], M4.rx(toes + (-(back + bent) - toes) * flat))) };
  });
  // Both ends of both blades, before she is put down.
  const ends = legs.map(({ foot }, i) => blade.z.map((z) => M4.pt(M4.of(base, foot), [SIDES[i] * hip[0], blade.y, z]))), middle = ends.map(([a, b]) => a.map((v, k) => (v + b[k]) / 2));
  const under = [0, 2].map((k) => (middle[0][k] * (1 - on) + middle[1][k] * on) * p[P.over]), body = M4.of(base, about([0, hip[1], 0], M4.rx(p[P.lean]), M4.ry(p[P.twist]))), touching = fall ? [...SOFT.map((q) => M4.pt(body, q)), ...legs.map((l, i) => M4.pt(M4.of(base, l.thigh), [SIDES[i] * hip[0], knee, 0.06]))] : [], low = Math.min(...ends.flat().map((e) => e[1]), ...touching.map((q) => q[1]));
  const lift = fall ? up - low : up > 0 ? Math.max(-low, up - blade.y) : -low, root = M4.of(M4.move(s.at[0] - under[0], ice + lift, s.at[1] - under[1]), base);
  const trunk = M4.of(root, about([0, hip[1], 0], M4.rx(p[P.lean]), M4.ry(p[P.twist])));
  const arms = SIDES.map((side, i) => { const a = i ? P.armLeft : P.armRight; return M4.of(trunk, about([side * shoulder[0], shoulder[1], 0], M4.ry(-side * p[a + 1]), M4.rz(side * p[a]))); });
  return {
    trunk, arms, thighs: legs.map((l) => M4.of(root, l.thigh)), shins: legs.map((l) => M4.of(root, l.shin)), feet: legs.map((l) => M4.of(root, l.foot)),
    stars: fall && fall.t > dizzy.from && fall.t < dizzy.to ? M4.of(M4.move(...M4.pt(trunk, [0, 1.1, 0])), M4.move(0, dizzy.over, 0), M4.ry(calm ? 0 : fall.t * dizzy.speed)) : null,
    marks: middle.map((m, i) => (up === 0 && Math.min(...ends[i].map((e) => e[1])) + lift < 0.012 ? [s.at[0] - under[0] + m[0], s.at[1] - under[1] + m[2]] : null)),
  };
}
