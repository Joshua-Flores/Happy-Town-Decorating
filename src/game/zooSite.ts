import { CONFIG } from '../config';
import type { Solid } from '../data/types';
import type { AnimalHome, Zoo } from '../data/zoo';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { TOWN_MODELS, type TownModel } from '../models/town';
import { isZooThing } from '../models/zooThings';
import type { Ground, Obstacle } from './movement';

type Spot = [number, number];

/** Where a home stands, with its front towards the big path: homes outside the path face in, and homes inside it face out. */
export function placeOfHome({ way, inside }: AnimalHome, zoo: Zoo): { at: Spot; turn: number; m: Mat4 } {
  const a = (way * Math.PI) / 180, far = inside ? zoo.insideAt : zoo.homesAt, at: Spot = [Math.sin(a) * far, Math.cos(a) * far], turn = inside ? a : a + Math.PI;
  return { at, turn, m: M4.of(M4.move(at[0], 0, at[1]), M4.ry(turn)) };
}
/** From the zoo into a home's own directions. */
export const seenFrom = ({ at, turn }: { at: Spot; turn: number }, [x, z]: Spot): Spot => { const dx = x - at[0], dz = z - at[1], c = Math.cos(turn), n = Math.sin(turn); return [c * dx - n * dz, n * dx + c * dz]; };

/** The ground of the zoo: round, with the animals' homes and a few round things to walk around. */
export class ZooSite implements Ground {
  readonly start: Ground['start'];
  readonly homes: { home: AnimalHome; at: Spot; turn: number; m: Mat4; sign: Spot }[];
  readonly obstacles: Obstacle[];

  constructor(readonly zoo: Zoo) {
    this.start = zoo.start;
    this.homes = zoo.homes.map((home) => { const p = placeOfHome(home, zoo), s = M4.pt(p.m, [zoo.signAt[0], 0, zoo.signAt[1]]); return { home, ...p, sign: [s[0], s[2]] }; });
    const things = zoo.things.flatMap(({ build, at, scale = 1 }): Obstacle[] => {
      const solid: Solid | undefined = isZooThing(build) ? undefined : (TOWN_MODELS[build] as TownModel).solid?.[0];
      return solid ? [[...at, ('r' in solid ? solid.r : Math.max(...solid.half) * 0.8) * scale]] : [];
    });
    this.obstacles = [[...zoo.keeper.at, 0.35], ...zoo.signs.map((s): Obstacle => [...s.at, 0.2]), ...this.homes.map((h): Obstacle => [...h.sign, 0.5]), ...things];
  }

  /** How far a spot is into a home: less than 1 is over the fence. */
  private into(h: { at: Spot; turn: number }, p: Spot, room: number): { k: number; x: number; z: number } { const [x, z] = seenFrom(h, p), { homeHalf: [w, d] } = this.zoo; return { k: Math.hypot(x / (w + room), z / (d + room)), x, z }; }
  blocked(p: Spot): boolean {
    const { body } = CONFIG.zoo, slack = 1e-4;
    return Math.hypot(...p) > this.zoo.r + slack || this.homes.some((h) => this.into(h, p, body).k < 1 - slack) || this.obstacles.some(([x, z, r]) => Math.hypot(p[0] - x, p[1] - z) < r + body - slack);
  }

  bump(to: Spot, from: Spot): Spot {
    const { body } = CONFIG.zoo, { r } = this.zoo;
    let [x, z] = to;
    for (let again = 0; again < 3; again++) {
      const l = Math.hypot(x, z);
      if (l > r) [x, z] = [(x / l) * r, (z / l) * r];
      for (const h of this.homes) { const { k, x: a, z: b } = this.into(h, [x, z], body); if (k < 1 && k > 0) { const p = M4.pt(h.m, [a / k, 0, b / k]); [x, z] = [p[0], p[2]]; } }
      for (const [ox, oz, room] of this.obstacles) { const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz) || 0.01, k = room + body; if (d < k) [x, z] = [ox + (dx / d) * k, oz + (dz / d) * k]; }
      if (!this.blocked([x, z])) return [x, z];
    }
    // Where two things nearly touch there is no way through, so stay.
    return from;
  }
  step(from: Vec3, to: Spot): Vec3 { const [x, z] = this.bump(to, [from[0], from[2]]); return [x, 0, z]; }

  /** The home she stands in front of and looks at. */
  homeNear([x, , z]: Vec3, yaw: number): AnimalHome | null {
    const { reach, ahead } = CONFIG.zoo, [w, d] = this.zoo.homeHalf, look: Spot = [-Math.sin(yaw), -Math.cos(yaw)];
    const close = this.homes.flatMap((h) => {
      const [a, b] = seenFrom(h, [x, z]), k = Math.hypot(a / w, b / d), away = Math.hypot(a, b) * (1 - 1 / k), to: Spot = [h.at[0] - x, h.at[1] - z], l = Math.hypot(...to);
      return away < reach.home && (to[0] * look[0] + to[1] * look[1]) / l > ahead ? [{ home: h.home, away }] : [];
    });
    return close.sort((a, b) => a.away - b.away)[0]?.home ?? null;
  }
}
