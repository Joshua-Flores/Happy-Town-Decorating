import type { Object3D } from 'three';
import { CONFIG } from '../config';
import type { PandaLook } from '../data/panda';
import { M4, type Mat4 } from '../engine/math';
import { disposeModel, Prop, type Model } from '../engine/toon';
import { floatModel, pandaModels, snackModel } from '../models';
import { joints, type PandaFace } from '../models/panda';
import type { Figure } from './panda';

const HEARTS = 4;

/** Draws the panda, in whichever scene it is right now. */
export class PandaProps {
  private models: Model[] = [];
  private parts: { body: Prop; heads: Record<PandaFace, Prop>; shape: Prop; front: Prop[]; hind: Prop[] } | null = null;
  private readonly snack = new Prop(snackModel());
  private readonly floats = { heart: Array.from({ length: HEARTS }, () => new Prop(floatModel('heart'))), z: Array.from({ length: HEARTS }, () => new Prop(floatModel('z'))) };

  constructor(private look: PandaLook) {}

  private get all(): Prop[] { const p = this.parts; return [...(p ? [p.body, ...Object.values(p.heads), p.shape, ...p.front, ...p.hind] : []), this.snack, ...this.floats.heart, ...this.floats.z]; }

  wear(look: PandaLook): void {
    if (this.parts) this.all.forEach((p) => p.removeFromParent());
    this.models.forEach(disposeModel);
    this.models = [];
    this.parts = null;
    this.look = look;
  }
  hide(): void { this.all.forEach((p) => { p.visible = false; }); }
  highlight(on: boolean): void { const p = this.parts; if (p) { [p.body, p.shape, ...p.front, ...p.hind].forEach((q) => q.highlight(on)); p.shape.visible = on && p.body.visible; } }

  /** `toward` is the way the hearts face, so they always look like hearts. */
  show(scene: Object3D, f: Figure, toward: number): void {
    if (!this.parts) {
      const m = pandaModels(this.look), two = (model: Model) => [new Prop(model), new Prop(model)];
      this.models = [m.body, ...Object.values(m.heads), m.shape, m.front, m.hind];
      this.parts = { body: new Prop(m.body), heads: { calm: new Prop(m.heads.calm), joy: new Prop(m.heads.joy), asleep: new Prop(m.heads.asleep) }, shape: new Prop(m.shape), front: two(m.front), hind: two(m.hind) };
    }
    for (const p of this.all) if (p.parent !== scene) scene.add(p);
    this.hide();
    const { parts } = this, all = M4.of(M4.move(f.at[0], f.at[1] + f.up, f.at[2]), M4.ry(f.facing), M4.rz(f.waddle), M4.scale(f.size)), j = joints(f.posture, f.swing, f.breath, f.look);
    const put = (p: Prop, m: Mat4) => { p.visible = true; p.setMatrix(M4.of(all, m)); };
    put(parts.body, j.body);
    put(parts.heads[f.face], j.head);
    put(parts.shape, j.head);
    parts.shape.visible = false; // only while it is lit up
    parts.front.forEach((p, i) => put(p, j.front[i]));
    parts.hind.forEach((p, i) => put(p, j.hind[i]));
    if (f.snack) put(this.snack, M4.move(0, f.posture.head[0] - 0.2, f.posture.head[1] + 0.27));
    const { rise } = CONFIG.panda.floats;
    for (const { kind, age, n } of f.floats) {
      const p = this.floats[kind][n % HEARTS], top = M4.pt(all, [Math.sin(n * 2.4) * 0.2, f.posture.head[0] + 0.32, f.posture.head[1]]), big = Math.sin(Math.min(1, age * 3) * Math.PI * 0.5) * Math.min(1, (1 - age) * 4) * (0.8 + (n % 3) * 0.2);
      p.visible = true;
      p.setMatrix(M4.of(M4.move(top[0], top[1] + age * rise, top[2]), M4.ry(toward), M4.move(Math.sin(age * 5 + n) * 0.06, 0, 0), M4.scale(Math.max(0.01, big))));
    }
  }
}
