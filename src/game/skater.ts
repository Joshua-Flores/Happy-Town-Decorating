import { CONFIG } from '../config';
import { TRICKS, type Trick } from '../data/skateMoves';
import type { City } from '../data/types';
import { clamp } from '../engine/math';
import { outOf } from '../models/rinkShape';

type Spot = [number, number];
const TURN = Math.PI * 2, wrap = (a: number) => a - TURN * Math.round(a / TURN), smooth = (v: number) => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };
export const kindOf = (is: Trick) => TRICKS.find((t) => t.is === is)!.kind;

/** When each part of a trick is over, in seconds: getting ready, turning or flying, holding the landing, and turning to the front again. */
export function partsOf(is: Trick): { ready: number; main: number; held: number; end: number } {
  const { tricks: { spins, jumps, glides }, gravity, landing } = CONFIG.city.skating;
  if (is in glides) { const { ready, seconds, out } = glides[is as keyof typeof glides], main = ready + seconds; return { ready, main, held: main, end: main + out }; }
  const s = spins[is as keyof typeof spins], j = jumps[is as keyof typeof jumps], ready = (s ?? j).ready, main = ready + (s ? s.seconds : Math.sqrt((8 * j.high) / gravity));
  return { ready, main, held: main + landing.hold, end: main + landing.hold + landing.turn };
}

/** How much of a spin's turning is done at `k`. It starts slowly, gets fast once her arms are in, and slows down when she opens them again. */
const SPUN = (() => {
  const { slow, pull, open } = CONFIG.city.skating.whirl, n = 200, sums = [0];
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; sums.push(sums[i] + smooth(k / 0.1) * (slow + (1 - slow) * smooth((k - pull[0]) / (pull[1] - pull[0]))) * (1 - (1 - slow) * smooth((k - open) / (1 - open)))); }
  return (k: number) => { const at = clamp(k, 0, 1) * n, i = Math.min(n - 1, Math.floor(at)); return (sums[i] + (sums[i + 1] - sums[i]) * (at - i)) / sums[n]; };
})();

/**
 * Her on the ice. Blades only slide the way they point, so she can't go sideways: she leans onto an edge and the edge takes her around, in a wide curve when she is fast and a small one when she is slow.
 * Each push is a stroke, and between them she glides. Angles are radians, 0 is towards +z, and more is to her left.
 */
export class Skater {
  at: Spot;
  /** The way she is going. In a trick her body can point another way: see `turned`. */
  facing: number;
  speed = 0;
  /** How quickly she goes around a curve, in radians per second. */
  curve = 0;
  /** How far she leans into the curve, so that she doesn't fall over. */
  edge = 0;
  /** How much she crosses her feet in a curve: 1 to her left, -1 to her right. Legs are slower than a lean. */
  crossing = 0;
  /** Where she is in her strokes: from 0 to 1 she glides on her left foot, and from 1 to 2 on her right one. */
  stroke = 0;
  /** How much she is pushing, and how much she is slowing down, from 0 to 1. */
  push = 0;
  brake = 0;
  goTo: Spot | null = null;
  /** How fast she wants to go, next to the fastest. */
  pace = 1;
  /** `high` is how far above the ice she was, and `trick` what she was doing. */
  fall: { kind: 'bottom' | 'belly'; t: number; slide: Spot; high: number; trick: Skater['trick']; side: number } | null = null;
  private safe = 0;
  trick: { is: Trick; t: number; /** How fast she came. */ came: number } | null = null;

  constructor(private readonly rink: City['rink'], at: Spot, facing: number) { this.at = [...at]; this.facing = facing; }

  get velocity(): Spot { return this.fall ? this.fall.slide : [Math.sin(this.facing) * this.speed, Math.cos(this.facing) * this.speed]; }
  /** Meters above the ice. She flies like anything that is thrown: quick at the bottom, slow at the top. */
  get up(): number {
    const { trick, fall } = this;
    if (fall) { const { drop, hop } = CONFIG.city.skating.fall, k = clamp((fall.t - drop[0]) / (drop[1] - drop[0]), 0, 1), b = clamp((fall.t - drop[1]) / hop.again, 0, 1); return fall.high * Math.max(0, 1 - (fall.t / drop[1]) ** 2) + hop.first * 4 * k * (1 - k) + hop.then * 4 * b * (1 - b); }
    if (!trick || kindOf(trick.is) !== 'jump') return 0; const { ready, main } = partsOf(trick.is), t = trick.t - ready, left = main - trick.t; return t > 0 && left > 0 ? (CONFIG.city.skating.gravity / 2) * t * left : 0;
  }
  /** How far her body is turned away from where she is going. A whole number of turns once the trick is over. */
  get turned(): number {
    const { fall } = this;
    if (!fall) return this.turned0();
    // Around and around while she slides.
    const { drop, still, turns } = CONFIG.city.skating.fall, k = clamp((fall.t - drop[0]) / (still - drop[0]), 0, 1);
    return fall.side * TURN * turns[fall.kind] * (1 - (1 - k) ** 2.2);
  }
  private turned0(): number {
    const { trick } = this;
    if (!trick) return 0;
    const { spins, jumps } = CONFIG.city.skating.tricks, { ready, main, held, end } = partsOf(trick.is), kind = kindOf(trick.is), { t } = trick;
    if (kind === 'glide') return trick.is === 'eagle' ? (Math.PI / 2) * smooth(t / ready) * (1 - smooth((t - main) / (end - main))) : 0;
    const k = clamp((t - ready) / (main - ready), 0, 1), turns = { ...spins, ...jumps }[trick.is as keyof typeof spins | keyof typeof jumps].turns;
    return TURN * turns * (kind === 'spin' ? SPUN(k) : k - Math.sin(k * TURN) / TURN / 2) + Math.PI * smooth((t - held) / (end - held));
  }
  /** One trick at a time. Returns whether it starts. */
  do(is: Trick): boolean { if (this.trick || this.fall) return false; this.trick = { is, t: 0, came: this.speed }; return true; }
  glideTo([x, z]: Spot): void { const { far, way } = outOf(this.rink, [x, z]), back = Math.max(0, far + CONFIG.city.skating.boards.keep); this.goTo = [x - way[0] * back, z - way[1] * back]; }

  /** The way along the boards from a spot, whichever of the two is closer to `heading`, and how much `heading` goes towards them. */
  private along(spot: Spot, heading: number): { way: number; into: number } {
    const { way: [x, z] } = outOf(this.rink, spot), n = Math.atan2(x, z), off = wrap(heading - n);
    return { way: n + (off < 0 ? -Math.PI / 2 : Math.PI / 2), into: Math.cos(off) };
  }
  /** Moves her a little, but never off the ice. */
  nudge([x, z]: Spot): void { this.at = [this.at[0] + x, this.at[1] + z]; this.stay(); }
  private stay(): boolean { const { far, way } = outOf(this.rink, this.at); if (far <= 0) return false; this.at = [this.at[0] - way[0] * far, this.at[1] - way[1] * far]; return true; }

  // ---------- falling ----------
  /** Whether somebody can make her fall right now. Just after she has got up again nobody can. */
  get steady(): boolean { return !this.fall && this.safe <= 0; }
  /** Down she goes, on her bottom or on her belly, sliding this way. Nobody gets hurt. */
  tumble(slide: Spot, kind: 'bottom' | 'belly'): void {
    const { trick, up } = this;
    this.fall = { kind, t: 0, slide, high: up, trick, side: this.curve < 0 ? -1 : 1 };
    this.facing += this.turned0(); this.trick = this.goTo = null; this.speed = this.curve = 0;
  }
  private slip(dt: number): void {
    const c = CONFIG.city.skating.fall, f = this.fall!, slow = Math.exp(-dt * c.slow);
    f.slide = [f.slide[0] * slow, f.slide[1] * slow];
    this.at = [this.at[0] + f.slide[0] * dt, this.at[1] + f.slide[1] * dt];
    const { way } = outOf(this.rink, this.at), out = f.slide[0] * way[0] + f.slide[1] * way[1];
    if (this.stay() && out > 0) f.slide = [f.slide[0] - way[0] * out * 1.6, f.slide[1] - way[1] * out * 1.6]; // she bounces off the boards
    for (const k of ['push', 'brake', 'edge', 'crossing'] as const) this[k] *= Math.exp(-dt * 8);
    if ((f.t += dt) >= c.end) { this.fall = null; this.safe = c.safe; }
  }

  /** `want` is the way the keys say, or null without keys. */
  step(dt: number, want: Spot | null): void {
    this.safe -= dt;
    if (this.fall) { this.slip(dt); return; }
    const c = CONFIG.city.skating, { trick } = this, top = c.speed * this.pace;
    if (want) this.goTo = null;
    let to = this.facing, pace = 0;
    if (want) { to = Math.atan2(want[0], want[1]); pace = top; }
    else if (this.goTo && !trick) { const dx = this.goTo[0] - this.at[0], dz = this.goTo[1] - this.at[1], far = Math.hypot(dx, dz); if (far < c.near) this.goTo = null; else { to = Math.atan2(dx, dz); pace = Math.min(top, far * c.arrive); } }
    // Before she gets to the boards she curves along them.
    if (!this.goTo && this.speed > 0.2) { const ahead = this.speed * c.boards.ahead, next: Spot = [this.at[0] + Math.sin(this.facing) * ahead, this.at[1] + Math.cos(this.facing) * ahead]; if (outOf(this.rink, next).far > 0) { const { way } = this.along(this.at, this.facing); if (!want || this.along(this.at, to).into > 0) to = way; } }

    const flying = this.up > 0, off = wrap(to - this.facing);
    let most = Math.min(c.pivot, c.grip / Math.max(this.speed, 0.3)), steer = clamp(off * c.steer, -most, most);
    if (trick) {
      const { ready, main } = partsOf(trick.is), kind = kindOf(trick.is);
      if (kind === 'spin') this.speed += trick.t < main ? -this.speed * (1 - Math.exp(-dt * c.whirl.stop)) : (Math.max(c.landing.least, trick.came * c.landing.keep) - this.speed) * (1 - Math.exp(-dt * 5));
      else if (this.speed < c.least && !flying) this.speed += (c.least - this.speed) * (1 - Math.exp(-dt * 5));
      if (kind === 'glide' && Math.abs(off) < 0.05) steer = c.tricks.glides[trick.is as keyof typeof c.tricks.glides].curve * smooth(trick.t / ready); else { most *= 0.6; steer = clamp(steer, -most, most); }
      this.push += -this.push * (1 - Math.exp(-dt * 8)); this.brake += -this.brake * (1 - Math.exp(-dt * 8));
    } else {
      // Only a turn that isn't too sharp lets her push. For a sharp one she slows down first.
      const good = pace * Math.max(c.sharp, Math.cos(off)), slower = this.speed > good + 0.25 && pace > 0, pushing = pace > 0 && !slower;
      if (pushing && this.push < 0.05 && this.speed < 1) this.stroke = this.stroke < 1 ? 1 : 0;
      this.push += ((pushing ? 1 : 0) - this.push) * (1 - Math.exp(-dt * 6));
      this.brake += ((slower ? Math.min(1, (this.speed - good) / 1.5) : 0) - this.brake) * (1 - Math.exp(-dt * 7));
      if (this.push > 0.02) this.stroke = (this.stroke + dt / (c.strokes.first + (c.strokes.seconds - c.strokes.first) * Math.min(1, this.speed / c.speed))) % 2;
      const s = this.stroke % 1, force = s < c.strokes.push ? Math.sin((s / c.strokes.push) * Math.PI) : 0;
      if (pushing) this.speed += (good - this.speed) * (1 - Math.exp(-dt * c.strokes.force * force));
      if (slower) this.speed = Math.max(good, this.speed - c.stop * dt);
      this.speed *= Math.exp(-dt * (pace ? c.slide : c.coast));
    }
    if (!flying) { this.curve += (steer - this.curve) * (1 - Math.exp(-dt * c.lean)); this.facing += this.curve * dt; }

    this.at = [this.at[0] + Math.sin(this.facing) * this.speed * dt, this.at[1] + Math.cos(this.facing) * this.speed * dt];
    if (this.stay()) {
      // Along the boards, with what is left of her speed.
      const { into } = this.along(this.at, this.facing), { way } = this.along(this.at, pace ? to : this.facing); // the same way around as she wants to go
      if (into > 0) { this.speed *= Math.sqrt(Math.max(0, 1 - into * into)); if (!flying) this.facing += clamp(wrap(way - this.facing), -1, 1) * (1 - Math.exp(-dt * c.boards.turn)); }
    }
    if (!flying) this.edge += (Math.atan((this.speed * this.curve) / c.gravity) - this.edge) * (1 - Math.exp(-dt * c.lean * 2));
    this.crossing += (Math.sign(this.edge) * smooth((Math.abs(this.edge) - c.cross.from) / (c.cross.full - c.cross.from)) - this.crossing) * (1 - Math.exp(-dt * c.cross.ease));
    if (trick && (trick.t += dt) >= partsOf(trick.is).end) this.trick = null;
  }
}
