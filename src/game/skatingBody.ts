import type { Object3D } from 'three';
import { disposeModel, Prop, type Model } from '../engine/toon';
import { dizzyStarsModel, type SkatingModels } from '../models';
import type { Stance } from './skateStance';

/** Her in white skates, in pieces that bend at the knees and the ankles too. */
export class SkatingBody {
  private readonly props: { [K in keyof SkatingModels]: Prop[] };
  private readonly all: Prop[];
  private readonly stars = new Prop(dizzyStarsModel());

  constructor(scene: Object3D, private readonly models: SkatingModels) {
    const props = (m: Model[]) => m.map((one) => new Prop(one));
    this.props = { trunk: props(models.trunk), arms: props(models.arms), thighs: props(models.thighs), shins: props(models.shins), feet: props(models.feet) };
    this.all = Object.values(this.props).flat();
    scene.add(...this.all, this.stars);
  }

  set visible(on: boolean) { this.all.forEach((p) => { p.visible = on; }); if (!on) this.stars.visible = false; }

  show({ trunk, arms, thighs, shins, feet, stars }: Stance): void {
    this.props.trunk[0].setMatrix(trunk);
    for (const [props, at] of [[this.props.arms, arms], [this.props.thighs, thighs], [this.props.shins, shins], [this.props.feet, feet]] as const) props.forEach((p, i) => p.setMatrix(at[i]));
    this.visible = true;
    this.stars.visible = !!stars;
    if (stars) this.stars.setMatrix(stars);
  }

  dispose(): void { [...this.all, this.stars].forEach((p) => { p.removeFromParent(); p.dispose(); }); Object.values(this.models).flat().forEach(disposeModel); }
}
