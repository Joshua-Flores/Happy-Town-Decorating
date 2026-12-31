import { CONFIG } from '../config';

/** Where a model is during the show. `posing` goes from 0 to 1 and back while she stands at the end of the runway. */
export interface OnRunway { at: [number, number]; facing: number; walked: number; pace: number; posing: number }

const { speed, pose, turn, aside, from, to } = CONFIG.fashion.show;
const way = to - from, going = way / speed;
/** Seconds from the curtain to the end of the runway, the pose there, and back again. */
const one = going + pose + going;
/** The next one starts when the one before her turns around. */
const starts = (n: number) => n * (going + pose - turn);
/** Seconds until the last one is back. */
export const showSeconds = (models: number): number => starts(models - 1) + one;
/** Who everybody is looking at. */
export const starOf = (t: number, models: number): number => Math.max(0, Math.min(models - 1, Math.floor(t / (going + pose - turn))));

/** Where model `n` is after `t` seconds, or null before she comes out and once she is back. They walk on the right, so they pass each other with room to spare. */
export function onRunway(n: number, t: number): OnRunway | null {
  const s = t - starts(n), PI = Math.PI;
  if (s < 0 || s > one) return null;
  const middle = to - speed * 0.2, side = (z: number, sign: number) => sign * aside * Math.min(1, Math.max(0, Math.min((z - from) / 1.5, (middle - z) / 1.5)));
  if (s < going) { const z = from + s * speed; return { at: [side(z, -1), z], facing: 0, walked: s * speed, pace: Math.min(1, s * 3, (going - s) * 4), posing: 0 }; }
  if (s < going + pose) { const p = s - going, k = Math.max(0, Math.min(1, (p - (pose - turn)) / turn)); return { at: [0, to], facing: k * k * (3 - 2 * k) * PI, walked: way, pace: 0, posing: Math.min(1, p * 4, Math.max(0, (pose - turn - p) * 4)) }; }
  const b = s - going - pose, z = to - b * speed;
  return { at: [side(z, 1), z], facing: PI, walked: way + b * speed, pace: Math.min(1, b * 3, (going - b) * 4), posing: 0 };
}
