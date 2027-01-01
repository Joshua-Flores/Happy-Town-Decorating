import { CONFIG } from '../config';
import type { Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';

/** She lies down, her eyes close, it is night, her eyes open again, and she gets up. */
export type SleepStep = keyof typeof CONFIG.sleep.steps;
export const SLEEP_STEPS = Object.keys(CONFIG.sleep.steps) as SleepStep[];
const ease = (t: number) => t * t * (3 - 2 * t);

/** Her sleeping in a bed, seen through her own eyes. `from` is where she stood, and `pillow` where her eyes are when she lies down. */
export class Sleep {
  private n = 0;
  private t = 0;
  constructor(readonly from: Readonly<View>, private readonly pillow: Pick<View, 'pos' | 'yaw' | 'pitch'>) {}

  /** Null once she is standing again. */
  get step(): SleepStep | null { return SLEEP_STEPS[this.n] ?? null; }
  /** Her eyes have been closed all night. */
  get isMorning(): boolean { return this.n > SLEEP_STEPS.indexOf('night'); }
  /** How dark it is around her. */
  get dark(): number { return this.step === 'close' ? ease(this.part) : this.step === 'night' ? 1 : 0; }
  private get part(): number { return this.step ? Math.min(1, this.t / CONFIG.sleep.steps[this.step]) : 1; }

  /** Returns whether the next step has begun. */
  pass(dt: number): boolean {
    if (!this.step) return false;
    this.t += dt;
    if (this.t < CONFIG.sleep.steps[this.step]) return false;
    this.t -= CONFIG.sleep.steps[this.step];
    this.n++;
    return true;
  }
  /** Skips the rest of the night. */
  wake(): boolean { if (this.isMorning) return false; this.n = SLEEP_STEPS.indexOf('open'); this.t = 0; return true; }

  /** With `calm` the camera doesn't glide. She lies there while her eyes are closed, and stands again when she gets up. */
  view(calm: boolean): View {
    const { from, pillow, step, part } = this, moved = step === 'down' ? (calm ? 0 : ease(part)) : step === 'up' ? (calm ? 0 : 1 - ease(part)) : step ? 1 : 0;
    const between = (a: number, b: number) => a + (b - a) * moved, turn = pillow.yaw - from.yaw;
    return { ...from, pos: from.pos.map((v, i) => between(v, pillow.pos[i])) as Vec3, yaw: from.yaw + (turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2))) * moved, pitch: between(from.pitch, pillow.pitch) };
  }
}
