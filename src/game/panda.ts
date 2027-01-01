import { CONFIG } from '../config';
import { FURNITURE } from '../data/furniture';
import { PANDA_BED, PANDA_USES } from '../data/panda';
import { clamp, M4, type Vec3 } from '../engine/math';
import { mixPosture, POSTURES, type PandaFace, type PandaPose, type Posture } from '../models/panda';
import type { HouseSite } from './houseSite';

type Spot = [number, number];
/** What it walks on. The house, the party street and the town each have one. */
export interface PandaGround { step(from: Vec3, to: Spot): Vec3 }
/** Her, as far as the panda cares. `inside` is first person, where it has to come round to where she can see it. */
export interface Leader { at: Vec3; yaw: number; inside: boolean }

/** Everything needed to draw it. */
export interface Figure { at: Vec3; facing: number; posture: Posture; face: PandaFace; swing: number; breath: number; look: number; up: number; waddle: number; size: number; snack: boolean; floats: { kind: 'heart' | 'z'; age: number; n: number }[] }

const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const flat = (a: Vec3, b: Vec3 | Spot) => Math.hypot(a[0] - b[0], a[2] - b[b.length - 1]);

/** Your panda: where it is, what it is doing, and how it gets there. It never needs anything; it only likes things. */
export class Panda {
  at: Vec3 = [0, 0, 0];
  facing = 0;
  /** `wait` sits and looks at her, `follow` goes where she goes, `free` potters around the house, and `leave` walks off. */
  mode: 'wait' | 'follow' | 'free' | 'sleep' | 'leave' = 'wait';
  /** Where she was when it woke up somewhere else in the house, and whether it knows the way there. */
  private coming: { to: Vec3; found: boolean } | null = null;
  /** It has walked off, or was never here. */
  gone = true;
  private now = 0;
  private walked = 0;
  private pace = 0;
  private velocity: Spot = [0, 0];
  private pose: PandaPose = 'sit';
  private posture: Posture = POSTURES.sit;
  private look = 0;
  private stillFor = 0;
  /** Where she has walked, newest last. Following it can never lead into a wall. */
  private trail: Vec3[] = [];
  /** Seconds left of walking exactly in her steps, after bumping into something beside them. */
  private tight = 0;
  private stuck = 0;
  /** Where she stood when it came to sit near her. */
  private settled: Vec3 | null = null;
  private route: Spot[] = [];
  private act: { is: 'cuddle' | 'eat'; until: number } | null = null;
  private happyUntil = -1;
  private floating: { kind: 'heart' | 'z'; since: number } | null = null;
  private hop: { from: Vec3; to: Vec3; t: number } | null = null;
  /** The furniture it is on. */
  private on: { id: number; up: number; forward: number } | null = null;
  private plan: { id: number; pose: PandaPose; on?: [number, number]; happy?: boolean; until: number | null } | null = null;
  private restUntil = 0;
  private leaving: { to: Spot; t: number } | null = null;

  constructor(private readonly random: () => number = Math.random) {}

  get asleep(): boolean { return this.mode === 'sleep' && this.pose === 'sleep' && !this.hop; }
  private between([a, b]: readonly number[]): number { return a + (b - a) * this.random(); }

  // ---------- putting it somewhere ----------
  place(at: Vec3, facing: number, mode: 'wait' | 'follow'): void {
    Object.assign(this, { at: [...at], facing, mode, gone: false, velocity: [0, 0], pace: 0, coming: null, trail: [], tight: 0, stuck: 0, settled: null, route: [], act: null, happyUntil: -1, floating: null, hop: null, on: null, plan: null, leaving: null, stillFor: mode === 'wait' ? 99 : 0 });
    this.pose = mode === 'wait' ? 'sit' : 'stand';
    this.posture = POSTURES[this.pose];
  }
  /** Next to her, where there is room. */
  join(her: Leader, ground: PandaGround): void {
    const { back, beside } = CONFIG.panda, turn = (x: number, z: number): Spot => [her.at[0] + Math.cos(her.yaw) * x + Math.sin(her.yaw) * z, her.at[2] - Math.sin(her.yaw) * x + Math.cos(her.yaw) * z];
    const spots = her.inside ? this.inView(her) : [turn(beside, back * 0.4), turn(-beside, back * 0.4), turn(0, back)], to = spots.find((s) => this.reach(her.at, s, ground));
    this.place(to ? this.reach(her.at, to, ground)! : her.at, her.yaw + Math.PI, 'follow');
    this.settled = her.inside ? [...her.at] : null;
  }
  /** Spots in front of her, off to one side so it is never in the way of what she is pointing at. */
  private inView({ at, yaw }: Leader): Spot[] {
    const { near, aside } = CONFIG.panda, mine = wrap(Math.atan2(at[0] - this.at[0], at[2] - this.at[2]) - yaw) >= 0 ? 1 : -1;
    return [1, 0.75].flatMap((k) => [mine, -mine].map((s): Spot => { const a = yaw + s * aside; return [at[0] - Math.sin(a) * near * k, at[2] - Math.cos(a) * near * k]; }));
  }
  /** Walks a straight line in small steps. Null if something is in the way. */
  private reach(from: Vec3, to: Spot, ground: PandaGround): Vec3 | null {
    let at = from;
    const n = Math.ceil(flat(from, to) / 0.12);
    for (let i = 1; i <= n; i++) at = ground.step(at, [from[0] + ((to[0] - from[0]) * i) / n, from[2] + ((to[1] - from[2]) * i) / n]);
    return flat(at, to) < 0.15 ? at : null;
  }

  // ---------- what she can ask of it ----------
  cuddle(): void { this.act = { is: 'cuddle', until: this.now + CONFIG.panda.cuddle }; this.cheer(CONFIG.panda.cuddle); }
  feed(): void { if (this.mode === 'sleep') this.wake(false); this.act = { is: 'eat', until: this.now + CONFIG.panda.eat }; this.floating = null; this.happyUntil = -1; }
  sleep(): void { this.stopAll(); this.mode = 'sleep'; }
  wake(follow: boolean): void { this.stopAll(); this.mode = follow ? 'follow' : 'free'; this.restUntil = this.now + 1; }
  /** It follows her, and first finds its own way through the house to where she is. */
  comeTo(at: Vec3): void { this.coming = { to: [...at], found: false }; }
  follow(): void { this.stopAll(); this.mode = 'follow'; this.cheer(1.2); }
  stay(): void { this.stopAll(); this.mode = 'free'; this.restUntil = this.now + 2; }
  leave(to: Spot): void { this.stopAll(); this.mode = 'leave'; this.leaving = { to, t: 0 }; this.cheer(1.2); }
  cheer(seconds: number): void { this.happyUntil = this.now + seconds; this.floating = { kind: 'heart', since: this.now }; }
  private stopAll(): void { Object.assign(this, { coming: null, act: null, plan: null, route: [], settled: null, trail: [], stuck: 0, stillFor: 0, floating: null }); }

  // ---------- each frame ----------
  step(dt: number, her: Leader, ground: PandaGround, home: HouseSite | null): void {
    if (this.gone) return;
    this.now += dt;
    const { now } = this;
    if (this.act && now > this.act.until) { const { is } = this.act; this.act = null; this.stillFor = 0; if (is === 'eat') this.cheer(1.6); }
    this.remember(her);
    let walking = false, turnTo: number | null = null, pose: PandaPose | null = null;

    if (this.hop) this.fly(dt);
    else if (this.on && !this.ride(home)) this.jump(this.landing(home)); // what it was on has gone
    else if (this.act) {
      if (this.mode !== 'sleep') { pose = this.act.is === 'eat' ? 'eat' : 'sit'; if (!this.on) turnTo = this.toward(her.at); }
    } else if (this.mode === 'follow') {
      if (this.on) this.jump(this.landing(home));
      else if (this.coming && home) walking = this.comeBack(dt, ground, home);
      else [walking, turnTo] = this.followHer(dt, her, ground);
    } else if (this.mode === 'wait') turnTo = this.toward(her.at);
    else if (this.mode === 'leave') walking = this.walkOff(dt, ground);
    else if (home) [walking, turnTo, pose] = this.mode === 'sleep' ? this.goToBed(dt, home) : this.potter(dt, home);
    else if (this.mode === 'sleep') pose = 'sleep';

    if (!walking) {
      this.velocity = [0, 0];
      this.pace *= Math.exp(-dt * CONFIG.panda.ease);
      if (turnTo !== null) this.facing += wrap(turnTo - this.facing) * (1 - Math.exp(-dt * CONFIG.panda.turnEase * 0.6));
      if (!this.on && !this.hop && this.mode !== 'sleep' && this.mode !== 'leave') this.stepAside(her, ground);
    }
    this.stillFor = walking || this.hop ? 0 : this.stillFor + dt;
    this.pose = this.hop || walking ? 'stand' : pose ?? (this.stillFor > CONFIG.panda.sitAfter ? 'sit' : this.pose === 'sit' && this.stillFor > 0.1 ? 'sit' : 'stand');
    this.posture = mixPosture(this.posture, POSTURES[this.pose], 1 - Math.exp(-dt * CONFIG.panda.poseEase));
    // It turns its head to her, but not right around.
    const off = wrap(this.toward(her.at) - this.facing), see = !walking && !this.asleep && (this.pose === 'sit' || this.pose === 'stand') && flat(this.at, her.at) < 6 && Math.abs(off) < 1.9;
    this.look += ((see ? clamp(off, -0.75, 0.75) : 0) - this.look) * (1 - Math.exp(-dt * 5));
    if (this.asleep) this.floating ??= { kind: 'z', since: now };
    if (this.floating?.kind === 'z' ? !this.asleep : this.floating && now > this.happyUntil + CONFIG.panda.floats.seconds) this.floating = null;
  }

  private toward(p: Vec3): number { return Math.atan2(p[0] - this.at[0], p[2] - this.at[2]); }
  private remember(her: Leader): void {
    const last = this.trail.at(-1);
    if (last && flat(last, her.at) < 0.2) return;
    this.trail.push([...her.at]);
    if (this.trail.length > 200) this.trail.shift();
  }

  /** One step towards a spot. False if it hardly moved. */
  private walk(dt: number, to: Spot, speed: number, ground: PandaGround): boolean {
    const dx = to[0] - this.at[0], dz = to[1] - this.at[2], l = Math.hypot(dx, dz) || 1, ease = 1 - Math.exp(-dt * CONFIG.panda.ease), v = this.velocity;
    this.velocity = [v[0] + ((dx / l) * speed - v[0]) * ease, v[1] + ((dz / l) * speed - v[1]) * ease];
    const next = ground.step(this.at, [this.at[0] + this.velocity[0] * dt, this.at[2] + this.velocity[1] * dt]), moved = flat(this.at, next), wanted = Math.hypot(...this.velocity);
    this.at = next;
    this.walked += moved;
    this.pace += ((dt ? moved / dt : 0) - this.pace) * ease;
    if (wanted > 0.2) this.facing += wrap(Math.atan2(this.velocity[0], this.velocity[1]) - this.facing) * (1 - Math.exp(-dt * CONFIG.panda.turnEase));
    this.stuck = wanted > 0.5 && moved < wanted * dt * 0.25 ? this.stuck + dt : 0;
    return this.stuck < 0.35;
  }
  /** Along the route. `done` once it has arrived, and `lost` if it can't get there. */
  private along(dt: number, speed: number, ground: PandaGround): 'going' | 'done' | 'lost' {
    while (this.route.length && flat(this.at, this.route[0]) < 0.16) this.route.shift();
    if (!this.route.length) return 'done';
    if (this.walk(dt, this.route[0], speed, ground)) return 'going';
    this.stuck = 0;
    return 'lost';
  }

  /** Through the house to where she was. After that her own steps show it the way. */
  private comeBack(dt: number, ground: PandaGround, home: HouseSite): boolean {
    const { to } = this.coming!;
    if (!this.coming!.found) { this.coming!.found = true; this.route = home.wayAround(this.at, to); }
    const near = flat(this.at, to) < CONFIG.panda.near && Math.abs(this.at[1] - to[1]) < 0.4, going = near ? 'done' : this.along(dt, CONFIG.panda.hurry, ground);
    if (going !== 'going') { this.coming = null; this.route = []; }
    return going === 'going';
  }
  private followHer(dt: number, her: Leader, ground: PandaGround): [boolean, number | null] {
    const { panda } = CONFIG, face = this.toward(her.at);
    if (this.settled) {
      if (flat(this.settled, her.at) < panda.again && Math.abs(her.at[1] - this.at[1]) < 1) {
        const going = this.along(dt, panda.walk * 1.4, ground);
        if (going === 'lost') this.route = [];
        return [going === 'going', going === 'going' ? null : face];
      }
      this.settled = null;
      this.route = [];
    }
    // Forget the steps it has already reached. Only ever forwards, so it can't get mixed up when she comes back the same way.
    const { trail } = this, by = her.inside || this.tight ? 0.4 : panda.beside + 0.4;
    for (let i = trail.length - 1; i > 0; i--) if (flat(this.at, trail[i]) < by && Math.abs(this.at[1] - trail[i][1]) < 0.4) { trail.splice(0, i); break; }
    // How far behind it is, measured along her steps.
    const back = her.inside ? panda.near * 0.7 : panda.back, gap = flat(this.at, trail[0]) + trail.reduce((sum, p, i) => (i ? sum + flat(p, trail[i - 1]) : 0), 0) + flat(her.at, trail[trail.length - 1]);
    let left = flat(her.at, trail[trail.length - 1]), goal = trail.length - 1;
    while (goal > 0 && left < back) { left += flat(trail[goal], trail[goal - 1]); goal--; }

    if (her.inside) {
      if (gap < back + 0.15) { this.comeRound(her, ground); return [false, face]; }
      this.walk(dt, this.spot(trail[Math.min(trail.length - 1, 1)]), Math.min(panda.fastest, (gap - back) * panda.catchUp + 0.6), ground);
      return [true, null];
    }
    this.tight = flat(this.at, her.at) > panda.lost ? 0.5 : Math.max(0, this.tight - dt);
    let to = this.spot(trail[this.tight ? Math.min(goal, 1) : goal]);
    if (!this.tight) {
      // Beside her steps, on her right.
      const a = trail[Math.max(0, goal - 2)], b = goal + 2 < trail.length ? trail[goal + 2] : her.at, l = flat(a, b);
      if (l > 0.1) to = [to[0] - ((b[2] - a[2]) / l) * panda.beside, to[1] + ((b[0] - a[0]) / l) * panda.beside];
    }
    const far = flat(this.at, to), away = flat(this.at, her.at);
    if (away > 16) { this.at = ground.step(trail[goal], this.spot(trail[goal])); return [false, face]; }
    // Close enough: it only sets off again once she has really gone.
    if (this.pace < 0.3 ? away < panda.back + panda.beside + 0.5 : far < 0.25) return [false, face];
    if (!this.walk(dt, to, Math.min(panda.fastest, (this.tight ? gap - back : far) * panda.catchUp + 0.5), ground)) { this.stuck = 0; this.tight = 1.2; }
    return [true, null];
  }
  private spot(p: Vec3): Spot { return [p[0], p[2]]; }
  /** She has stopped, so it walks round to where she can see it. */
  private comeRound(her: Leader, ground: PandaGround): void {
    this.settled = [...her.at];
    this.trail = [[...her.at]];
    this.route = [];
    // Already in front of her: it can stay right there.
    const ahead = Math.abs(wrap(Math.atan2(her.at[0] - this.at[0], her.at[2] - this.at[2]) - her.yaw)), l = flat(this.at, her.at);
    if (ahead < CONFIG.panda.aside * 1.3 && l > CONFIG.panda.near * 0.75) return;
    const direct = this.inView(her).find((s) => this.reach(her.at, s, ground));
    if (!direct) return;
    const s = Math.sign((direct[0] - her.at[0]) * Math.cos(her.yaw) - (direct[1] - her.at[2]) * Math.sin(her.yaw)) || 1, past: Spot = [her.at[0] + Math.cos(her.yaw) * s * 0.9, her.at[2] - Math.sin(her.yaw) * s * 0.9];
    this.route = ahead > 1.3 && this.reach(her.at, past, ground) ? [past, direct] : [direct];
  }
  private stepAside(her: Leader, ground: PandaGround): void {
    const l = flat(this.at, her.at), { room } = CONFIG.panda;
    if (!her.inside || l > room || Math.abs(her.at[1] - this.at[1]) > 0.8) return;
    const push = (room - l) * 0.2, dx = l > 0.01 ? (this.at[0] - her.at[0]) / l : 1, dz = l > 0.01 ? (this.at[2] - her.at[2]) / l : 0;
    this.at = ground.step(this.at, [this.at[0] + dx * push, this.at[2] + dz * push]);
  }
  private walkOff(dt: number, ground: PandaGround): boolean {
    const l = this.leaving!;
    l.t += dt;
    if (l.t > 0.8) this.walk(dt, l.to, CONFIG.town.walk, ground);
    if (l.t > CONFIG.panda.goHome.seconds) { this.gone = true; this.leaving = null; }
    return l.t > 0.8;
  }

  // ---------- at home ----------
  /** Keeps it on what it is on, also when that gets turned. False if it isn't there any more. */
  private ride(home: HouseSite | null): boolean {
    const { id, up, forward } = this.on!, thing = home?.items.find((i) => i.id === id);
    if (!thing || !home) return false;
    this.at = M4.pt(home.matrix(thing), [0, up, forward]);
    this.facing += wrap(thing.rot - this.facing) * 0.15;
    return true;
  }
  private jump(to: Vec3): void { this.on = null; this.hop = { from: [...this.at], to, t: 0 }; }
  private fly(dt: number): void {
    const h = this.hop!, { seconds, height } = CONFIG.panda.hop, t = Math.min(1, (h.t += dt / seconds));
    this.at = [0, 1, 2].map((k) => h.from[k] + (h.to[k] - h.from[k]) * t + (k === 1 ? Math.sin(t * Math.PI) * height : 0)) as Vec3;
    if (t === 1) { this.at = [...h.to]; this.hop = null; }
  }
  /** The nearest bit of floor. */
  private landing(home: HouseSite | null): Vec3 {
    if (!home) return [this.at[0], 0, this.at[2]];
    const room = home.roomOf([this.at[0], this.at[1] + 0.5, this.at[2]]), y = [...room.floors].sort((a, b) => Math.abs(a.y - this.at[1]) - Math.abs(b.y - this.at[1]))[0].y;
    return home.clearSpot([this.at[0], y, this.at[2]]);
  }
  /** Where it stands to use something: in front if it can, otherwise beside or behind. */
  private before(home: HouseSite, i: HouseSite['items'][number]): Vec3 | null {
    const m = home.matrix(i), { size: [w, , d] } = FURNITURE[i.kind], x = w / 2 + 0.42, z = d / 2 + 0.42;
    return ([[0, 0, z], [x, 0, 0], [-x, 0, 0], [0, 0, -z]] as Vec3[]).map((p) => M4.pt(m, p)).find((p) => home.canStand(p)) ?? null;
  }

  private goToBed(dt: number, home: HouseSite): [boolean, number | null, PandaPose | null] {
    if (this.on || this.plan?.id === 0) return [false, null, 'sleep'];
    if (!this.plan) {
      const beds = home.items.filter((i) => i.kind === PANDA_BED && !('on' in i.spot)).map((i) => ({ i, at: this.before(home, i), far: 0 })).filter((b) => b.at);
      beds.forEach((b) => { b.far = flat(this.at, b.at!) + Math.abs(this.at[1] - b.at![1]) * 5; });
      const bed = beds.sort((a, b) => a.far - b.far)[0];
      this.plan = { id: bed ? bed.i.id : 0, pose: 'sleep', on: PANDA_USES[PANDA_BED]!.on, until: null }; // without a bed, it sleeps right here
      if (bed) this.route = home.wayAround(this.at, bed.at!);
      return [false, null, null];
    }
    const going = this.along(dt, CONFIG.panda.walk * 1.3, home);
    if (going === 'lost') this.plan.id = 0;
    if (going === 'done') this.climb(home);
    return [going === 'going', null, null];
  }
  private climb(home: HouseSite): boolean {
    const { id, on } = this.plan!, thing = home.items.find((i) => i.id === id);
    if (!thing) { this.plan = null; return false; }
    if (!on) return false;
    this.jump(M4.pt(home.matrix(thing), [0, on[0], on[1]]));
    this.on = { id, up: on[0], forward: on[1] };
    return true;
  }

  /** Goes from one thing it likes to another, with a rest in between. */
  private potter(dt: number, home: HouseSite): [boolean, number | null, PandaPose | null] {
    const { plan, now } = this, { use, rest, walk } = CONFIG.panda;
    if (!plan) {
      if (this.on) { this.jump(this.landing(home)); return [false, null, null]; }
      if (this.route.length) {
        const going = this.along(dt, walk, home);
        if (going === 'going') return [true, null, null];
        this.route = [];
        this.restUntil = now + this.between(rest);
      }
      if (now > this.restUntil) this.choose(home);
      return [false, null, null];
    }
    const thing = home.items.find((i) => i.id === plan.id);
    if (!thing) { this.plan = null; this.restUntil = now + 1; return [false, null, null]; }
    if (plan.until === null) {
      const going = this.along(dt, walk, home);
      if (going === 'going') return [true, null, null];
      if (going === 'lost') { this.plan = null; this.route = []; this.restUntil = now + 1; return [false, null, null]; }
      this.climb(home);
      plan.until = now + this.between(use);
      if (plan.happy) this.cheer(2.5);
      return [false, null, null];
    }
    if (now > plan.until) { this.plan = null; this.restUntil = now + this.between(rest); return [false, null, null]; }
    // With its back to it, so she can see its face.
    return [false, this.on ? null : this.toward(M4.pt(home.matrix(thing), [0, 0, 0])) + Math.PI, plan.pose];
  }
  private choose(home: HouseSite): void {
    const liked = home.items.filter((i) => PANDA_USES[i.kind] && !('on' in i.spot)), last = this.plan?.id;
    if (liked.length && this.random() < 0.75) {
      const i = liked[Math.floor(this.random() * liked.length)], at = this.before(home, i);
      if (at && i.id !== last) { this.plan = { id: i.id, ...PANDA_USES[i.kind]!, until: null }; this.route = home.wayAround(this.at, at); return; }
    }
    // Otherwise a little walk in the same room.
    const floor = home.roomOf([this.at[0], this.at[1] + 0.5, this.at[2]]).floors.find((f) => Math.abs(f.y - this.at[1]) < 0.3);
    if (floor) { const to: Vec3 = [this.between([floor.x[0] + 0.5, floor.x[1] - 0.5]), floor.y, this.between([floor.z[0] + 0.5, floor.z[1] - 0.5])]; if (home.canStand(to)) this.route = home.wayAround(this.at, to); }
    this.restUntil = this.now + 1;
  }

  // ---------- how it looks ----------
  figure(calm: boolean): Figure {
    const { step, breath, chew, floats, size, goHome } = CONFIG.panda, { now } = this, a = (this.walked / step.long) * Math.PI * 2, go = Math.min(1, this.pace / 1.2), eating = this.pose === 'eat';
    const posture = eating && !calm ? { ...this.posture, nod: this.posture.nod + Math.sin(now * chew.speed) * chew.nod } : this.posture;
    const blink = !calm && now % 4.3 < 0.13, left = this.leaving ? goHome.seconds - this.leaving.t : 9;
    const f = this.floating, since = f ? now - f.since : 0, count = f ? Math.floor(since / floats.every) + 1 : 0, last = f?.kind === 'heart' ? Math.floor((this.happyUntil - f.since) / floats.every) : Infinity;
    return {
      at: this.at, facing: this.facing, posture, face: this.asleep ? 'asleep' : now < this.happyUntil ? 'joy' : blink ? 'asleep' : 'calm',
      swing: this.hop ? 0.5 : Math.sin(a) * step.swing * go, up: calm ? 0 : Math.abs(Math.cos(a)) * step.bounce * go, waddle: calm ? 0 : Math.sin(a) * step.waddle * go,
      breath: calm ? 0 : Math.sin(now * breath.speed * (this.asleep ? 0.6 : 1)) * (this.asleep ? breath.asleep : breath.size), look: this.look,
      size: size * clamp(left / goHome.shrink, 0.01, 1), snack: this.act?.is === 'eat' || eating,
      floats: f ? Array.from({ length: count }, (_, n) => ({ kind: f.kind, age: (since - n * floats.every) / floats.seconds, n })).filter((k) => k.age < 1 && k.n <= last) : [],
    };
  }
}
/** Holding still, for pictures. */
export const posed = (at: Vec3, facing: number, pose: PandaPose, face: PandaFace, size: number = CONFIG.panda.size): Figure => ({ at, facing, posture: POSTURES[pose], face, swing: 0, breath: 0, look: 0, up: 0, waddle: 0, size, snack: false, floats: [] });
