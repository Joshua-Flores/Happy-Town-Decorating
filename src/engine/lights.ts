import { Color, DirectionalLight, HemisphereLight, PointLight, Scene } from 'three';
import { CONFIG } from '../config';
import { touch } from '../device';
import { V, type Vec3 } from './math';
import { LOOK } from './surfaces';
import { srgb } from './toon';

/** A light something in the level gives off. `reach` is in meters. */
export interface Lamp { id: string; at: Vec3; reach: number; color: Vec3 }

/** `away` is how far off the sun stands, which has to be further than the tallest thing is high. `around` is how far shadows reach when they follow someone. Both are in meters. */
export interface Daylight { sun: { from: Vec3; color: string; strength: number; softness: number; mapSize: number; away?: number; around?: number; /** How far shadows stay clear of what throws them, in meters. A sun further away needs more. */ lift?: number }; fill: { sky: string; ground: string; strength: number } }

/** The colors and the strength of the light. The sun stays where it is, so shadows don't jump when day turns to night. */
export type Glow = { sun: Pick<Daylight['sun'], 'color' | 'strength'>; fill: Daylight['fill'] };

/** How much stronger or weaker light is in the richer look. */
const times = LOOK.rich ? CONFIG.rich.light : { sun: 1, fill: 1, softness: 1, pale: 0 }, WHITE = new Color('#FFFFFF');
/** The color a light really gets. */
const paler = (c: Color): Color => c.lerp(WHITE, times.pale);
const between = (a: string, b: string, t: number) => `#${new Color(a).lerp(new Color(b), t).getHexString()}`;
/** A light somewhere between two others. */
export const mixGlow = (a: Glow, b: Glow, t: number): Glow => ({
  sun: { color: between(a.sun.color, b.sun.color, t), strength: a.sun.strength + (b.sun.strength - a.sun.strength) * t },
  fill: { sky: between(a.fill.sky, b.fill.sky, t), ground: between(a.fill.ground, b.fill.ground, t), strength: a.fill.strength + (b.fill.strength - a.fill.strength) * t },
});

/** The sun, the purple fill, the fireworks flash, and a fixed pool of lights for lanterns. */
export class Lights {
  private readonly pool: PointLight[];
  private readonly held: (string | null)[];
  private readonly sun: DirectionalLight;
  private readonly area: { at: Vec3; half: number; tall: number };
  private readonly from: Vec3;
  private readonly away: number;
  private readonly around: number;
  private readonly fill: HemisphereLight;
  private readonly flash = new HemisphereLight(0xffffff, 0x555555, 0);

  /** `area` is what the shadows have to cover. Every light in the pool costs time, lit or not, so a place without lamps has a `pool` of 0. */
  constructor(scene: Scene, area: { at: Vec3; half: number; tall: number }, { sun, fill }: Daylight = CONFIG.light, pool = CONFIG.light.pool.size) {
    const light = new DirectionalLight(sun.color, sun.strength * times.sun);
    light.castShadow = true;
    paler(light.color);
    this.sun = light;
    this.area = area;
    this.from = V.norm(sun.from);
    this.away = sun.away ?? 40;
    this.around = sun.around ?? CONFIG.town.shadow.half;
    const mapSize = touch ? Math.min(sun.mapSize, CONFIG.touch.shadowMap) : sun.mapSize;
    light.shadow.mapSize.set(mapSize, mapSize);
    this.shadowsAround(null);
    light.shadow.radius = (sun.softness * times.softness * mapSize) / sun.mapSize; // this is in shadow pixels, so edges are equally soft on a smaller one
    // Awnings are single sheets whose normals may point either way, so only the plain bias is safe.
    light.shadow.normalBias = 0;
    light.shadow.bias = -(sun.lift ?? 0.036) / this.away; // the same distance, however far away the sun is
    this.fill = new HemisphereLight(fill.sky, fill.ground, fill.strength * times.fill);
    paler(this.fill.color); paler(this.fill.groundColor);
    scene.add(light, light.target, this.fill, this.flash);
    this.pool = Array.from({ length: pool }, () => new PointLight(0xffffff, 0, 1, CONFIG.light.pool.falloff));
    this.held = this.pool.map(() => null);
    for (const lamp of this.pool) scene.add(lamp);
  }

  /** Where shadows are worked out: around a spot in town, or over the whole area when there is none. */
  shadowsAround(spot: readonly [number, number] | null): void {
    const { sun, area, from: dir, away, around } = this, cam = sun.shadow.camera, mapSize = sun.shadow.mapSize.x;
    const half = spot ? around : area.half, tall = spot ? around * 0.72 : area.tall;
    let at: Vec3 = spot ? [spot[0], 0, spot[1]] : area.at;
    if (spot) {
      // Move in whole shadow pixels, so edges don't shimmer while you walk.
      const right = V.norm(V.cross([0, 1, 0], dir)), up = V.cross(dir, right), snap = (v: number, size: number) => Math.round(v / size) * size;
      const a = snap(V.dot(at, right), (half * 2) / mapSize), b = snap(V.dot(at, up), (tall * 2) / mapSize);
      at = V.add(V.add(V.mul(right, a), V.mul(up, b)), V.mul(dir, V.dot(at, dir)));
    }
    sun.target.position.set(...at);
    sun.position.set(at[0] + dir[0] * away, at[1] + dir[1] * away, at[2] + dir[2] * away);
    if (cam.right === half && cam.top === tall) return;
    cam.left = -half; cam.right = half; cam.top = tall; cam.bottom = -tall; cam.near = 1; cam.far = away * 2;
    cam.updateProjectionMatrix();
  }

  /** Somewhere between two kinds of light: 0 is the first one, and 1 the second. */
  blend(a: Glow, b: Glow, t: number): void {
    const { sun, fill } = this, mix = (c: Color, from: string, to: string) => paler(c.set(from).lerp(new Color(to), t)), much = (from: number, to: number) => from + (to - from) * t;
    mix(sun.color, a.sun.color, b.sun.color); sun.intensity = much(a.sun.strength, b.sun.strength) * times.sun;
    mix(fill.color, a.fill.sky, b.fill.sky); mix(fill.groundColor, a.fill.ground, b.fill.ground); fill.intensity = much(a.fill.strength, b.fill.strength) * times.fill;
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
