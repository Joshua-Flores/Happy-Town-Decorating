import { CONFIG } from '../config';
import type { Client, DecorationId } from '../data/types';

export interface Score { done: boolean[]; granted: number; happy: number }

/** Points for each wish granted, some for a wish that is part way there, and some for every extra decoration. */
export function score(client: Client, placed: DecorationId[]): Score {
  const { perWish, perExtra, extraMax, perPartial, partialMax, done: full } = CONFIG.happiness;
  const count = (kind: DecorationId) => placed.filter((k) => k === kind).length;
  const done = client.wishes.map((w) => count(w.kind) >= w.count), granted = done.filter(Boolean).length;
  const partial = client.wishes.reduce((sum, w, i) => sum + (done[i] ? 0 : Math.min(partialMax, count(w.kind)) * perPartial), 0);
  const extra = placed.length - client.wishes.reduce((sum, w) => sum + Math.min(w.count, count(w.kind)), 0);
  return { done, granted, happy: Math.min(full, granted * perWish + partial + Math.min(extraMax, extra * perExtra)) };
}
