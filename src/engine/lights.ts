import { Color, DirectionalLight, HemisphereLight, PointLight, Scene } from 'three';
import { CONFIG } from '../config';
import { touch } from '../device';
import { V, type Vec3 } from './math';
import { srgb } from './toon';

/** A light something in the level gives off. `reach` is in meters. */
export interface Lamp { id: string; at: Vec3; reach: number; color: Vec3 }

/** The sun, the purple fill, the fireworks flash, and a fixed pool of lights for lanterns. */
export class Lights {
  private readonly pool: PointLight[];
  private readonly held: (string | null)[];
  private readonly sun: DirectionalLight;
  private readonly area: { at: Vec3; half: number; tall: number };
  private readonly from: Vec3;
  private readonly flash = new HemisphereLight(0xffffff, 0x555555, 0);

  /** `area` is what the shadows have to cover. Every light in the pool costs time, lit or not, so a place without lamps has a `pool` of 0. */
  constructor(scene: Scene, area: { at: Vec3; half: number; tall: number }, { sun, fill }: { sun: { from: Vec3; color: string; strength: number; softness: number; mapSize: number }; fill: { sky: string; ground: string; strength: number } } = CONFIG.light, pool = CONFIG.light.pool.size) {
    const light = new DirectionalLight(sun.color, sun.strength);
    light.castShadow = true;
    this.sun = light;
    this.area = area;
    this.from = V.norm(sun.from);
    const mapSize = touch ? Math.min(sun.mapSize, CONFIG.touch.shadowMap) : sun.mapSize;
    light.shadow.mapSize.set(mapSize, mapSize);
    this.shadowsAround(null);
    light.shadow.radius = (sun.softness * mapSize) / sun.mapSize; // this is in shadow pixels, so edges are equally soft on a smaller one
    // Awnings are single sheets whose normals may point either way, so only the plain bias is safe.
    light.shadow.normalBias = 0;
    light.shadow.bias = -0.0009;
    scene.add(light, light.target, new HemisphereLight(fill.sky, fill.ground, fill.strength), this.flash);
    this.pool = Array.from({ length: pool }, () => new PointLight(0xffffff, 0, 1, CONFIG.light.pool.falloff));
    this.held = this.pool.map(() => null);
    for (const lamp of this.pool) scene.add(lamp);
  }

  /** Where shadows are worked out: around a spot in town, or over the whole area when there is none. */
  shadowsAround(spot: readonly [number, number] | null): void {
    const { sun, area, from: dir } = this, cam = sun.shadow.camera, mapSize = sun.shadow.mapSize.x;
    const half = spot ? CONFIG.town.shadow.half : area.half, tall = spot ? CONFIG.town.shadow.half * 0.72 : area.tall;
    let at: Vec3 = spot ? [spot[0], 0, spot[1]] : area.at;
    if (spot) {
      // Move in whole shadow pixels, so edges don't shimmer while you walk.
      const right = V.norm(V.cross([0, 1, 0], dir)), up = V.cross(dir, right), snap = (v: number, size: number) => Math.round(v / size) * size;
      const a = snap(V.dot(at, right), (half * 2) / mapSize), b = snap(V.dot(at, up), (tall * 2) / mapSize);
      at = V.add(V.add(V.mul(right, a), V.mul(up, b)), V.mul(dir, V.dot(at, dir)));
    }
    sun.target.position.set(...at);
    sun.position.set(at[0] + dir[0] * 40, at[1] + dir[1] * 40, at[2] + dir[2] * 40);
    if (cam.right === half && cam.top === tall) return;
    cam.left = -half; cam.right = half; cam.top = tall; cam.bottom = -tall; cam.near = 1; cam.far = 80;
    cam.updateProjectionMatrix();
  }

  /** Hands the pool to the nearest lamps. Lights fade as they change hands, so they don't pop while you walk. */
  update(lamps: Lamp[], eye: Vec3, dt: number, instant = false): void {
    const { strength, fade } = CONFIG.light.pool, ease = instant ? 1 : 1 - Math.exp(-dt * fade);
    const near = new Map(lamps.map((l) => ({ l, d: Math.hypot(l.at[0] - eye[0], l.at[1] - eye[1], l.at[2] - eye[2]) }))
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
