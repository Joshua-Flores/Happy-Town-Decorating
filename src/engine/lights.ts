import { Color, DirectionalLight, HemisphereLight, PointLight, Scene, type Vector3 } from 'three';
import { CONFIG } from '../config';
import { V, type Vec3 } from './math';
import { srgb } from './toon';

/** A light something in the level gives off. `reach` is in meters. */
export interface Lamp { id: string; at: Vec3; reach: number; color: Vec3 }

/** The sun, the purple fill, the fireworks flash, and a fixed pool of lights for lanterns. */
export class Lights {
  private readonly pool: PointLight[];
  private readonly held: (string | null)[];
  private readonly flash = new HemisphereLight(0xffffff, 0x555555, 0);

  constructor(scene: Scene, area: { x: number; z: number; height: number }) {
    const { sun, fill, pool } = CONFIG.light, from = V.norm(sun.from);
    const light = new DirectionalLight(sun.color, sun.strength);
    light.position.set(from[0] * 40, from[1] * 40, from[2] * 40);
    light.castShadow = true;
    // Fit the shadow camera around the whole street, so shadows never shift as you walk.
    const cam = light.shadow.camera, half = Math.hypot(area.x, area.z);
    cam.left = -half; cam.right = half; cam.top = Math.min(half, area.height + area.z + 4); cam.bottom = -cam.top;
    cam.near = 1; cam.far = 80;
    light.shadow.mapSize.set(sun.mapSize, sun.mapSize);
    light.shadow.radius = sun.softness;
    // Awnings are single sheets whose normals may point either way, so only the plain bias is safe.
    light.shadow.normalBias = 0;
    light.shadow.bias = -0.0009;
    scene.add(light, light.target, new HemisphereLight(fill.sky, fill.ground, fill.strength), this.flash);
    this.pool = Array.from({ length: pool.size }, () => new PointLight(0xffffff, 0, 1, pool.falloff));
    this.held = this.pool.map(() => null);
    scene.add(...this.pool);
  }

  /** Hands the pool to the nearest lamps. Lights fade as they change hands, so they don't pop while you walk. */
  update(lamps: Lamp[], eye: Vector3, dt: number, instant = false): void {
    const { strength, fade } = CONFIG.light.pool, ease = instant ? 1 : 1 - Math.exp(-dt * fade);
    const near = new Map(lamps.map((l) => ({ l, d: Math.hypot(l.at[0] - eye.x, l.at[1] - eye.y, l.at[2] - eye.z) }))
      .sort((a, b) => a.d - b.d).slice(0, this.pool.length).map(({ l }) => [l.id, l]));
    const waiting = [...near.values()].filter((l) => !this.held.includes(l.id));
    this.pool.forEach((light, i) => {
      let lamp = this.held[i] === null ? undefined : near.get(this.held[i]!);
      if (!lamp && (instant || light.intensity < 0.05) && waiting.length) { lamp = waiting.shift()!; this.held[i] = lamp.id; light.intensity = 0; }
      if (lamp) { light.position.set(...lamp.at); light.distance = lamp.reach; light.color.copy(srgb(lamp.color)); }
      light.intensity += ((lamp ? strength : 0) - light.intensity) * ease;
      if (!lamp && light.intensity < 0.05) { light.intensity = 0; this.held[i] = null; }
    });
  }

  setFlash(color: Vec3): void {
    const peak = Math.max(...color);
    this.flash.intensity = peak * CONFIG.light.flash;
    if (peak > 0) this.flash.color.copy(new Color().setRGB(color[0] / peak, color[1] / peak, color[2] / peak));
  }
}
