import { Box3, type Scene } from 'three';
import { CONFIG } from '../config';
import type { ColorId } from '../data/colors';
import type { Food } from '../data/furniture';
import type { Look } from '../data/looks';
import { M4, V, type Mat4, type Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';
import { disposeModel, Prop, type Model } from '../engine/toon';
import { crumbModel, eatingArmModel, pieceModel, toolModel } from '../models';
import { END, type FoodId } from '../models/servings';
import type { EatingPose } from './eating';

const mix = (a: readonly number[], b: readonly number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
interface Crumb { prop: Prop; at: Vec3; by: Vec3; t: number }

/** Draws her hand with what she eats, right in front of her eyes. */
export class EatingHands {
  private readonly arm: { prop: Prop; model: Model };
  private readonly tool: Prop | null;
  /** The food, by how much of it is gone. */
  private readonly pieces = new Map<number, { prop: Prop; model: Model; box: Box3 }>();
  private readonly whole: Box3;
  private crumbs: Crumb[] = [];

  /** `n` is which serving it is, counted from 0. */
  constructor(private readonly scene: Scene, look: Look, private readonly what: { id: FoodId; food: Food; n: number; color?: ColorId }) {
    const model = eatingArmModel(look), { with: by } = what.food;
    this.arm = { model, prop: new Prop(model) };
    this.tool = by === 'hand' || by === 'glass' ? null : new Prop(toolModel(by));
    scene.add(this.arm.prop); if (this.tool) scene.add(this.tool);
    this.whole = this.piece(0).box;
  }
  private piece(eaten: number): { prop: Prop; model: Model; box: Box3 } {
    let p = this.pieces.get(eaten);
    if (!p) {
      const { id, n, color, food } = this.what, model = pieceModel(id, n, color, eaten, food.with === 'glass'), prop = new Prop(model);
      model.geometry.computeBoundingBox();
      this.pieces.set(eaten, (p = { prop, model, box: model.geometry.boundingBox!.clone() }));
      this.scene.add(prop);
    }
    return p;
  }

  /** `table` is where it came from in the room, and where a glass goes back to. */
  draw(pose: EatingPose, view: View, table: Vec3, dt: number): void {
    const { hold, mouth, tilt, close } = CONFIG.eat, { food } = this.what, { whole } = this, by = food.with, glass = by === 'glass', hand = by === 'hand', now = this.piece(hand || glass ? Math.min(pose.eaten, hand ? 1 - 1 / food.mouthfuls : 1) : 0), { box } = now;
    const eyes = M4.of(M4.move(...view.pos), M4.ry(view.yaw), M4.rx(view.pitch), M4.scale(close)), low: Vec3 = [0.03 * pose.low, -0.34 * pose.low, 0];
    const still = glass || whole.max.y - whole.min.y > 0.09 ? tilt.tall : tilt.flat, lean = M4.rx(glass ? still + (tilt.drink - still) * pose.near : hand || glass ? still : 0.4);
    // What touches her mouth: the front of it, the rim of the glass, or the end of the straw.
    const touch: Vec3 = glass ? [0, box.max.y, food.straw ? 0 : whole.max.z] : [0, 0, hand ? box.max.z : 0], middle = mix(hold, V.sub(mouth, M4.pt(lean, touch)), pose.near) as Vec3;
    const down = V.add(middle, low), held = M4.of(M4.move(...(hand || glass ? middle : down)), lean);
    for (const p of this.pieces.values()) p.prop.visible = p === now && pose.full;
    const inHand = M4.of(eyes, held, M4.scale(1, 1 - pose.slurped * 0.93, 1));
    now.prop.setMatrix((hand || glass) && pose.lifted < 1 ? (mix(M4.of(M4.move(...table), M4.ry(view.yaw)), inHand, pose.lifted) as Mat4) : inHand);
    this.tool?.setMatrix(M4.of(eyes, held));
    const grip = M4.pt(lean, hand || glass ? [whole.max.x + 0.012, glass ? whole.min.y * 0.35 : (whole.min.y + whole.max.y) / 2, glass ? 0.01 : whole.min.z * 0.3] : END);
    this.arm.prop.setMatrix(M4.of(eyes, M4.move(...V.add(down, grip))));
    this.fall(dt, eyes);
  }

  /** Crumbs fall off where she bites. */
  crumble(color: string): void {
    const { many, apart } = CONFIG.eat.crumbs, [x, y, z] = CONFIG.eat.mouth;
    for (let i = 0; i < many; i++) { const prop = new Prop(crumbModel(color)); this.scene.add(prop); this.crumbs.push({ prop, at: [x + (Math.random() - 0.5) * 0.06, y + 0.045, z - 0.1], by: [(Math.random() - 0.5) * apart, Math.random() * apart * 0.8, -Math.random() * apart * 0.5], t: 0 }); }
  }
  private fall(dt: number, eyes: Mat4): void {
    const { seconds, fall } = CONFIG.eat.crumbs;
    this.crumbs = this.crumbs.filter((c) => {
      c.t += dt; c.by[1] -= fall * dt;
      c.at = V.add(c.at, V.mul(c.by, dt)) as Vec3;
      c.prop.setMatrix(M4.of(eyes, M4.move(...c.at)));
      if (c.t > seconds) c.prop.removeFromParent();
      return c.t <= seconds;
    });
  }

  dispose(): void {
    for (const { prop, model } of [this.arm, ...this.pieces.values()]) { prop.removeFromParent(); disposeModel(model); }
    this.tool?.removeFromParent();
    this.crumbs.forEach((c) => c.prop.removeFromParent());
  }
}
