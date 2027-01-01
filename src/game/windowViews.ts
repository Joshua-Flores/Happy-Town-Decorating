import type { Scene } from 'three';
import { CONFIG } from '../config';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop } from '../engine/toon';
import { paintView, windowViews, type Inside } from '../models/house';

/** What is painted behind the windows: trees in the evening sun, and the same trees in the morning. */
export class WindowViews {
  private readonly evening: Prop;
  private morning: Prop | null = null;

  constructor(private readonly scene: Scene, private readonly renderer: Renderer, private readonly inside: Inside) { this.evening = this.made(false); }
  private made(morning: boolean): Prop {
    const p = new Prop(makeModel(windowViews(this.inside, morning ? 0.012 : 0.008), { line: 0, castShadow: false, map: this.renderer.texture(paintView(morning)), mapGlow: CONFIG.home.windowGlow }), morning ? { opacity: 0.99 } : {});
    this.scene.add(p);
    return p;
  }
  /** `morning` goes from 0 in the evening to 1, and `dark` from 0 to 1 at night. The morning is only painted once she has slept. */
  show(morning: number, dark: number): void {
    if (morning) this.morning ??= this.made(true);
    if (this.morning) { this.morning.visible = morning > 0; this.morning.fade(morning); this.morning.darken(dark); }
    this.evening.darken(dark);
  }
}
