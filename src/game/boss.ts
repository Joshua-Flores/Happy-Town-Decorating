import type { Object3D } from 'three';
import { CONFIG } from '../config';
import type { Boss } from '../data/office';
import { M4, type Vec3 } from '../engine/math';
import { Prop } from '../engine/toon';
import { shopkeeperModel, walkingModels } from '../models';
import { GROWN_UP } from '../models/avatar';
import { WalkingBody } from './walkingBody';

const turn = (from: number, to: number, k: number): number => { const d = to - from; return from + Math.atan2(Math.sin(d), Math.cos(d)) * k; };

/** Where the boss is. He walks from one office to the other, and looks at her when he stands still. */
export class BossWalk {
  facing = 0;
  walked = 0;
  pace = 0;
  private route: [number, number][] = [];
  constructor(public at: [number, number]) {}

  get walking(): boolean { return this.route.length > 0; }
  /** Where he is going, or where he is. */
  get end(): [number, number] { return this.route.at(-1) ?? this.at; }
  place(at: [number, number], facing: number): void { this.at = at; this.facing = facing; this.route = []; this.pace = 0; }
  walkTo(route: [number, number][]): void { this.route = route; }

  step(dt: number, her: readonly [number, number]): void {
    const { walk, ease, turnEase, wait } = CONFIG.office.boss, [x, z] = this.at, hers = [her[0] - x, her[1] - z], near = Math.hypot(...hers);
    while (this.route.length && Math.hypot(this.route[0][0] - x, this.route[0][1] - z) < 0.03) this.route.shift();
    const next = this.route[0], dx = next ? next[0] - x : 0, dz = next ? next[1] - z : 0, far = Math.hypot(dx, dz);
    const inTheWay = !!next && near < wait && dx * hers[0] + dz * hers[1] > 0.5 * near * far;
    this.pace += ((next && !inTheWay ? 1 : 0) - this.pace) * (1 - Math.exp(-dt * ease));
    if (!next && this.pace < 0.02) this.pace = 0;
    if (next) { const go = Math.min(far, walk * this.pace * dt); this.at = [x + (dx / far) * go, z + (dz / far) * go]; this.walked += go; }
    const to = next && !inTheWay ? Math.atan2(dx, dz) : near > 0.05 ? Math.atan2(hers[0], hers[1]) : this.facing;
    this.facing = turn(this.facing, to, 1 - Math.exp(-dt * turnEase));
  }
}

/** Draws him: in pieces that swing while he walks, and with his arms up when he is happy. */
export class BossBody {
  private readonly body: WalkingBody;
  private readonly joy: Prop;
  constructor(scene: Object3D, private readonly boss: Boss) {
    this.body = new WalkingBody(scene, walkingModels(boss.look, true, 'glitz'), GROWN_UP);
    this.joy = new Prop(shopkeeperModel({ ...boss, wears: 'glitz' }, 'joy'));
    scene.add(this.joy);
  }
  /** How high the top of his head is. */
  get high(): number { return GROWN_UP.high * this.boss.size; }
  show({ at: [x, z], facing, walked, pace }: Pick<BossWalk, 'at' | 'facing' | 'walked' | 'pace'>, { happy, hop, lit, now, calm }: { happy: boolean; hop: number; lit: boolean; now: number; calm: boolean }): void {
    const at: Vec3 = [x, hop, z], still = pace === 0 && happy;
    this.joy.visible = still;
    if (still) { this.body.visible = false; this.joy.setMatrix(M4.of(M4.move(...at), M4.ry(facing), M4.scale(this.boss.size))); } else this.body.show(at, facing, walked, pace, now, calm, CONFIG.office.boss.step, this.boss.size);
    this.body.highlight(lit); this.joy.highlight(lit);
  }
}
