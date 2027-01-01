import { CONFIG } from '../config';
import { DECORATIONS } from '../data/decorations';
import type { ColorId } from '../data/colors';
import type { FurnitureId } from '../data/furniture';
import type { DecorationId, Level, Rope, Spot } from '../data/types';
import { clamp, M4, V, type Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';

/** Anything you can place, on the street or in your house. */
export type ThingId = DecorationId | FurnitureId;
/** `on` is the thing it stands on; then the spot is measured from the middle of that thing, and turns with it. */
export interface Item<K extends ThingId = ThingId> { id: number; kind: K; /** The color she chose. Without one it looks the way it was made. */ color?: ColorId; spot: Spot | { on: number; at: Vec3 }; rot: number; born: number; plate?: Plate }
/** Food she has eaten some of: how many servings are left, when she last ate from it, and whether she is holding its glass. It isn't saved, because it fills up again anyway. */
export interface Plate { left: number; at: number; away: boolean }

export const ropePoint = (r: Rope, z: number): Vec3 => [r.x, r.height - r.sag * (1 - (z / r.end) ** 2), z];
export const placeOf = (level: Level, spot: Spot): Vec3 => ('rope' in spot ? ropePoint(level.ropes[spot.rope], spot.z) : spot.at);

/** The direction you point at, from a spot on the canvas. */
export function ray(view: View, x: number, y: number, width: number, height: number): Vec3 {
  const t = Math.tan(view.fov / 2), d = [((x / width) * 2 - 1) * t * (width / height), (1 - (y / height) * 2) * t, -1];
  return V.norm(M4.pt(M4.of(M4.ry(view.yaw), M4.rx(view.pitch)), d));
}

/** Where a decoration would go if you clicked now. */
export function aim(level: Level, kind: DecorationId, p: Vec3, d: Vec3): Spot {
  const k = DECORATIONS[kind];
  if (k.zone === 'sky') return { at: V.add(p, V.mul(V.norm([d[0], Math.max(0.3, d[1]), d[2]]), CONFIG.skyDistance)) };
  if (k.zone === 'hang') {
    let best = { w: Infinity, rope: 0, z: 0 };
    level.ropes.forEach((r, rope) => {
      for (let s = 0; s <= CONFIG.hangSteps; s++) {
        const z = -r.hangTo + (s / CONFIG.hangSteps) * r.hangTo * 2, q = V.sub(V.add(ropePoint(r, z), [0, -0.5, 0]), p), l = Math.hypot(...q);
        const w = Math.acos(clamp(V.dot(q, d) / l, -1, 1)) + l * CONFIG.hangFarPenalty;
        if (l > CONFIG.hangTooClose && w < best.w) best = { w, rope, z };
      }
    });
    return { rope: best.rope, z: best.z };
  }
  const reach = Math.min(CONFIG.reach, d[1] < -0.02 ? -p[1] / d[1] : 99), flat = V.norm([d[0], 0, d[2]]), dist = Math.max(k.room + 0.7, reach * Math.hypot(d[0], d[2]));
  // Keep clear of the client.
  const c = level.clientAt, keep = k.room * 0.72 + 0.55;
  let x = p[0] + flat[0] * dist, z = p[2] + flat[2] * dist;
  const dx = x - c[0], dz = z - c[2], l = Math.hypot(dx, dz) || 0.01;
  if (l < keep) { x = c[0] + (dx / l) * keep; z = c[2] + (dz / l) * keep; }
  const { placeTo } = level;
  return { at: [clamp(x, -placeTo.x + k.room, placeTo.x - k.room), 0, clamp(z, -placeTo.z + k.room * 0.45, placeTo.z - k.room * 0.45)] };
}

/** What you are pointing at. */
export function hit(level: Level, items: Item<DecorationId>[], p: Vec3, d: Vec3): Item<DecorationId> | 'client' | null {
  let best: { t: number; who: Item<DecorationId> | 'client' } | null = null;
  const test = (c: Vec3, r: number, who: Item<DecorationId> | 'client') => {
    const q = V.sub(c, p), t = V.dot(q, d), miss = Math.sqrt(Math.max(0, V.dot(q, q) - t * t));
    if (t > 0.2 && miss < r && (!best || t < best.t)) best = { t, who };
  };
  for (const i of items) {
    const m = M4.of(M4.move(...placeOf(level, i.spot)), M4.ry(i.rot));
    for (const h of DECORATIONS[i.kind].hit) test(M4.pt(m, h), h[3], i);
  }
  test([level.clientAt[0], 0.8, level.clientAt[2]], 0.55, 'client');
  return (best as { who: Item<DecorationId> | 'client' } | null)?.who ?? null;
}
