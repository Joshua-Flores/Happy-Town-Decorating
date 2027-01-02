import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, type Texture } from 'three';
import { CONFIG } from '../config';
import { NO_AO_LAYER } from './toon';

const step = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface SkyLook { brightness: number; zenith: string; horizon: string; zenithFrom: number; zenithTo: number; zenithMix: number; horizonTo: number; horizonMix: number }

/** The painted sky, wrapped twice around, with sunset color laid over it. It follows the camera. `far` has to be further away than anything else you can see. */
export class Sky extends Group {
  private readonly paint: MeshBasicMaterial;
  private readonly wash: MeshBasicMaterial;

  constructor(texture: Texture, private readonly look: SkyLook = CONFIG.sky, far = 90) {
    super();
    const sky = look, zenith = new Color(sky.zenith), horizon = new Color(sky.horizon);
    this.paint = new MeshBasicMaterial({ map: texture, fog: false, depthWrite: false });
    const paint = dome(far, 0, (turn, up) => ({ uv: [turn * 2, 1 - Math.min(0.995, up / 0.95)], rgba: [1, 1, 1, 1] }));
    const wash = dome(far - 2, -0.5, (_turn, up) => {
      const low = up <= 0 ? 1 : (1 - step(0, sky.horizonTo, up)) * sky.horizonMix, high = step(sky.zenithFrom, sky.zenithTo, up) * sky.zenithMix;
      const c = low > high ? horizon : zenith;
      return { uv: [0, 0], rgba: [c.r, c.g, c.b, Math.max(low, high)] };
    });
    this.wash = new MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false, depthWrite: false });
    const back = new Mesh(paint, this.paint), front = new Mesh(wash, this.wash);
    back.renderOrder = -2; front.renderOrder = -1;
    for (const m of [back, front]) { m.layers.set(NO_AO_LAYER); m.frustumCulled = false; this.add(m); }
  }

  /** Lets it fade in over another sky. */
  veil(much: number): void { this.visible = much > 0; this.children[0].renderOrder = -0.6; this.children[1].renderOrder = -0.5; this.paint.transparent = true; this.paint.opacity = this.wash.opacity = much; }

  /** Fireworks light up the clouds a little. */
  setFlash(color: readonly number[]): void {
    const b = this.look.brightness;
    this.paint.color.setRGB(b + color[0] * 0.5, b + color[1] * 0.5, b + color[2] * 0.5);
  }
}

/** Soft clouds low in the sky, in front of everything else in it. `picture` goes around once. */
export class Clouds extends Mesh<BufferGeometry, MeshBasicMaterial> {
  /** How high the picture reaches, in radians. */
  static readonly HIGH = 0.9;
  constructor(picture: Texture, far = 85) {
    super(dome(far, 0, (turn, up) => ({ uv: [turn + 0.5, 1 - Math.min(0.995, up / Clouds.HIGH)], rgba: [1, 1, 1, up < Clouds.HIGH ? 1 : 0] })), new MeshBasicMaterial({ map: picture, vertexColors: true, transparent: true, fog: false, depthWrite: false }));
    this.renderOrder = -0.4; this.layers.set(NO_AO_LAYER); this.frustumCulled = false;
  }
}

function dome(radius: number, lowest: number, at: (turn: number, up: number) => { uv: number[]; rgba: number[] }): BufferGeometry {
  const around = 64, rows = 48, position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= around; i++) {
    const turn = i / around - 0.5, up = lowest + (j / rows) * (Math.PI / 2 - lowest), a = turn * Math.PI * 2, v = at(turn, up);
    position.push(Math.sin(a) * Math.cos(up) * radius, Math.sin(up) * radius, Math.cos(a) * Math.cos(up) * radius);
    uv.push(...v.uv); color.push(...v.rgba);
    if (i < around && j < rows) { const p = j * (around + 1) + i, q = p + around + 1; index.push(p, p + 1, q + 1, p, q + 1, q, p, q + 1, p + 1, p, q, q + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new Float32BufferAttribute(color, 4));
  g.setIndex(index);
  return g;
}
