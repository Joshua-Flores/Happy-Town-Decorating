import { CONFIG } from '../config';
import type { Outdoors } from '../data/types';
import type { Townsperson } from '../data/townsfolk';
import { V, type Vec3 } from '../engine/math';
import { GROWN_UP, KID } from '../models/avatar';
import { pathsOf, type Paths, type Spot } from './paths';
import { heightAt } from './walker';

const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

/** Someone or something people walk around. `her` is you: they hurry out of your way, so nobody can ever block you. */
export interface InTheWay { at: Spot; her?: boolean }

/** One person walking around town. */
export class Passerby {
  at: Spot = [0, 0];
  facing = 0;
  /** Meters walked, and how fast they are going. Both drive their arms and legs. */
  walked = 0;
  pace = 0;
  height = 0;
  velocity: Spot = [0, 0];
  /** The bit of road they are on: from one spot to the next. */
  from = 0;
  to = 0;
  target: Spot = [0, 0];
  stuck = 0;
  /** How many times they have talked to her, so they don't say the same thing twice in a row. */
  said = 0;

  constructor(readonly who: Townsperson, readonly lane: number) {}

  get size(): number { return this.who.size ?? 1; }
  get speed(): number { const { walk } = CONFIG.town.people; return (this.who.grown ? walk.grown : walk.kid) * (this.who.pace ?? 1); }
  get feet(): Vec3 { return [this.at[0], this.height, this.at[1]]; }
  /** Up to the top of the head, in meters. */
  get high(): number { return (this.who.grown ? GROWN_UP : KID).high * this.size; }
}

/** What people need to know about where they walk: the town, or the zoo. */
export interface Walks extends Pick<Outdoors, 'roads' | 'people' | 'keepOff' | 'bridge' | 'low'> { places: Pick<Outdoors['places'][number], 'at'>[] }

/** Everyone who walks around town. They follow the roads, choose a way at each corner, and step around each other and you. */
export class Crowd {
  readonly people: Passerby[];
  private readonly paths: Paths;

  /** `bump` keeps a spot out of everything solid. */
  constructor(private readonly town: Walks, private readonly bump: (to: Spot, from: Spot) => Spot, private readonly random: () => number = Math.random) {
    const { lane: [near, wide] } = CONFIG.town.people, { at, next } = (this.paths = pathsOf(town)), count = town.people.length;
    this.people = town.people.map((who, i) => {
      const p = new Passerby(who, near + (wide - near) * random());
      // Spread evenly over all the roads.
      p.from = Math.floor(((i + 0.5) / count) * at.length);
      p.to = next[p.from][Math.floor(random() * next[p.from].length)];
      this.aim(p);
      p.at = this.bump([...p.target], p.target);
      p.facing = Math.atan2(at[p.to][0] - at[p.from][0], at[p.to][1] - at[p.from][1]);
      p.height = heightAt(town, p.at);
      p.walked = random() * 9;
      return p;
    });
  }

  /** `held` stands still and looks at her, because they are talking or about to. */
  step(dt: number, her: Spot, others: InTheWay[], held: Passerby | null): void {
    if (!dt) return;
    const { people: c } = CONFIG.town, ease = 1 - Math.exp(-dt * c.ease), turn = 1 - Math.exp(-dt * c.turnEase);
    const crowd = [{ at: her, her: true }, ...others];
    for (const p of this.people) {
      let want: Spot = [0, 0];
      if (p !== held) {
        if (Math.hypot(p.target[0] - p.at[0], p.target[1] - p.at[1]) < c.arrive || this.past(p)) this.goOn(p);
        want = this.steer(p, crowd);
        if (this.mustWait(p)) { want = [0, 0]; p.stuck = 0; }
      }
      p.velocity = [p.velocity[0] + (want[0] - p.velocity[0]) * ease, p.velocity[1] + (want[1] - p.velocity[1]) * ease];
      let to: Spot = [p.at[0] + p.velocity[0] * dt, p.at[1] + p.velocity[1] * dt];
      if (p !== held) to = this.keepApart(p, to, crowd, dt);
      to = this.bump(to, p.at);
      const moved = Math.hypot(to[0] - p.at[0], to[1] - p.at[1]), going = Math.hypot(...p.velocity);
      p.at = to;
      // Being pushed aside doesn't count as walking faster.
      const steps = Math.min(moved, p.speed * 1.6 * dt);
      p.walked += steps;
      p.pace += (steps / dt - p.pace) * ease;
      p.height += (heightAt(this.town, to) - p.height) * (1 - Math.exp(-dt * 20));
      const face = p === held ? Math.atan2(her[0] - to[0], her[1] - to[1]) : going > 0.2 ? Math.atan2(p.velocity[0], p.velocity[1]) : p.facing;
      p.facing += wrap(face - p.facing) * turn;
      p.stuck = p !== held && moved < p.speed * dt * 0.25 ? p.stuck + dt : 0;
      if (p.stuck > c.stuck) { p.stuck = 0; [p.from, p.to] = [p.to, p.from]; this.aim(p); }
    }
  }

  /** The person you point at, and how far away they are. */
  hit(from: Vec3, d: Vec3): { person: Passerby; far: number } | null {
    let best: { person: Passerby; far: number } | null = null;
    for (const person of this.people) for (const [part, r] of [[0.3, 0.34], [0.6, 0.36], [0.82, 0.34]]) {
      const c: Vec3 = [person.at[0], person.height + person.high * part, person.at[1]], q = V.sub(c, from), t = V.dot(q, d);
      if (t > 0 && t < CONFIG.town.people.clickFar && V.dot(q, q) - t * t < r * r && t < (best?.far ?? Infinity)) best = { person, far: t };
    }
    return best;
  }

  // ---------- finding the way ----------
  /** On to the next bit of road. They only turn back at a dead end. */
  private goOn(p: Passerby): void {
    const ways = this.paths.next[p.to].filter((n) => n !== p.from), on = ways.length ? ways[Math.floor(this.random() * ways.length)] : p.from;
    p.from = p.to;
    p.to = on;
    this.aim(p);
  }
  /** Walks on the right side of the road, and around whatever stands on it. */
  private aim(p: Passerby): void {
    const { at, width } = this.paths, a = at[p.from], b = at[p.to], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, side = Math.min(p.lane, width[p.to] / 2 - CONFIG.town.body - 0.2);
    p.target = this.bump([b[0] - ((b[1] - a[1]) / l) * side, b[1] + ((b[0] - a[0]) / l) * side], b);
  }
  /** Already beyond the spot they were walking to, because they had to go around someone. */
  private past(p: Passerby): boolean {
    const { at } = this.paths, a = at[p.from], b = at[p.to];
    return (p.at[0] - p.target[0]) * (b[0] - a[0]) + (p.at[1] - p.target[1]) * (b[1] - a[1]) > 0 && Math.hypot(p.at[0] - p.target[0], p.at[1] - p.target[1]) < 1.6;
  }

  /** Whether there is a car at a spot. People wait for it to drive on before they cross. */
  carAt: (spot: Spot) => boolean = () => false;
  private mustWait(p: Passerby): boolean { const x = p.target[0] - p.at[0], z = p.target[1] - p.at[1], l = Math.hypot(x, z) || 1, { ahead } = CONFIG.city.traffic.wait; return this.carAt([p.at[0] + (x / l) * ahead, p.at[1] + (z / l) * ahead]); }
  private near(p: Passerby, crowd: InTheWay[], within: number): (InTheWay & { away: Spot; far: number })[] {
    return [...crowd, ...this.people.filter((o) => o !== p)].flatMap((o) => {
      const away: Spot = [p.at[0] - o.at[0], p.at[1] - o.at[1]], far = Math.hypot(...away);
      return far < within ? [{ at: o.at, her: 'her' in o && o.her, away, far }] : [];
    });
  }
  private steer(p: Passerby, crowd: InTheWay[]): Spot {
    const { notice, dodge } = CONFIG.town.people, x = p.target[0] - p.at[0], z = p.target[1] - p.at[1], l = Math.hypot(x, z) || 1, ahead: Spot = [x / l, z / l], right: Spot = [-ahead[1], ahead[0]];
    let side = 0;
    for (const { away, far } of this.near(p, crowd, notice)) {
      if (-(away[0] * ahead[0] + away[1] * ahead[1]) < far * 0.35) continue; // beside or behind
      side += ((away[0] * right[0] + away[1] * right[1] >= -0.05 ? 1 : -1) * dodge * (notice - far)) / notice;
    }
    const v: Spot = [ahead[0] + right[0] * side, ahead[1] + right[1] * side], long = Math.hypot(...v);
    return long ? [(v[0] / long) * p.speed, (v[1] / long) * p.speed] : [0, 0]; // exactly there already
  }
  /** Never closer than arm's length. Around her they move fast enough to be out of the way even when she runs. */
  private keepApart(p: Passerby, to: Spot, crowd: InTheWay[], dt: number): Spot {
    const { apart, quick } = CONFIG.town.people;
    let [x, z] = to;
    for (const { at, her, far } of this.near(p, crowd, apart + 0.3)) {
      const dx = x - at[0], dz = z - at[1], l = Math.hypot(dx, dz) || 0.01, short = apart - l;
      if (short <= 0) continue;
      const push = Math.min(short, (her ? quick : p.speed) * dt), sideways = far < 0.05 ? 1 : 0.35; // a little to one side, so nobody is pushed along in front of someone
      x += (dx / l - (dz / l) * sideways) * push;
      z += (dz / l + (dx / l) * sideways) * push;
    }
    return [x, z];
  }
}
