import { CONFIG } from '../config';
import type { Client, DecorationId } from '../data/types';

/** One line on the client's list. */
export interface Task { text: string; have: number; need: number; done: boolean }
export interface Score { tasks: Task[]; granted: number; happy: number }

/** Points for each wish granted, some for a wish that is part way there, and some for every extra decoration. */
export function score(client: Client, placed: DecorationId[]): Score {
  const { perWish, perExtra, extraMax, perPartial, partialMax, done: full } = CONFIG.happiness;
  const count = (kind: DecorationId) => placed.filter((k) => k === kind).length;
  const task = (text: string, have: number, need: number): Task => ({ text, have: Math.min(have, need), need, done: have >= need });
  const wishes = client.wishes.map((w) => task(w.text, count(w.kind), w.count)), granted = wishes.filter((w) => w.done).length;
  const partial = client.wishes.reduce((sum, w, i) => sum + (wishes[i].done ? 0 : Math.min(partialMax, count(w.kind)) * perPartial), 0);
  const extra = placed.length - client.wishes.reduce((sum, w) => sum + Math.min(w.count, count(w.kind)), 0);
  // However many extras it takes to be fully happy once every wish is granted, so the list always tells the whole story.
  const extrasNeeded = Math.ceil((full - client.wishes.length * perWish) / perExtra);
  return { tasks: [...wishes, task(client.extras, extra, extrasNeeded)], granted, happy: Math.min(full, granted * perWish + partial + Math.min(extraMax, extra * perExtra)) };
}
