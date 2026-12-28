import { CONFIG } from '../config';
import type { Level } from '../data/types';
import { clamp } from '../engine/math';
import type { View } from '../engine/renderer';

/** Something round you can't walk through: x, z, distance. */
export type Obstacle = [number, number, number];
export interface Steps { forward: number; side: number; turn: number; run: boolean; edge: number }

/** You: where you stand, where you look, and how you walk. */
export class Player {
  readonly view: View;
  /** Where a click on the ground is taking you. */
  goTo: [number, number] | null = null;
  private velocity: [number, number] = [0, 0];
  private stride = 0;

  constructor(private readonly level: Level) {
    const { at, yaw, pitch } = level.start;
    this.view = { pos: [at[0], CONFIG.eye, at[1]], yaw, pitch, fov: CONFIG.fov };
  }

  lookBy(dx: number, dy: number): void {
    this.view.yaw -= dx * CONFIG.look;
    this.view.pitch = clamp(this.view.pitch - dy * CONFIG.look, CONFIG.pitch.min, CONFIG.pitch.max);
  }

  step(dt: number, { forward, side, turn, run, edge }: Steps, obstacles: Obstacle[], calm: boolean): void {
    const v = this.view, speed = run ? CONFIG.run : CONFIG.walk;
    v.yaw += (turn * CONFIG.turn + edge * CONFIG.edgeTurn) * dt;
    const sin = Math.sin(v.yaw), cos = Math.cos(v.yaw);
    let want: [number, number] = [0, 0];
    if (forward || side) {
      const l = Math.hypot(forward, side);
      want = [((-sin * forward + cos * side) / l) * speed, ((-cos * forward - sin * side) / l) * speed];
    } else if (this.goTo) {
      const dx = this.goTo[0] - v.pos[0], dz = this.goTo[1] - v.pos[2], l = Math.hypot(dx, dz);
      if (l < 0.25) this.goTo = null; else want = [(dx / l) * speed, (dz / l) * speed];
    }
    const ease = 1 - Math.exp(-dt * CONFIG.walkEase);
    this.velocity = [this.velocity[0] + (want[0] - this.velocity[0]) * ease, this.velocity[1] + (want[1] - this.velocity[1]) * ease];
    const { walkTo } = this.level;
    let x = clamp(v.pos[0] + this.velocity[0] * dt, -walkTo.x, walkTo.x), z = clamp(v.pos[2] + this.velocity[1] * dt, -walkTo.z, walkTo.z);
    for (const [ox, oz, r] of obstacles) {
      const dx = x - ox, dz = z - oz, l = Math.hypot(dx, dz) || 0.01;
      if (l < r) { x = ox + (dx / l) * r; z = oz + (dz / l) * r; }
    }
    const moved = Math.hypot(x - v.pos[0], z - v.pos[2]), pace = Math.hypot(...this.velocity);
    if (this.goTo && moved < 0.002 && pace > 1) this.goTo = null; // stuck, so stop trying
    this.stride += moved;
    v.pos = [x, CONFIG.eye + (calm ? 0 : Math.sin(this.stride * CONFIG.bob.stride) * CONFIG.bob.height * Math.min(1, pace / 2)), z];
  }
}
