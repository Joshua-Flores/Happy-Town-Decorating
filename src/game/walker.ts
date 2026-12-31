import { CONFIG } from '../config';
import type { Outdoors, Solid } from '../data/types';
import { clamp, type Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';
import { arch } from '../models/town';
import type { Steps } from './movement';

type Spot = [number, number];
/** How the camera follows her. */
export type WalkCamera = { [K in keyof typeof CONFIG.town.camera]: number };
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

/** You in town, seen from behind: walking, bumping into things, and the camera that follows. Angles are radians. */
export class Walker {
  at: Spot;
  /** The way she faces: 0 is towards +z. */
  facing: number;
  yaw: number;
  pitch: number;
  /** Meters walked, and how fast she is going right now. Both drive her arms and legs. */
  walked = 0;
  pace = 0;
  goTo: Spot | null = null;
  /** Called once when she gets where a click sent her. */
  arrived: (() => void) | null = null;
  /** While she talks to someone, the camera moves to show them both. */
  meeting: Vec3 | null = null;
  private velocity: Spot = [0, 0];
  private far: number;
  private free = 0;
  private height = 0;

  /** Things that move and can't be walked through, such as cars. */
  moving: Solid[] = [];
  /** Things that stand still for now, but not always, such as a parked Zamboni. The camera stays out of these too, so she keeps enough room for it. */
  parked: Solid[] = [];
  /** She was just put somewhere else, so the camera starts in the right spot instead of sliding there. */
  private placed = true;

  constructor(private readonly town: Outdoors, private readonly solids: Solid[], private readonly camera: WalkCamera = CONFIG.town.camera) {
    this.pitch = camera.pitch;
    this.far = camera.far;
    this.at = [...town.start.at];
    this.yaw = town.start.yaw;
    this.facing = this.yaw + Math.PI;
  }

  place(at: Spot, facing: number): void {
    Object.assign(this, { at: [...at], facing, yaw: facing - Math.PI, pitch: this.camera.pitch, velocity: [0, 0], pace: 0, placed: true });
    this.stop();
  }
  stop(): void { this.goTo = null; this.arrived = null; }
  walkTo(at: Spot, arrived: (() => void) | null = null): void { this.goTo = at; this.arrived = arrived; }

  lookBy(dx: number, dy: number): void {
    const { min, max, wait } = this.camera;
    this.yaw -= dx * CONFIG.look;
    this.pitch = clamp(this.pitch - dy * CONFIG.look, min, max);
    this.free = wait;
  }

  /** `through` lets her walk through a gate that is normally shut. */
  step(dt: number, { forward, side, turn, run }: Steps, through = false): void {
    const { town } = CONFIG, { camera } = this, speed = run ? town.run : town.walk, keys = !!(forward || side);
    this.yaw += turn * CONFIG.turn * dt;
    this.free = Math.max(0, this.free - dt);
    let want: Spot = [0, 0];
    if (keys) {
      const l = Math.hypot(forward, side), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      want = [((-sin * forward + cos * side) / l) * speed, ((-cos * forward - sin * side) / l) * speed];
    } else if (this.goTo) {
      const dx = this.goTo[0] - this.at[0], dz = this.goTo[1] - this.at[1], l = Math.hypot(dx, dz);
      if (l < 0.2) { const done = this.arrived; this.stop(); done?.(); } else { const slow = Math.min(1, 0.35 + l / 1.2); want = [(dx / l) * speed * slow, (dz / l) * speed * slow]; }
    }
    const ease = 1 - Math.exp(-dt * town.ease);
    this.velocity = [this.velocity[0] + (want[0] - this.velocity[0]) * ease, this.velocity[1] + (want[1] - this.velocity[1]) * ease];
    const next: Spot = [this.at[0] + this.velocity[0] * dt, this.at[1] + this.velocity[1] * dt], to = through ? next : this.bump(next);
    const moved = Math.hypot(to[0] - this.at[0], to[1] - this.at[1]), wanted = Math.hypot(...this.velocity);
    if (this.goTo && wanted > 1 && moved < wanted * dt * 0.12) { // something is in the way, so stop trying
      const { goTo, arrived } = this;
      this.stop();
      if (Math.hypot(goTo[0] - to[0], goTo[1] - to[1]) < 1.6) arrived?.();
    }
    this.at = to;
    this.walked += moved;
    this.pace += ((dt ? moved / dt : 0) - this.pace) * ease;
    this.height += (heightAt(this.town, to) - this.height) * (1 - Math.exp(-dt * 20));

    if (wanted > 0.4) {
      const heading = Math.atan2(this.velocity[0], this.velocity[1]);
      this.facing += wrap(heading - this.facing) * (1 - Math.exp(-dt * town.turnEase));
      // The camera swings around behind her, except when she walks towards it.
      const off = wrap(heading + Math.PI - this.yaw);
      if (!this.free && !this.meeting) this.yaw += (keys ? Math.sin(off) * camera.follow : clamp(off, -1, 1) * camera.followClick) * dt * Math.min(1, wanted / town.walk);
    }
    if (this.meeting) {
      const { aside, pitch } = town.talkCamera, heading = Math.atan2(this.meeting[0] - to[0], this.meeting[2] - to[1]), k = 1 - Math.exp(-dt * 5);
      this.facing += wrap(heading - this.facing) * k;
      const off = wrap(heading + Math.PI - this.yaw), sideways = off > 0 ? off - aside : off + aside; // whichever shoulder is nearer
      this.yaw += sideways * k;
      this.pitch += (pitch - this.pitch) * k;
    }
  }

  /** On the ice something else moves her, and this only takes the camera along. */
  glide(dt: number, at: Spot, heading: number, moving: number, turn: number): void {
    this.at = at;
    this.yaw += turn * CONFIG.turn * dt;
    this.free = Math.max(0, this.free - dt);
    if (!this.free) this.yaw += Math.sin(wrap(heading + Math.PI - this.yaw)) * CONFIG.city.skating.follow * dt * moving;
  }

  /** Where she stands, with her feet on the ground or the bridge. */
  get feet(): Vec3 { return [this.at[0], this.height, this.at[1]]; }

  /** The camera, moved closer when something is between it and her. */
  view(dt: number, camera: WalkCamera = this.camera): View {
    const { talkCamera } = CONFIG.town, from: Vec3 = [this.at[0], this.height + camera.height, this.at[1]], want = this.meeting ? talkCamera.far : camera.far;
    const flat = Math.cos(this.pitch), back: Vec3 = [Math.sin(this.yaw) * flat, -Math.sin(this.pitch), Math.cos(this.yaw) * flat];
    let clear = want;
    for (let d = 0.5; d <= want; d += 0.14) if (this.hidden([from[0] + back[0] * d, from[1] + back[1] * d, from[2] + back[2] * d])) { clear = Math.max(camera.closest, d - 0.3); break; }
    // In quickly, so walls never cover her, and out slowly.
    this.far = this.placed ? clear : clear < this.far ? Math.max(clear, this.far - dt * 14) : this.far + (clear - this.far) * (1 - Math.exp(-dt * camera.ease * 0.5));
    this.placed = false;
    // Never inside something that is parked, not even while it is still moving in.
    if (this.far > clear && this.hidden([from[0] + back[0] * this.far, from[1] + back[1] * this.far, from[2] + back[2] * this.far], this.parked)) this.far = clear;
    const pos: Vec3 = [from[0] + back[0] * this.far, Math.max(0.22 + heightAt(this.town, [from[0] + back[0] * this.far, from[2] + back[2] * this.far]), from[1] + back[1] * this.far), from[2] + back[2] * this.far];
    return { pos, yaw: this.yaw, pitch: this.pitch, fov: camera.fov };
  }

  /** Whether nothing solid stands between two points. */
  sees(from: Vec3, to: Vec3): boolean {
    const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / 0.3);
    for (let i = 1; i < n; i++) if (this.hidden([0, 1, 2].map((k) => from[k] + ((to[k] - from[k]) * i) / n) as Vec3)) return false;
    return true;
  }

  private hidden(p: Vec3, by: Solid[] = [...this.solids, ...this.parked]): boolean {
    for (const s of by) {
      const [x, z] = local(s, [p[0], p[2]]);
      if ('half' in s && p[1] < s.high && Math.abs(x) < s.half[0] + 0.2 && Math.abs(z) < s.half[1] + 0.2) return true;
      if (s.crown && Math.hypot(x, z, p[1] - s.crown.y) < s.crown.r) return true;
    }
    return false;
  }

  /** How far she stays away from something that is parked, in meters, so that the camera fits in between. */
  private get room(): number { return this.camera.closest + 0.2; }
  /** Pushes a spot out of everything solid. */
  bump([x, z]: Spot, from: Spot = this.at): Spot {
    const { edge, pond, bridge } = this.town, body = CONFIG.town.body;
    x = clamp(x, edge.x[0] + 0.8, edge.x[1] - 0.8); z = clamp(z, edge.z[0] + 0.8, edge.z[1] - 0.8);
    for (const s of [...this.parked, ...this.solids, ...this.moving]) {
      const r = this.parked.includes(s) ? this.room : body;
      const [a, b] = local(s, [x, z]);
      if ('half' in s) {
        const w = s.half[0] + r - Math.abs(a), d = s.half[1] + r - Math.abs(b);
        if (w > 0 && d > 0) [x, z] = world(s, w < d ? [a + Math.sign(a || 1) * w, b] : [a, b + Math.sign(b || 1) * d]);
      } else {
        const l = Math.hypot(a, b) || 0.01, k = s.r + r;
        if (l < k) [x, z] = [s.at[0] + (a / l) * k, s.at[1] + (b / l) * k];
      }
    }
    // Something else pushed her back towards what is parked: there is no way through there, so she stays where she was.
    if (this.parked.some((s) => { const [a, b] = local(s, [x, z]); return 'half' in s && Math.abs(a) < s.half[0] + this.room - 0.01 && Math.abs(b) < s.half[1] + this.room - 0.01; })) return [...from];
    if (!pond || !bridge) return [x, z];
    // On the bridge, stay between the rails. Everywhere else, stay out of the pond.
    const rail = bridge.width / 2 - body, over = Math.abs(z - bridge.at[1]) < bridge.length / 2, was = Math.abs(from[0] - bridge.at[0]) <= rail + 0.01;
    if (over && was) return [clamp(x, bridge.at[0] - rail, bridge.at[0] + rail), z];
    const px = (x - pond.at[0]) / (pond.half[0] + 0.75), pz = (z - pond.at[1]) / (pond.half[1] + 0.75), l = Math.hypot(px, pz);
    if (l < 1 && l > 0) return [pond.at[0] + (px / l) * (pond.half[0] + 0.75), pond.at[1] + (pz / l) * (pond.half[1] + 0.75)];
    return [x, z];
  }
}

export function heightAt({ bridge: b, low }: Pick<Outdoors, 'bridge' | 'low'>, [x, z]: Spot): number {
  if (low?.areas.some((a) => x > a.x[0] && x < a.x[1] && z > a.z[0] && z < a.z[1])) return -low.deep;
  if (!b) return 0;
  const t = Math.abs(z - b.at[1]) / (b.length / 2);
  return Math.abs(x - b.at[0]) <= b.width / 2 && t < 1 ? arch(t, b.rise) : 0;
}

/** From the world into the solid's own directions, and back. */
function local(s: Solid, [x, z]: Spot): Spot { const dx = x - s.at[0], dz = z - s.at[1], a = s.turn ?? 0, c = Math.cos(a), n = Math.sin(a); return [c * dx - n * dz, n * dx + c * dz]; }
function world(s: Solid, [a, b]: Spot): Spot { const t = s.turn ?? 0, c = Math.cos(t), n = Math.sin(t); return [s.at[0] + c * a + n * b, s.at[1] - n * a + c * b]; }
