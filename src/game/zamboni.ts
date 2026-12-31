import { CONFIG } from '../config';
import type { City } from '../data/types';
import type { DriveStep } from '../data/zamboni';
import { clamp, type Vec3 } from '../engine/math';
import { outOf } from '../models/rinkShape';
import { WASHER } from '../models/zamboni';

type Spot = [number, number];
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)), far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const towards = (v: number, to: number, by: number) => v + clamp(to - v, -by, by);

/** Which parts of the ice are still dirty, in small squares. */
export class DirtyIce {
  readonly wide: number;
  readonly deep: number;
  /** 0 is not ice, 1 is dirty and 2 is clean. Row after row, from the north west corner. */
  readonly cells: Uint8Array;
  readonly total: number;
  left = 0;
  private readonly size = CONFIG.city.zamboni.square;
  private readonly corner: Spot;

  constructor(rink: City['rink']) {
    const { size } = this, { at, half } = rink;
    this.wide = Math.ceil((half[0] * 2) / size); this.deep = Math.ceil((half[1] * 2) / size);
    this.corner = [at[0] - (this.wide * size) / 2, at[1] - (this.deep * size) / 2];
    this.cells = new Uint8Array(this.wide * this.deep);
    this.total = this.cells.reduce((n, _, i) => { const ice = outOf(rink, this.middle(i)).far < 0; this.cells[i] = ice ? 2 : 0; return n + (ice ? 1 : 0); }, 0);
  }

  middle(i: number): Spot { return [this.corner[0] + ((i % this.wide) + 0.5) * this.size, this.corner[1] + (Math.floor(i / this.wide) + 0.5) * this.size]; }
  /** Where something is on it, from 0 to 1 across and down. */
  part([x, z]: Spot): Spot { return [(x - this.corner[0]) / (this.wide * this.size), (z - this.corner[1]) / (this.deep * this.size)]; }
  dirty([x, z]: Spot): boolean { const { size, wide, deep, corner } = this, a = Math.floor((x - corner[0]) / size), b = Math.floor((z - corner[1]) / size); return a >= 0 && a < wide && b >= 0 && b < deep && this.cells[b * wide + a] === 1; }
  /** All of it gets dirty again. */
  soil(): void { this.cells.forEach((c, i) => { if (c) this.cells[i] = 1; }); this.left = this.total; }
  /** How much is clean, from 0 to 100. It only says 100 when nothing is left. */
  get done(): number { return this.left ? Math.min(99, Math.floor((1 - this.left / this.total) * 100)) : 100; }

  /** Cleans what is under the part that cleans, and nothing next to it. A strip that is too thin to drive back for gets clean by itself: those squares are what this gives back. */
  sweep(at: Spot, facing: number): Spot[] {
    const { from, to, half } = WASHER, { wide, deep, cells, size, corner } = this, sin = Math.sin(facing), cos = Math.cos(facing), mid = (from + to) / 2, c: Spot = [at[0] + sin * mid, at[1] + cos * mid], r = Math.hypot((to - from) / 2, half);
    const range = (k: 0 | 1, n: number) => [Math.max(0, Math.floor((c[k] - r - corner[k]) / size)), Math.min(n - 1, Math.floor((c[k] + r - corner[k]) / size))], [x0, x1] = range(0, wide), [z0, z1] = range(1, deep), fresh: number[] = [], thin: Spot[] = [];
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const i = z * wide + x;
      if (cells[i] !== 1) continue;
      const [p, q] = this.middle(i), dx = p - at[0], dz = q - at[1], along = dx * sin + dz * cos, across = dx * cos - dz * sin;
      if (along > from && along < to && Math.abs(across) < half) { cells[i] = 2; this.left--; fresh.push(i); }
    }
    const around = (i: number) => { const x = i % wide, z = Math.floor(i / wide), all: number[] = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (a || b) all.push(x + a < 0 || x + a >= wide || z + b < 0 || z + b >= deep ? -1 : (z + b) * wide + x + a); return all; };
    while (fresh.length) for (const i of around(fresh.pop()!)) if (i >= 0 && cells[i] === 1 && around(i).filter((k) => k < 0 || cells[k] !== 1).length >= 6) { cells[i] = 2; this.left--; fresh.push(i); thin.push(this.middle(i)); }
    return thin;
  }
  /** The dirty spot that is closest. */
  nearest(from: Spot): Spot | null {
    let best: Spot | null = null, least = Infinity;
    this.cells.forEach((c, i) => { if (c !== 1) return; const m = this.middle(i), d = far(m, from); if (d < least) { least = d; best = m; } });
    return best;
  }
}

/**
 * Driving the Zamboni: from where it is parked onto the ice, all over the ice, and back. It turns towards where she wants to go, and it can turn around on the spot.
 * Two circles, one under its nose and one under its back, keep it between the boards. Angles are radians, and 0 is towards +z.
 */
export class Zamboni {
  at: Spot;
  facing: number;
  /** Meters per second. Below 0 it goes backward. */
  speed = 0;
  /** How far its wheels have rolled, and how far the front ones are turned. */
  rolled = 0;
  steer = 0;
  step: DriveStep = 'paid';
  readonly ice: DirtyIce;
  /** The way a click sent her, and the spot that she clicked. */
  route: Spot[] = [];
  private clicked: Spot | null = null;
  get goTo(): Spot | null { return this.route.length ? this.clicked : null; }
  private stuck = 0;

  constructor(private readonly rink: City['rink'], private readonly home: City['zamboni']) { this.at = [...home.at]; this.facing = home.facing; this.ice = new DirtyIce(rink); }

  /** She gets on. If she stopped before the ice was clean, she goes on from there. */
  start(): void { this.rest(); if (!this.ice.left) this.ice.soil(); this.step = 'out'; }
  /** Back in its spot, as if nobody had touched it. */
  rest(): void { Object.assign(this, { at: [...this.home.at], facing: this.home.facing, speed: 0, steer: 0, route: [] }); }
  /** Some of the ice is clean, but not all of it. */
  get halfway(): boolean { return this.ice.left > 0; }

  /** Just inside the gate. */
  get entrance(): Spot { return this.along(CONFIG.city.zamboni.gate.inside); }
  private along(far: number): Spot { const { at, facing } = this.home; return [at[0] + Math.sin(facing) * far, at[1] + Math.cos(facing) * far]; }
  /** Where the arrow points: the gate, and later where it was parked. While she cleans there is none. */
  get target(): Spot | null {
    const { step } = this, to = step === 'out' ? this.entrance : step === 'park' ? this.home.at : null;
    return to && far(to, this.at) > CONFIG.city.zamboni.arrow.away ? to : null;
  }
  /** The closest dirty spot, once there are only a few left. */
  get lastBit(): Spot | null { const { step, ice } = this; return step === 'clean' && ice.left / ice.total < CONFIG.city.zamboni.lastBits ? ice.nearest(this.at) : null; }

  /** A click: it drives there. Through the gate if it has to. */
  driveTo(to: Spot): void {
    const { body } = CONFIG.city.zamboni, off = !this.onIce;
    if (this.step === 'parking' || this.step === 'paid') return;
    const parked = far(to, this.home.at) < 4;
    const inside = (p: Spot): Spot => { const { far: out, way } = outOf(this.rink, p), k = Math.max(0, out + body.r + 0.02); return [p[0] - way[0] * k, p[1] - way[1] * k]; };
    const l = far(to, this.at) || 1, d: Spot = [(to[0] - this.at[0]) / l, (to[1] - this.at[1]) / l], { far: out, way: [u, v] } = outOf(this.rink, to);
    let spots: Spot[] = [parked ? [...this.home.at] : inside(to)];
    // It cleans with its back, so it has to drive over a dirty spot and past it. Next to the boards there is no room for that, so there it follows them.
    if (!parked && !off && this.ice.dirty(to)) {
      const { over, close, along } = CONFIG.city.zamboni, from = (way: Spot, k: number) => inside([to[0] + way[0] * k, to[1] + way[1] * k]), nose: Spot = [Math.sin(this.facing), Math.cos(this.facing)];
      if (out > -along.near) { const s = d[0] * -v + d[1] * u < 0 ? -1 : 1, way: Spot = [-v * s, u * s]; spots = [from(way, -along.before), from(way, 0), from(way, along.before)]; if (l < along.before) spots.shift(); }
      else if (l < close.far && Math.abs(wrap(Math.atan2(...d) - this.facing)) > close.aim) spots = [from(nose, close.away), from(nose, 0), from(nose, -over)];
      else spots.push(from(d, over));
    }
    this.clicked = parked ? this.home.at : inside(to);
    this.route = off === parked ? spots : [this.entrance, ...spots];
    this.stuck = 0;
  }

  private get ends(): Spot[] { const { axle } = CONFIG.city.zamboni.body, sin = Math.sin(this.facing), cos = Math.cos(this.facing); return [1, -1].map((s): Spot => [this.at[0] + sin * axle * s, this.at[1] + cos * axle * s]); }
  get onIce(): boolean { const { r } = CONFIG.city.zamboni.body; return this.ends.every((p) => outOf(this.rink, p).far < -r + 0.05); }

  /** How far a circle has to move to be on the ice, or between the gate and its spot. */
  private fix(p: Spot): Spot {
    const { body: { r, axle }, gate } = CONFIG.city.zamboni, { far: out, way } = outOf(this.rink, p), k = out + r;
    if (k <= 0) return [0, 0];
    const { at, facing } = this.home, sin = Math.sin(facing), cos = Math.cos(facing), dx = p[0] - at[0], dz = p[1] - at[1], a = dx * sin + dz * cos, b = dx * cos - dz * sin, room = gate.wide / 2 - r;
    const da = clamp(a, -axle - 0.25, gate.inside) - a, db = clamp(b, -room, room) - b;
    return Math.hypot(da, db) < k ? [da * sin + db * cos, da * cos - db * sin] : [-way[0] * k, -way[1] * k];
  }
  /** Pushes it away from the boards. False if it doesn't fit. */
  private fit(): boolean {
    for (let n = 0; n < 6; n++) { let off = 0; for (const i of [0, 1]) { const [x, z] = this.fix(this.ends[i]); this.at = [this.at[0] + x, this.at[1] + z]; off += Math.hypot(x, z); } if (off < 0.001) return true; }
    return this.ends.every((p) => Math.hypot(...this.fix(p)) < 0.03);
  }

  /** `push` is where she steers with the keys. Gives back the thin strips that got clean by themselves. */
  move(dt: number, push: Spot | null): Spot[] {
    const c = CONFIG.city.zamboni, { home } = this;
    if (this.step === 'paid') return [];
    if (this.step === 'parking') {
      // The last bit goes by itself, with its nose the way it is.
      const nose = Math.cos(this.facing - home.facing) >= 0 ? home.facing : home.facing + Math.PI, k = 1 - Math.exp(-dt * c.park.ease), was = this.at;
      this.at = [was[0] + (home.at[0] - was[0]) * k, was[1] + (home.at[1] - was[1]) * k]; this.facing += wrap(nose - this.facing) * k; this.steer *= 1 - k; this.speed *= 1 - k;
      this.rolled += far(was, this.at) * Math.sign(this.speed || 1);
      if (far(this.at, home.at) < 0.04 && Math.abs(wrap(nose - this.facing)) < 0.03) { this.speed = 0; this.step = 'paid'; }
      return [];
    }
    let want: Spot | null = null, slow = 1;
    const { onIce } = this;
    if (push) {
      this.route = [];
      const l = Math.hypot(...push);
      want = [push[0] / l, push[1] / l];
      // Near the gate, on the way back, it finds the middle by itself.
      const to: Spot = onIce && far(this.at, this.entrance) > 1.2 ? this.entrance : home.at, d: Spot = [to[0] - this.at[0], to[1] - this.at[1]], m = Math.hypot(...d), away = far(this.at, home.at);
      // It counts as going there when she steers towards its spot. Right next to the gate, the gate itself is off to one side.
      if (this.step === 'park' && m > 0.1 && away < c.park.help && (want[0] * (home.at[0] - this.at[0]) + want[1] * (home.at[1] - this.at[1])) / away > 0.3) want = [d[0] / m, d[1] / m];
    } else if (this.route.length) {
      const to = this.route[0], d: Spot = [to[0] - this.at[0], to[1] - this.at[1]], l = Math.hypot(...d), last = this.route.length === 1;
      if (l < (last ? c.arrive.near : 1.3)) this.route.shift(); else { want = [d[0] / l, d[1] / l]; slow = clamp(l / c.arrive.slow, 0.35, 1); }
    }
    let turn = 0, goal = 0;
    if (want) {
      const heading = Math.atan2(want[0], want[1]), back = !onIce && Math.cos(heading - this.facing) < -0.1, off = wrap(heading + (back ? Math.PI : 0) - this.facing);
      turn = clamp(off * c.turn.gain, -c.turn.most, c.turn.most);
      goal = (back ? -c.speed.back : c.speed.top) * clamp(Math.cos(off), c.turn.keep, 1) * slow;
    }
    this.speed = towards(this.speed, goal, (Math.abs(goal) < Math.abs(this.speed) || goal * this.speed < 0 ? c.speed.brake : c.speed.up) * dt);
    this.steer += (clamp(turn / c.turn.most, -1, 1) * c.turn.wheels * (this.speed < 0 ? -1 : 1) - this.steer) * (1 - Math.exp(-dt * 8));
    const was = this.at, before = this.facing;
    this.facing = wrap(before + turn * dt);
    if (!this.fit()) { this.facing = before; this.at = [...was]; }
    const from = this.at;
    this.at = [from[0] + Math.sin(this.facing) * this.speed * dt, from[1] + Math.cos(this.facing) * this.speed * dt];
    if (!this.fit()) this.at = from;
    const moved = far(from, this.at), wanted = Math.abs(this.speed) * dt;
    this.rolled += moved * Math.sign(this.speed);
    if (dt && moved < wanted * 0.6) this.speed *= 1 - Math.min(1, dt * 6);
    // Something is in the way of where the click sent her.
    this.stuck = this.route.length && moved < 0.4 * dt && Math.abs(wrap(this.facing - before)) < 0.1 * dt ? this.stuck + dt : 0;
    if (this.stuck > 0.6) { this.route = []; this.stuck = 0; }

    if (this.step === 'out' && this.onIce) this.step = 'clean';
    const thin = this.ice.left ? this.ice.sweep(this.at, this.facing) : [];
    if (this.step === 'clean' && !this.ice.left) this.step = 'park';
    if (this.step === 'park' && far(this.at, home.at) < c.park.near) { this.step = 'parking'; this.route = []; }
    return thin;
  }

  /** How high the ground is there: the ice is a little higher than its spot. */
  private high(p: Spot): number { const { ice } = CONFIG.city.skating, { mat } = CONFIG.city.zamboni, k = clamp(outOf(this.rink, p).far / 1.4, 0, 1); return ice + (mat - ice) * k; }
  /** Where it stands, and how far it tips forward. */
  get stands(): { at: Vec3; tip: number } { const [a, b] = this.ends.map((p) => this.high(p)); return { at: [this.at[0], (a + b) / 2, this.at[1]], tip: Math.atan2(b - a, CONFIG.city.zamboni.body.axle * 2) }; }
}
