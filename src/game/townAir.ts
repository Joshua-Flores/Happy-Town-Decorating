import { Color, type Fog, type Scene } from 'three';
import { CONFIG } from '../config';
import type { Vec3 } from '../engine/math';
import type { Renderer } from '../engine/renderer';
import { Sky } from '../engine/sky';
import { daySky } from '../models/cityGround';

/** The sky and the haze over Happy Town: golden in the evening, and blue in the morning. `painting` is the evening sky. */
export class TownAir {
  private readonly evening: Sky;
  private morning: Sky | null = null;

  constructor(private readonly scene: Scene, private readonly renderer: Renderer, painting: string) {
    this.evening = new Sky(renderer.texture(painting, true));
    this.evening.setFlash([0, 0, 0]);
    scene.add(this.evening);
  }
  /** Fireworks light up the clouds. They are only there in the evening. */
  setFlash(color: readonly number[]): void { this.evening.setFlash(color); }
  /** `morning` goes from 0 in the evening to 1. The blue sky is only painted once she has slept. */
  around(eye: Vec3, morning: number): void {
    const { light, day } = CONFIG;
    if (morning && !this.morning) { this.morning = new Sky(this.renderer.texture(daySky(), true), day.sky, 88); this.morning.setFlash([0, 0, 0]); this.scene.add(this.morning); }
    this.morning?.veil(morning);
    for (const s of [this.evening, this.morning]) s?.position.set(...eye);
    (this.scene.fog as Fog).color.set(light.haze.color).lerp(new Color(day.haze), morning);
  }
}
