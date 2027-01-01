import { CONFIG } from '../config';

const KEY = 'happy-town.day';

/** Whether it is morning in Happy Town. It is when she has slept, and after that it slowly becomes the golden evening again. It is remembered in the browser. */
export class Day {
  /** Seconds of playing until it is evening. */
  private left = 0;
  private saved = 0;
  /** How dark it gets inside while she falls asleep: 0 is not at all, and 1 is night. */
  dark = 0;

  constructor() {
    try { const left = JSON.parse(localStorage.getItem(KEY) ?? '0') as unknown; if (typeof left === 'number' && left > 0) this.left = Math.min(left, CONFIG.day.lasts); } catch { /* starts in the evening */ }
    this.saved = this.left;
  }
  /** 1 is morning, 0 is evening, and it is in between while the one turns into the other. */
  get morning(): number { const t = Math.min(1, this.left / CONFIG.day.fade); return t * t * (3 - 2 * t); }
  step(dt: number): void {
    if (!this.left) return;
    this.left = Math.max(0, this.left - dt);
    if (!this.left || this.saved - this.left > CONFIG.day.save) this.keep();
  }
  /** A new morning. */
  begin(): void { this.left = CONFIG.day.lasts; this.keep(); }
  private keep(): void { this.saved = this.left; try { localStorage.setItem(KEY, JSON.stringify(Math.round(this.left))); } catch { /* not remembered next time */ } }
}
