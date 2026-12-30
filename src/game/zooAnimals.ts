import { CONFIG } from '../config';
import type { AnimalHome, AnimalId, AnimalPose, Round, Stop } from '../data/zoo';
import { clamp, type Vec3 } from '../engine/math';
import { mixStance, stanceOf, type Moves, type Stance } from '../models/animals';

const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A way to go, measured in meters along it. */
export class Way {
  readonly long: number;
  private readonly points: Vec3[];
  private readonly upTo: number[] = [0];
  constructor(points: Vec3[], readonly closed: boolean) {
    this.points = closed ? [...points, points[0]] : points;
    for (let i = 1; i < this.points.length; i++) this.upTo.push(this.upTo[i - 1] + far(this.points[i - 1], this.points[i]));
    this.long = this.upTo[this.upTo.length - 1];
  }
  private mend(s: number): number { return this.closed && this.long ? ((s % this.long) + this.long) % this.long : clamp(s, 0, this.long); }
  at(s: number): Vec3 {
    const { points, upTo } = this, d = this.mend(s);
    let i = 1;
    while (i < points.length - 1 && upTo[i] < d) i++;
    if (points.length < 2) return [...points[0]];
    const t = (d - upTo[i - 1]) / (upTo[i] - upTo[i - 1] || 1), a = points[i - 1], b = points[i];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  heading(s: number): number { const a = this.at(s), b = this.at(s + 0.25), [p, q] = far(a, b) < 0.01 ? [this.at(s - 0.25), a] : [a, b]; return Math.atan2(q[0] - p[0], q[2] - p[2]); }
  nearest(to: Vec3): number { let best = 0, d = Infinity; for (let s = 0; s < this.long; s += 0.08) { const f = far(this.at(s), to); if (f < d) { d = f; best = s; } } return best; }
  /** How far it is to go from one place to another. */
  between(from: number, to: number): number { return this.closed ? (((to - from) % this.long) + this.long) % this.long : to - from; }
}

/** Bends the corners of a trail. */
function rounded(points: [number, number][], high = 0): Vec3[] {
  const n = points.length, out: Vec3[] = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) {
    const t = k / 6, [a, b, c, d] = [-1, 0, 1, 2].map((j) => points[(i + j + n) % n]), at = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
    out.push([at(0), high, at(1)]);
  }
  return out;
}

/** On its way back to the trail, and where it lands on it. */
interface Landing { s: number; n: number }
interface Place { stop: Stop; way: Way; leave: number; guests: Set<Critter> }

/** One animal. Positions are in its home, from the middle, with +z towards the visitors. */
export class Critter {
  at: Vec3 = [0, 0, 0];
  facing = 0;
  pose: AnimalPose = 'walk';
  stance: Stance;
  walked = 0;
  pace = 0;
  look = 0;
  /** Seconds it has been doing what it does. */
  doing = 0;
  /** Meters along the trail, or along the way of whatever it is doing. */
  s = 0;
  on: Place | null = null;
  hop: { from: Vec3; to: Vec3; t: number; then: () => void } | null = null;
  until = 0;
  notBefore = 0;
  rest: { from: number; until: number };
  step = 0;
  way = 1;

  constructor(readonly id: AnimalId, readonly size: number, readonly other: boolean, /** Goes around in the air instead of walking. */ readonly flies: boolean, readonly round: { is: Round; way: Way } | null, readonly n: number, random: () => number) {
    this.stance = stanceOf(id, 'walk');
    this.rest = { from: 3 + random() * 9, until: 0 };
  }
  be(pose: AnimalPose): void { if (pose !== this.pose) { this.pose = pose; this.doing = 0; } }
}

/** Everything the animals in one home do. It knows nothing about drawing. */
export class HomeLife {
  readonly animals: Critter[];
  readonly trail: Way | null;
  private readonly places: Place[];
  private readonly landing = new Map<Critter, Landing>();
  private now = 0;
  /** How far they stay behind the one in front. */
  private readonly gap: number;

  constructor(readonly home: AnimalHome, private readonly random: () => number = Math.random) {
    const { trail, trailAt = 0, stops = [], who, animal } = home;
    this.gap = CONFIG.zoo.animals.gap * (CONFIG.zoo.animals.roomy[animal] ?? 1);
    this.trail = trail ? new Way(rounded(trail, trailAt), true) : null;
    this.places = this.trail ? stops.map((stop) => ({ stop, way: new Way(stop.path, !!stop.round), leave: this.trail!.nearest([stop.from[0], trailAt, stop.from[1]]), guests: new Set<Critter>() })) : [];
    this.animals = who.map((w, n) => {
      const c = new Critter(animal, w.size, !!w.other, trailAt > 1, w.round ? { is: w.round, way: new Way(w.round.path, w.round.path.length > 2) } : null, n, random);
      if (c.round) { c.s = w.round!.start * c.round.way.long; this.goAround(c, 0, w.round!); }
      else c.s = (n / who.length) * this.trail!.long;
      return c;
    });
    // Some are busy already when she comes in.
    this.places.forEach((p, i) => { const c = this.animals[i * 2 + 1] as Critter | undefined; if (c && p.stop.seconds) this.begin(c, p); });
    for (const c of this.animals) { this.settle(c); c.stance = stanceOf(c.id, c.pose); }
  }
  private between([a, b]: readonly number[]): number { return a + (b - a) * this.random(); }

  /** `her` is where she stands, seen from this home, or null when she is far away. */
  step(dt: number, her: Vec3 | null, calm: boolean): void {
    if (!dt) return;
    const { animals: c } = CONFIG.zoo;
    this.now += dt;
    for (const a of this.animals) {
      const before = a.at;
      a.doing += dt;
      if (a.hop) this.fly(a, dt, calm);
      else if (a.round) this.stepRound(a, dt);
      else if (a.on) this.stepStop(a, dt);
      else this.stepTrail(a, dt);
      const moved = Math.hypot(a.at[0] - before[0], a.at[2] - before[2]);
      a.walked += a.hop ? 0 : moved;
      a.step += (((a.pose === 'walk' && !a.hop ? moved / dt / c.speed[a.id] : 0) > 0.15 ? 1 : 0) - a.step) * (1 - Math.exp(-dt * 8));
      a.stance = mixStance(a.stance, stanceOf(a.id, a.pose), 1 - Math.exp(-dt * c.poseEase));
      this.lookAt(a, dt, her);
    }
  }

  private ease(a: Critter, to: number, dt: number): number { return (a.pace += (to - a.pace) * (1 - Math.exp(-dt * CONFIG.zoo.animals.ease))); }
  private turn(a: Critter, to: number, dt: number): void { a.facing += wrap(to - a.facing) * (1 - Math.exp(-dt * CONFIG.zoo.animals.turnEase)); }
  /** Room to go on without walking into whoever is in front. */
  private clear(a: Critter, way: Way, others: (Critter | Landing)[]): number { return Math.min(Infinity, ...others.filter((o) => o !== a).map((o) => { const d = way.between(a.s, o.s); return d === 0 && o.n > a.n ? Infinity : d; })); }
  private walkers(): Critter[] { return this.animals.filter((a) => !a.on && !a.round); }
  /** Everyone on the trail, and whoever is about to land on it. */
  private taken(): (Critter | Landing)[] { return [...this.walkers(), ...this.landing.values()]; }

  // ---------- walking around ----------
  private stepTrail(a: Critter, dt: number): void {
    const { gap } = this, { speed, stop, again, rest } = CONFIG.zoo.animals, trail = this.trail!;
    if (this.now > a.rest.from && !a.rest.until && !a.flies) a.rest.until = this.now + this.between(rest.seconds);
    if (a.rest.until && this.now > a.rest.until) a.rest = { from: this.now + this.between(rest.every), until: 0 };
    const waits = !!a.rest.until || this.clear(a, trail, this.taken()) < gap, from = a.s;
    a.s = (a.s + this.ease(a, waits ? 0 : speed[a.id] * (0.9 + 0.2 * ((a.n * 0.37) % 1)), dt) * dt) % trail.long;
    a.be('walk');
    a.at = trail.at(a.s);
    this.turn(a, trail.heading(a.s), dt);
    for (const p of this.places) {
      if (trail.between(from, p.leave) > trail.between(from, a.s) || from === a.s) continue; // didn't come past it
      if (this.now < a.notBefore || p.guests.size >= (p.stop.room ?? 1) || this.random() > stop) continue;
      if (p.stop.round && this.nearEntry(p)) continue;
      p.guests.add(a);
      a.on = p;
      this.leap(a, p.way.at(0), () => this.begin(a, p));
      a.notBefore = this.now + again;
      return;
    }
  }
  private nearEntry(p: Place): boolean { return [...p.guests].some((g) => Math.min(p.way.between(g.s, 0), p.way.between(0, g.s)) < this.gap * 1.3); }

  // ---------- stopping to do something ----------
  private begin(a: Critter, p: Place): void {
    p.guests.add(a);
    a.on = p; a.s = 0; a.pace = 0;
    a.until = p.stop.seconds ? this.now + this.between(p.stop.seconds) : Infinity;
    a.be(p.stop.pose);
    a.at = p.way.at(0);
    if (p.stop.facing === undefined) a.facing = p.way.heading(0);
  }
  private stepStop(a: Critter, dt: number): void {
    const p = a.on!, { gap } = this, { act } = CONFIG.zoo.animals, { way, stop } = p, fast = act[stop.pose] ?? 0;
    if (way.long && fast) {
      a.s += this.ease(a, way.closed && this.clear(a, way, [...p.guests].filter((g) => !g.hop)) < gap ? 0 : fast, dt) * dt;
      a.at = way.at(a.s);
      this.turn(a, way.heading(a.s), dt * 1.6);
    } else if (stop.facing !== undefined) this.turn(a, stop.facing, dt);
    if (this.now < a.until && (way.closed || !way.long || a.s < way.long)) return;
    // Back to the trail, when there is room on it.
    const trail = this.trail!, back = trail.nearest(a.at);
    if (this.taken().some((o) => Math.min(trail.between(o.s, back), trail.between(back, o.s)) < gap)) return;
    this.landing.set(a, { s: back, n: a.n });
    this.leap(a, trail.at(back), () => { this.landing.delete(a); p.guests.delete(a); a.on = null; a.s = back; a.pace = 0; a.notBefore = this.now + CONFIG.zoo.animals.again; });
  }

  private leap(a: Critter, to: Vec3, then: () => void): void { a.be('walk'); a.hop = { from: a.at, to, t: 0, then }; }
  private fly(a: Critter, dt: number, calm: boolean): void {
    const { hop } = CONFIG.zoo.animals, h = a.hop!, long = far(h.from, h.to), t = (h.t = Math.min(1, h.t + dt / (hop.seconds + long * hop.perMeter))), up = hop.height * (calm ? 0.4 : 1);
    a.at = [0, 1, 2].map((k) => h.from[k] + (h.to[k] - h.from[k]) * t + (k === 1 ? Math.sin(t * Math.PI) * up : 0)) as Vec3;
    if (long > 0.2) this.turn(a, Math.atan2(h.to[0] - h.from[0], h.to[2] - h.from[2]), dt * 2);
    if (t === 1) { a.hop = null; h.then(); }
  }

  // ---------- going around all day ----------
  private goAround(a: Critter, n: number, round: Round): void { const it = round.does[n % round.does.length]; a.step = 0; a.be(it.pose); a.until = this.now + this.between(it.seconds); }
  private stepRound(a: Critter, dt: number): void {
    const { is, way } = a.round!, { gap } = this, { act, speed } = CONFIG.zoo.animals, n = is.does.findIndex((d) => d.pose === a.pose), others = this.animals.filter((o) => o.round && o !== a && way.closed && o.round.way.long === way.long);
    if (this.now > a.until) this.goAround(a, n + 1, is);
    const go = this.ease(a, this.clear(a, way, others) < gap * 1.5 ? 0 : act[a.pose] ?? speed[a.id], dt) * dt;
    if (way.closed) a.s = (a.s + go) % way.long;
    else { a.s += go * a.way; if (a.s >= way.long) a.way = -1; if (a.s <= 0) a.way = 1; a.s = clamp(a.s, 0, way.long); }
    a.at = way.at(a.s);
    this.turn(a, is.facing ?? way.heading(a.s), dt * 0.7);
  }

  private settle(a: Critter): void { const way = a.on?.way ?? a.round?.way ?? this.trail!; a.at = way.at(a.s); a.facing = a.on?.stop.facing ?? a.round?.is.facing ?? way.heading(a.s); }

  /** They turn their heads to her when she comes close. */
  private lookAt(a: Critter, dt: number, her: Vec3 | null): void {
    const { head, notice } = CONFIG.zoo.animals, still = a.pose !== 'sleep' && a.pose !== 'slide' && a.pose !== 'swim' && a.pose !== 'graze' && !a.hop, backwards = a.pose === 'float' ? Math.PI : 0;
    let want = 0;
    if (her && still && Math.hypot(her[0] - a.at[0], her[2] - a.at[2]) < notice) {
      const off = wrap(Math.atan2(her[0] - a.at[0], her[2] - a.at[2]) - a.facing - backwards), most = a.id === 'sloth' ? head.sloth : a.id === 'owl' ? head.owl : a.pose === 'float' ? head.floating : head.most;
      if (Math.abs(off) < most + 0.6 || a.pose === 'float') want = clamp(off, -most, most);
    } else if (a.id === 'sloth') want = -Math.PI / 2 + 0.2; // sideways, out of the tree
    a.look += (want - a.look) * (1 - Math.exp(-dt * head.ease * (a.id === 'sloth' ? 0.4 : 1)));
  }
}

/** Everything needed to draw one animal. `sway` turns it around the spot it hangs from. */
export interface Drawn { at: Vec3; facing: number; stance: Stance; moves: Moves; roll: number; sway: number; breath: number; asleep: boolean }
/** The little movements on top of what it does. They are left out for people who prefer less motion. */
export function drawn(a: Critter, now: number, calm: boolean): Drawn {
  const { animals: c } = CONFIG.zoo, t = now + a.n * 1.9, turn = (a.walked / (c.step[a.id] * a.size)) * Math.PI * 2, step = Math.sin(turn) * c.swing[a.id] * a.step, wet = a.pose === 'swim' || a.pose === 'float' || (a.pose === 'slide' && a.at[1] < 0), asleep = (a.pose === 'sleep' || a.pose === 'nap') && !a.hop, flying = a.flies && a.pose === 'walk';
  const rest: Drawn = { at: a.at, facing: a.facing, stance: a.stance, moves: { step, paddle: 0, look: a.look, wag: 0 }, roll: 0, sway: 0, breath: 0, asleep };
  if (calm) return rest;
  const { seconds, height, wait } = c.pounce, jump = a.pose === 'pounce' ? (a.doing % (seconds + wait)) / seconds : 2, up = (jump < 1 ? Math.sin(jump * Math.PI) * height : 0) + (wet ? Math.sin(t * c.bob.speed) * c.bob.height : 0);
  return {
    ...rest,
    at: [a.at[0], a.at[1] + up, a.at[2]],
    stance: a.pose === 'pounce' && jump >= 1 ? { ...a.stance, front: 0, hind: 0, tip: a.stance.tip * 0.6, y: a.stance.y - 0.05 } : a.stance,
    moves: { step, look: a.look, paddle: a.pose === 'swim' ? Math.sin(t * c.paddle.speed) * c.paddle.wide : flying || a.pose === 'tall' && a.flies ? Math.sin(t * c.flap.speed * (flying ? 1 : 0.6)) * c.flap.wide * (flying ? 1 : 0.4) : 0, wag: asleep ? 0 : Math.sin(t * c.wag.speed) * c.wag.wide },
    roll: Math.sin(turn) * c.waddle[a.id] * a.step,
    sway: a.pose === 'swing' && !a.hop ? Math.sin(a.doing * c.sway.speed) * c.sway.wide * Math.min(1, a.doing) : 0,
    breath: Math.sin(t * c.breath.speed * (asleep ? 0.6 : 1)) * c.breath.size * (asleep ? 1.6 : 1),
  };
}
