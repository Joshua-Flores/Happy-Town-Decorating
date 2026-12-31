import type { Object3D } from 'three';
import { M4, type Vec3 } from '../engine/math';
import { disposeModel, Prop, type Model } from '../engine/toon';
import type { WalkingModels } from '../models';
import type { Joints } from '../models/avatar';
import { SIDES } from '../models/body';

/** How someone walks. `long` is meters for a left and a right step, and the swings are radians. */
export interface Step { long: number; swing: number; runSwing: number; arms: number; bounce: number; sway: number }

/** Someone in pieces that swing as they walk. */
export class WalkingBody {
  private readonly trunk: Prop;
  private readonly legs: Prop[];
  private readonly arms: Prop[];
  private readonly props: Prop[];

  constructor(scene: Object3D, private readonly models: WalkingModels, private readonly joints: Joints) {
    const prop = (m: Model) => new Prop(m);
    this.trunk = prop(models.trunk);
    this.legs = models.legs.map(prop);
    this.arms = models.arms.map(prop);
    this.props = [this.trunk, ...this.legs, ...this.arms];
    scene.add(...this.props);
  }

  set visible(on: boolean) { this.props.forEach((p) => { p.visible = on; }); }
  highlight(on: boolean): void { this.props.forEach((p) => p.highlight(on)); }

  /** `walked` is in meters, and `pace` is 0 when standing, 1 walking and more when running. */
  show(at: Vec3, facing: number, walked: number, pace: number, now: number, calm: boolean, step: Step, size = 1): void {
    const { hip, shoulder } = this.joints, a = (walked / step.long) * Math.PI * 2, go = Math.min(1, pace), swing = (step.swing + (step.runSwing - step.swing) * Math.max(0, Math.min(1, pace - 1))) * go;
    const up = calm ? 0 : Math.abs(Math.cos(a)) * step.bounce * go + Math.sin(now * 2.2) * 0.004 * (1 - go);
    const body = M4.of(M4.move(at[0], at[1] + up, at[2]), M4.ry(facing), M4.rz(calm ? 0 : Math.sin(a) * step.sway * go), M4.scale(size));
    const hang = (p: Prop, [x, y]: readonly [number, number], s: number, turn: number) => p.setMatrix(M4.of(body, M4.move(s * x, y, 0), M4.rx(turn), M4.move(-s * x, -y, 0)));
    this.trunk.setMatrix(body);
    SIDES.forEach((s, i) => { hang(this.legs[i], hip, s, Math.sin(a) * swing * s); hang(this.arms[i], shoulder, s, -Math.sin(a) * swing * step.arms * s); });
    this.visible = true;
  }

  /** Standing or sitting still in a pose: how far they lean forward from their hips, each leg back, and each arm up from their side. `reach` is how far each arm goes forward. All of it in radians. */
  pose(at: Vec3, facing: number, { lean, legs, arms, reach = [0, 0] }: { lean: number; legs: [number, number]; arms: [number, number]; reach?: [number, number] }): void {
    const { hip, shoulder } = this.joints, base = M4.of(M4.move(...at), M4.ry(facing)), body = M4.of(base, M4.move(0, hip[1], 0), M4.rx(lean), M4.move(0, -hip[1], 0));
    this.trunk.setMatrix(body);
    SIDES.forEach((s, i) => { this.legs[i].setMatrix(M4.of(base, M4.move(s * hip[0], hip[1], 0), M4.rx(legs[i]), M4.move(-s * hip[0], -hip[1], 0))); this.arms[i].setMatrix(M4.of(body, M4.move(s * shoulder[0], shoulder[1], 0), M4.rx(-reach[i]), M4.rz(s * arms[i]), M4.move(-s * shoulder[0], -shoulder[1], 0))); });
    this.visible = true;
  }

  dispose(): void {
    this.props.forEach((p) => { p.removeFromParent(); p.dispose(); });
    [this.models.trunk, ...this.models.legs, ...this.models.arms].forEach(disposeModel);
  }
}
