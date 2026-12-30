import { CONFIG } from '../config';

/** Says when it is time to do something again, a number of times each second at most. Times are in milliseconds. */
export class Beat {
  private due = 0;
  /** Asked this much early still counts as on time, because screens are never exactly on time. */
  constructor(private readonly early: number) {}

  /** `now` skips the wait. */
  ready(time: number, perSecond: number, now = false): boolean {
    const every = 1000 / perSecond, late = time - this.due;
    if (late < -this.early && late > -every * 2 && !now) return false;
    // On time: count from here. A little late: keep the rhythm, so it still comes to `perSecond` on a screen whose own speed doesn't divide evenly.
    this.due = late > this.early && late < every && !now ? this.due + every : time + every;
    return true;
  }
}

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
