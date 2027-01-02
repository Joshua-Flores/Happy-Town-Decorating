import { Color, type Fog, type Scene, type Texture } from 'three';
import { CONFIG } from '../config';
import type { Vec3 } from '../engine/math';
import type { Renderer } from '../engine/renderer';
import { Clouds, Sky } from '../engine/sky';
import { LOOK } from '../engine/surfaces';
import { daySky } from '../models/cityGround';
import { paintClouds } from '../models/clouds';

let heaps: Texture | null = null;

/** The sky and the haze over Happy Town: golden in the evening, and blue in the morning. `painting` is the evening sky. */
export class TownAir {
  private readonly evening: Sky;
  private morning: Sky | null = null;
  private readonly clouds: Clouds | null = null;

  constructor(private readonly scene: Scene, private readonly renderer: Renderer, painting: string) {
    this.evening = new Sky(renderer.texture(painting, true));
    this.evening.setFlash([0, 0, 0]);
    scene.add(this.evening);
    if (!LOOK.rich) return;
    this.clouds = new Clouds((heaps ??= renderer.texture(paintClouds(Clouds.HIGH))));
    this.clouds.material.opacity = CONFIG.rich.clouds.much;
    scene.add(this.clouds);
  }
  /** Fireworks light up the clouds. They are only there in the evening. */
  setFlash(color: readonly number[]): void { this.evening.setFlash(color); }
  /** `morning` goes from 0 in the evening to 1. The blue sky is only painted once she has slept. */
  around(eye: Vec3, morning: number): void {
    const { light, day } = CONFIG;
    if (morning && !this.morning) { this.morning = new Sky(this.renderer.texture(daySky(!LOOK.rich), true), day.sky, 88); this.morning.setFlash([0, 0, 0]); this.scene.add(this.morning); }
    this.morning?.veil(morning);
    for (const s of [this.evening, this.morning, this.clouds]) s?.position.set(...eye);
    this.clouds?.material.color.set(CONFIG.rich.clouds.evening).lerp(new Color(CONFIG.rich.clouds.day), morning);
    (this.scene.fog as Fog).color.set(light.haze.color).lerp(new Color(day.haze), morning);
  }
}
