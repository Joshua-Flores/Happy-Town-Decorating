import { CONFIG } from '../config';
import type { City } from '../data/types';
import type { Vec3 } from '../engine/math';

type Spot = [number, number];
const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export class Pigeon {
  at: Spot;
  facing: number;
  /** On its way through the air: from where, and for how long already. */
  flight: { from: Spot; to: Spot; t: number } | null = null;
  private goal: Spot | null = null;
  private next: number;
  constructor(readonly home: City['pigeons'][number], at: Spot, private readonly random: () => number) { this.at = at; this.facing = random() * 6.3; this.next = random() * 3; }

  /** Up in the air it follows a bow from one spot to the other. */
  get feet(): Vec3 { const f = this.flight; return [this.at[0], f ? Math.sin(Math.min(1, f.t) * Math.PI) * CONFIG.city.pigeons.fly.high : 0, this.at[1]]; }

  step(dt: number, scary: readonly Spot[], spot: (home: City['pigeons'][number], away: readonly Spot[]) => Spot, bump: (to: Spot, from: Spot) => Spot): void {
    const { shy, fly, walk } = CONFIG.city.pigeons, turn = (to: Spot) => { this.facing = Math.atan2(to[0] - this.at[0], to[1] - this.at[1]); };
    if (this.flight) {
      const f = this.flight, t = (f.t += dt / fly.seconds), k = t * t * (3 - 2 * t);
      if (t >= 1) { this.at = f.to; this.flight = null; return; }
      this.at = [f.from[0] + (f.to[0] - f.from[0]) * k, f.from[1] + (f.to[1] - f.from[1]) * k];
      return;
    }
    if (scary.some((p) => far(p, this.at) < shy)) { const to = spot(this.home, scary); turn(to); this.goal = null; this.flight = { from: this.at, to, t: -this.random() * 0.12 }; return; }
    if (this.goal) {
      const l = far(this.goal, this.at), k = Math.min(1, (walk.speed * dt) / (l || 1));
      const to: Spot = [this.at[0] + (this.goal[0] - this.at[0]) * k, this.at[1] + (this.goal[1] - this.at[1]) * k], free = bump(to, this.at);
      if (l < 0.02 || far(free, to) > 0.001) this.goal = null; // there, or something is in the way
      this.at = free;
      return;
    }
    if ((this.next -= dt) > 0) return;
    const [soon, late] = walk.every, a = this.random() * Math.PI * 2, to: Spot = [this.at[0] + Math.sin(a) * walk.far, this.at[1] + Math.cos(a) * walk.far];
    this.next = soon + this.random() * (late - soon);
    if (far(to, this.home.at) < this.home.r) { this.goal = to; turn(to); }
  }
}

/** The pigeons on the squares. They walk around and peck, and fly to another spot when she comes close. */
export class Pigeons {
  readonly all: Pigeon[];
  /** `bump` keeps a spot out of everything solid. */
  constructor(flocks: City['pigeons'], private readonly bump: (to: Spot, from: Spot) => Spot, private readonly random: () => number = Math.random) {
    this.all = flocks.flatMap((f) => Array.from({ length: f.count }, () => new Pigeon(f, this.spot(f, []), random)));
  }
  /** Of a few spots in their own corner, the one furthest from anybody. */
  private readonly spot = ({ at, r }: City['pigeons'][number], away: readonly Spot[]): Spot => {
    const tries = Array.from({ length: 7 }, (): Spot => { const a = this.random() * Math.PI * 2, d = Math.sqrt(this.random()) * r, p: Spot = [at[0] + Math.sin(a) * d, at[1] + Math.cos(a) * d]; return this.bump(p, p); });
    const room = (p: Spot) => Math.min(99, ...away.map((q) => far(p, q)));
    return tries.reduce((a, b) => (room(b) > room(a) ? b : a));
  };
  step(dt: number, scary: readonly Spot[]): void { if (dt) for (const p of this.all) p.step(dt, scary, this.spot, this.bump); }
}
