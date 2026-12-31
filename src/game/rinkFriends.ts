import { CONFIG } from '../config';
import { rinkSkaters, type RinkSkater } from '../data/skaters';
import { TRICKS } from '../data/skateMoves';
import type { City } from '../data/types';
import { clamp } from '../engine/math';
import { outOf } from '../models/rinkShape';
import { Skater } from './skater';

type Spot = [number, number];

/** Somebody else on the ice. */
export interface Friend { who: RinkSkater; skater: Skater; /** Seconds until they do a trick. */ next: number; /** How many times they have said something. */ said: number }

/** The other skaters. They all go around the same way, each in their own lane, do a trick now and then, and skate around each other and around her. When she bumps into one of them, both fall. */
export class RinkFriends {
  readonly all: Friend[];
  /** Whoever is saying something after a fall, and for how much longer. */
  talking: { friend: Friend; line: string; left: number } | null = null;

  constructor(private readonly rink: City['rink'], private readonly random: () => number = Math.random) {
    const { at, half } = rink;
    this.all = rinkSkaters.map((who, i) => {
      const a = (i / rinkSkaters.length) * Math.PI * 2 + 0.6, skater = new Skater(rink, [at[0] + Math.cos(a) * half[0] * 0.6, at[1] + Math.sin(a) * (half[1] - who.lane)], Math.atan2(-Math.sin(a), Math.cos(a)));
      skater.pace = who.pace;
      return { who, skater, next: 4 + i * 5, said: 0 };
    });
  }

  /** Where they want to go: along the boards in their lane, but not into anybody. */
  private way({ who, skater }: Friend, others: Skater[]): Spot {
    const { look, side, back } = CONFIG.city.skating.friends, { far, way: [nx, nz] } = outOf(this.rink, skater.at), off = clamp((far + who.lane) * back, -0.9, 0.9), sin = Math.sin(skater.facing), cos = Math.cos(skater.facing);
    let x = nz - nx * off, z = -nx - nz * off;
    for (const o of others) {
      const dx = o.at[0] - skater.at[0], dz = o.at[1] - skater.at[1], d = Math.hypot(dx, dz), ahead = dx * sin + dz * cos, across = dx * cos - dz * sin;
      if (d > look || ahead < -0.3) continue;
      const push = (1 - d / look) * side * (across > 0 ? -1 : 1);
      x += cos * push; z += -sin * push;
    }
    return [x, z];
  }

  /** `her` is null while she isn't on the ice. Returns whether she has just bumped into somebody. */
  step(dt: number, her: Skater | null): boolean {
    const { friends: { trick, clear }, bump, fall } = CONFIG.city.skating;
    let crash = false;
    if (this.talking && (this.talking.left -= dt) < 0) this.talking = null;
    for (const f of this.all) {
      const { skater } = f, others = [...this.all.filter((o) => o !== f).map((o) => o.skater), ...(her ? [her] : [])];
      if ((f.next -= dt) < 0) {
        const room = others.every((o) => Math.hypot(o.at[0] - skater.at[0], o.at[1] - skater.at[1]) > clear) && outOf(this.rink, skater.at).far < -1.5;
        if (room && skater.do(TRICKS[Math.floor(this.random() * TRICKS.length)].is)) f.next = trick[0] + this.random() * (trick[1] - trick[0]); else f.next = 0.5;
      }
      skater.step(dt, this.way(f, others));
    }
    const on = [...this.all.map((f) => ({ skater: f.skater, friend: f as Friend | null })), ...(her ? [{ skater: her, friend: null }] : [])];
    on.forEach((a, i) => on.slice(i + 1).forEach((b) => {
      const dx = b.skater.at[0] - a.skater.at[0], dz = b.skater.at[1] - a.skater.at[1], d = Math.hypot(dx, dz) || 0.01;
      if (d >= bump.near) return;
      const n: Spot = [dx / d, dz / d], va = a.skater.velocity, vb = b.skater.velocity, closing = (va[0] - vb[0]) * n[0] + (va[1] - vb[1]) * n[1];
      if (a.friend && !b.friend && (closing > bump.least || b.skater.speed > bump.moving) && a.skater.steady && b.skater.steady) {
        // Whoever was faster gives the other one a push. One lands on their bottom and the other on their belly.
        const belly = this.random() < 0.5, hard = Math.max(fall.push, closing * 0.5);
        a.skater.tumble([-n[0] * hard + va[0] * 0.1, -n[1] * hard + va[1] * 0.1], belly ? 'bottom' : 'belly');
        b.skater.tumble([n[0] * hard + vb[0] * 0.1, n[1] * hard + vb[1] * 0.1], belly ? 'belly' : 'bottom');
        this.talking = { friend: a.friend, line: a.friend.who.says[a.friend.said++ % a.friend.who.says.length], left: fall.says };
        crash = true;
        return;
      }
      const apart = (bump.near - d) / 2;
      a.skater.nudge([-n[0] * apart, -n[1] * apart]); b.skater.nudge([n[0] * apart, n[1] * apart]);
    }));
    return crash;
  }
}
