import { CONFIG } from '../config';
import type { Level } from '../data/types';
import { clamp, type Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';

/** Something round you can't walk through: x, z, distance. */
export type Obstacle = [number, number, number];
export interface Steps { forward: number; side: number; turn: number; run: boolean; edge: number }

/** What you walk on. */
export interface Ground {
  start: { at: [number, number]; yaw: number; pitch: number };
  /** Where your feet end up when they try to go from one spot to another. */
  step(from: Vec3, to: [number, number]): Vec3;
}

/** The party street: flat, with round things to walk around. */
export class StreetGround implements Ground {
  obstacles: Obstacle[] = [];
  constructor(private readonly level: Level) {}
  get start() { return this.level.start; }
  step(_: Vec3, to: [number, number]): Vec3 {
    const { walkTo } = this.level;
    let x = clamp(to[0], -walkTo.x, walkTo.x), z = clamp(to[1], -walkTo.z, walkTo.z);
    for (const [ox, oz, r] of this.obstacles) {
      const dx = x - ox, dz = z - oz, l = Math.hypot(dx, dz) || 0.01;
      if (l < r) { x = ox + (dx / l) * r; z = oz + (dz / l) * r; }
    }
    return [x, 0, z];
  }
}

/** You: where you stand, where you look, and how you walk. */
export class Player {
  readonly view: View;
  /** The spots a click is taking you to, one after the other. */
  private route: [number, number][] = [];
  private feet = 0;
  private velocity: [number, number] = [0, 0];
  /** Meters walked. It drives the bobbing, and the sound of your steps. */
  walked = 0;

  constructor(private readonly ground: Ground) {
    this.view = { pos: [0, 0, 0], yaw: 0, pitch: 0, fov: CONFIG.fov };
    this.restart();
  }

  /** Back to where you start in this place. */
  restart(): void {
    const { at, yaw, pitch } = this.ground.start;
    Object.assign(this.view, { pos: [at[0], CONFIG.eye, at[1]], yaw, pitch });
    this.velocity = [0, 0];
    this.feet = 0;
    this.stop();
  }

  /** How high your feet are. */
  get standsAt(): number { return this.feet; }

  walkTo(...route: [number, number][]): void { this.route = route; }
  stop(): void { this.route = []; }

  lookBy(dx: number, dy: number): void {
    this.view.yaw -= dx * CONFIG.look;
    this.view.pitch = clamp(this.view.pitch - dy * CONFIG.look, CONFIG.pitch.min, CONFIG.pitch.max);
  }

  step(dt: number, { forward, side, turn, run, edge }: Steps, calm: boolean): void {
    const v = this.view, speed = run ? CONFIG.run : CONFIG.walk;
    v.yaw += (turn * CONFIG.turn + edge * CONFIG.edgeTurn) * dt;
    const sin = Math.sin(v.yaw), cos = Math.cos(v.yaw);
    let want: [number, number] = [0, 0];
    if (forward || side) {
      const l = Math.hypot(forward, side);
      want = [((-sin * forward + cos * side) / l) * speed, ((-cos * forward - sin * side) / l) * speed];
    } else if (this.route.length) {
      const [[tx, tz]] = this.route, dx = tx - v.pos[0], dz = tz - v.pos[2], l = Math.hypot(dx, dz);
      if (l < 0.25) this.route.shift(); else want = [(dx / l) * speed, (dz / l) * speed];
    }
    const ease = 1 - Math.exp(-dt * CONFIG.walkEase);
    this.velocity = [this.velocity[0] + (want[0] - this.velocity[0]) * ease, this.velocity[1] + (want[1] - this.velocity[1]) * ease];
    const [x, y, z] = this.ground.step([v.pos[0], this.feet, v.pos[2]], [v.pos[0] + this.velocity[0] * dt, v.pos[2] + this.velocity[1] * dt]);
    this.feet = y;
    const moved = Math.hypot(x - v.pos[0], z - v.pos[2]), pace = Math.hypot(...this.velocity);
    if (this.route.length && moved < 0.002 && pace > 1) this.stop(); // stuck, so stop trying
    this.walked += moved;
    v.pos = [x, y + CONFIG.eye + (calm ? 0 : Math.sin(this.walked * CONFIG.bob.stride) * CONFIG.bob.height * Math.min(1, pace / 2)), z];
  }
}
