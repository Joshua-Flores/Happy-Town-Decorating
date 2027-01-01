import { CONFIG } from '../config';
import type { Food } from '../data/furniture';
import type { View } from '../engine/renderer';

const ease = (t: number) => t * t * (3 - 2 * t), between = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
/** Where everything is at one moment while she eats. All of it goes from 0 to 1. */
export interface EatingPose {
  /** From the table to where she holds it. */
  lifted: number;
  /** From there to her mouth. */
  near: number;
  /** How far her hand is below what she sees. */
  low: number;
  /** How much of this serving is gone. */
  eaten: number;
  /** Whether there is food in her hand, or on her fork. */
  full: boolean;
  /** How much of a noodle is sucked in. */
  slurped: number;
}

/** Her eating one serving, seen through her own eyes: she takes it, brings it to her mouth a few times, and puts down what is left. `from` is how she stood. */
export class Eating {
  private step: 'take' | 'up' | 'chew' | 'put' | null = 'take';
  private t = 0;
  /** How many mouthfuls she has had. */
  had = 0;
  constructor(private readonly from: Readonly<View>, readonly food: Food) {}

  get done(): boolean { return !this.step; }
  private get part(): number { return this.step ? Math.min(1, this.t / CONFIG.eat[this.step]) : 1; }

  /** Returns 'bite' when something has just reached her mouth. */
  pass(dt: number): 'bite' | null {
    if (!this.step) return null;
    this.t += dt;
    if (this.t < CONFIG.eat[this.step]) return null;
    this.t -= CONFIG.eat[this.step];
    if (this.step === 'up') { this.had++; this.step = 'chew'; return 'bite'; }
    this.step = this.step === 'put' ? null : this.step === 'chew' && this.had === this.food.mouthfuls ? 'put' : 'up';
    return null;
  }

  get pose(): EatingPose {
    const { step, part, had, food } = this, glass = food.with === 'glass', hand = food.with === 'hand', tool = !glass && !hand, last = had === food.mouthfuls, chewing = step === 'chew';
    const stays = glass ? CONFIG.eat.gulp : food.slurp ? 0.45 : 0.06, back = ease(between(part, stays, stays + 0.35)), dip = between(part, 0.35, 1);
    return {
      lifted: step === 'take' ? ease(part) : step === 'put' && glass ? 1 - ease(part) : 1,
      near: step === 'up' ? ease(part) : chewing ? 1 - back : 0,
      low: step === 'take' ? 1 - ease(between(part, 0.25, 1)) : step === 'put' ? (glass ? ease(between(part, 0, 0.7)) : 1) : chewing && !glass && last ? ease(between(part, stays + 0.1, 0.8)) : chewing && tool ? Math.sin(dip * Math.PI) ** 2 : 0, // a fork goes down to the plate for more
      eaten: had / food.mouthfuls,
      full: glass || (hand ? !last : step === 'take' || step === 'up' || (chewing && (part < (food.slurp ? stays : 0) || (!last && part > 0.67)))),
      slurped: food.slurp && chewing && part < 0.67 ? between(part, 0, stays) : 0,
    };
  }

  /** She looks straight ahead meanwhile. With `calm` her head doesn't nod. */
  view(calm: boolean): View {
    const { from, step, part } = this, { pitch, nod, chew } = CONFIG.eat, up = step === 'take' ? ease(part) : step === 'put' ? 1 - ease(part) : step ? 1 : 0;
    const nods = calm || step !== 'chew' || this.food.with === 'glass' ? 0 : Math.sin(part * chew * nod.speed) * nod.size * Math.sin(part * Math.PI);
    return { ...from, pitch: from.pitch + (pitch - from.pitch) * up + nods };
  }
}
