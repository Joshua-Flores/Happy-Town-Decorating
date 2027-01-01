import type { Look } from './looks';

/** Whoever works in a shop. */
export interface Shopkeeper {
  name: string;
  look: Look;
  /** 1 is a grown-up. */
  size?: number;
  /** What they have on over their clothes. */
  wears: 'tape' | 'paint' | 'glitz' | 'beads';
  at: [number, number];
  says: {
    /** Over their head when you come in, the first time and later. */
    hello: string;
    again: string;
    /** When you talk to them. */
    ask: string;
    /** When you buy something. They take turns. */
    bought: [string, ...string[]];
  };
}
