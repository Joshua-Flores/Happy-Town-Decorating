import { CONFIG } from '../config';
import type { Crop, Frame, Look } from '../data/looks';
import type { Town } from '../data/types';
import { clamp, type Vec3 } from '../engine/math';
import type { Renderer, View } from '../engine/renderer';
import { disposeModel } from '../engine/toon';
import { avatarModel } from '../models';

export interface PictureRequest { key: string; look: Look; crop: Crop }

/** The place where you make your character: the camera in front of her, and small pictures of every choice. */
export class Maker {
  frame: Frame = 'head';
  /** How far she has been spun around. */
  spin = 0;
  private framing: { y: number; far: number } | null = null;
  private waiting: PictureRequest[] = [];
  private done: (key: string, src: string) => void = () => {};
  private readonly made = new Map<string, string>();

  constructor(private readonly town: Town) {}

  open(): void { this.spin = 0; this.framing = null; }
  close(): void { this.waiting = []; this.made.clear(); }

  /** Pictures arrive one per frame, so the game never stutters. A new batch replaces whatever is still waiting. */
  pictures(batch: PictureRequest[], done: (key: string, src: string) => void): void { this.waiting = [...batch]; this.done = done; }

  /** Call just before the frame is drawn, because pictures are made on the same canvas. */
  drawPicture(renderer: Renderer): void {
    const { portrait } = CONFIG.maker;
    // Ones made before cost nothing, so hand them all out until there is one to draw.
    for (let next = this.waiting.shift(); next; next = this.waiting.shift()) {
      const key = next.crop + JSON.stringify(next.look), had = this.made.get(key);
      if (had) { this.done(next.key, had); continue; }
      const model = avatarModel(next.look, 'calm'), src = renderer.portrait(model, portrait[next.crop], portrait.size);
      disposeModel(model);
      this.made.set(key, src);
      this.done(next.key, src);
      return;
    }
  }

  /** The camera, with her to the left of the choices. */
  view(dt: number, calm: boolean, aspect: number): View {
    const { fov, frames, ease, across } = CONFIG.maker, { at, from } = this.town.maker, want = frames[this.frame], k = calm ? 1 : 1 - Math.exp(-dt * ease);
    this.framing ??= { ...want };
    this.framing.y += (want.y - this.framing.y) * k;
    this.framing.far += (want.far - this.framing.far) * k;
    // Step back in narrow windows, so she always fits beside the choices.
    const { y } = this.framing, far = this.framing.far * clamp(1.5 / aspect, 1, 1.7);
    const pos: Vec3 = [at[0] + Math.sin(from) * far, at[1] + y + far * CONFIG.maker.above, at[2] + Math.cos(from) * far];
    const aside = Math.atan((1 - across * 2) * Math.tan(fov / 2) * aspect);
    return { pos, yaw: from - aside, pitch: -Math.atan(CONFIG.maker.above), fov };
  }

  /** The way she faces: towards the camera, plus however far she has been spun. */
  get facing(): number { return this.town.maker.from + this.spin; }
}
