import { CONFIG } from '../config';

/** One line on the client's list. */
export interface Task { text: string; have: number; need: number; done: boolean }
export interface Score { tasks: Task[]; granted: number; happy: number }
/** What someone would like. Any of `kinds` counts. */
export interface Wanted<K extends string> { text: string; kinds: readonly K[]; count: number }

/** Points for each wish granted, some for a wish that is part way there, and some for every extra decoration. */
export function score<K extends string>({ wishes: wanted, extras }: { wishes: readonly Wanted<K>[]; extras: string }, placed: readonly K[]): Score {
  const { perWish, perExtra, extraMax, perPartial, partialMax, done: full } = CONFIG.happiness;
  const count = (w: Wanted<K>) => placed.filter((k) => w.kinds.includes(k)).length;
  const task = (text: string, have: number, need: number): Task => ({ text, have: Math.min(have, need), need, done: have >= need });
  const wishes = wanted.map((w) => task(w.text, count(w), w.count)), granted = wishes.filter((w) => w.done).length;
  const partial = wanted.reduce((sum, w, i) => sum + (wishes[i].done ? 0 : Math.min(partialMax, count(w)) * perPartial), 0);
  const extra = placed.length - wanted.reduce((sum, w) => sum + Math.min(w.count, count(w)), 0);
  // However many extras it takes to be fully happy once every wish is granted, so the list always tells the whole story.
  const extrasNeeded = Math.ceil((full - wanted.length * perWish) / perExtra);
  return { tasks: [...wishes, task(extras, extra, extrasNeeded)], granted, happy: Math.min(full, granted * perWish + partial + Math.min(extraMax, extra * perExtra)) };
}
