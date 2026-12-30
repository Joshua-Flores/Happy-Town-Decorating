import { CONFIG } from '../config';

/** Watches how quickly frames come. When they are slow for a while, it asks for the next way to make drawing easier. */
export class Pace {
  private last = 0;
  private sum = 0;
  private count = 0;
  private slow = 0;

  /** `easier` holds what to give up, from what you miss least to what you miss most. */
  constructor(private readonly easier: (() => void)[]) {}

  frame(now: number): void {
    const { slowest, frames, times, pause } = CONFIG.touch.pace, took = now - this.last;
    this.last = now;
    if (!this.easier.length) return;
    if (took > pause) { this.sum = this.count = this.slow = 0; return; } // the game was in the background, or something was loading
    this.sum += took;
    if (++this.count < frames) return;
    this.slow = this.sum / this.count > slowest ? this.slow + 1 : 0;
    this.sum = this.count = 0;
    if (this.slow >= times) { this.easier.shift()!(); this.slow = 0; }
  }
}
