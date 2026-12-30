import type { Object3D } from 'three';
import { CONFIG } from '../config';
import { M4, type Mat4 } from '../engine/math';
import { Prop } from '../engine/toon';
import { fishModel } from '../models';
import { FISH_KINDS, WATER } from '../models/storeThings';

const rnd = (n: number) => { const v = Math.sin(n * 91.7 + 4.1) * 43758.5; return v - Math.floor(v); };

/** The fish in every giant aquarium. Each one swims in its own long circle. */
export class Fish {
  private readonly props: Prop[] = [];
  constructor(private readonly scene: Object3D) {}

  /** `tanks` says where the aquariums are. With reduced motion the fish hang still. */
  show(tanks: { id: number; at: Mat4 }[], now: number, calm: boolean): void {
    const { count, size, round: [quick, slow], bob, wag } = CONFIG.home.fish, { at, half } = WATER, time = calm ? 0 : now;
    while (this.props.length < tanks.length * count) { const p = new Prop(fishModel(this.props.length % FISH_KINDS)); this.scene.add(p); this.props.push(p); }
    this.props.forEach((p, n) => {
      const tank = tanks[Math.floor(n / count)], i = n % count, r = (k: number) => rnd(i * 7 + k + tank.id * 31);
      p.visible = !!tank;
      if (!tank) return;
      const way = i % 2 ? 1 : -1, a = (time / (quick + r(1) * (slow - quick)) + r(2)) * Math.PI * 2 * way, wide = half[0] * (0.7 + r(3) * 0.3), deep = half[2] * (0.5 + r(4) * 0.5);
      const x = Math.cos(a) * wide, z = Math.sin(a) * deep, y = ((i + 0.5) / count) * 2 * half[1] - half[1] + Math.sin(time * 0.7 + i) * bob, turn = Math.atan2(-Math.cos(a) * deep * way, -Math.sin(a) * wide * way);
      p.setMatrix(M4.of(tank.at, M4.move(at[0] + x, at[1] + y, at[2] + z), M4.ry(turn + Math.sin(time * wag.speed + i * 2) * wag.wide), M4.scale(size * (0.8 + r(5) * 0.45))));
    });
  }
}
