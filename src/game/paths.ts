import { CONFIG } from '../config';
import type { Outdoors } from '../data/types';
import { smooth } from '../models/ground';

export type Spot = [number, number];
/** The roads as spots about a meter apart, and which spots you can walk to from each one. */
export interface Paths { at: Spot[]; width: number[]; next: number[][] }

const JOIN = 1.7; // roads that come this close to each other meet, in meters
const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Works out where people can walk from the roads in the town's data, so a new road is used without anything else to fill in. */
export function pathsOf({ roads, places, keepOff = CONFIG.town.people.keepOff }: Pick<Outdoors, 'roads' | 'keepOff'> & { places: Pick<Outdoors['places'][number], 'at' | 'keepOff'>[] }): Paths {
  const { stub } = CONFIG.town.people, at: Spot[] = [], width: number[] = [], links: Set<number>[] = [], lines: number[][] = [];
  const link = (a: number, b: number) => { if (a !== b) { links[a].add(b); links[b].add(a); } };
  for (const road of roads) {
    if (road.parking) continue;
    const line: number[] = [];
    let before: number | null = null;
    for (const p of smooth(road.through)) {
      if (places.some((d) => far(d.at, p) < (d.keepOff ?? keepOff))) { before = null; continue; }
      const n = at.push(p) - 1;
      width.push(road.width); links.push(new Set()); line.push(n);
      if (before !== null) link(before, n);
      before = n;
    }
    lines.push(line);
  }
  // Where two roads meet or cross, step from one to the other at the spot where they are closest.
  lines.forEach((a, i) => lines.slice(i + 1).forEach((b) => {
    if (!b.length) return;
    const near = a.map((n) => { const to = b.reduce((x, y) => (far(at[y], at[n]) < far(at[x], at[n]) ? y : x)); return { n, to, d: far(at[to], at[n]) }; });
    near.forEach(({ n, to, d }, k) => { if (d < JOIN && d <= (near[k - 1]?.d ?? Infinity) && d < (near[k + 1]?.d ?? Infinity)) { link(n, to); } });
  }));
  // Short dead ends, such as a garden path, aren't worth a walk.
  for (let end = 0; end < at.length; end++) {
    if (links[end].size !== 1) continue;
    const way = [end];
    let n = [...links[end]][0];
    while (links[n].size === 2 && way.length <= stub) { const on = [...links[n]].find((m) => m !== way.at(-1))!; way.push(n); n = on; }
    if (way.length > stub || links[n].size < 2) continue;
    for (const w of way) { for (const m of links[w]) links[m].delete(w); links[w].clear(); }
  }
  const kept = at.flatMap((_, n) => (links[n].size ? [n] : [])), now = new Map(kept.map((n, i) => [n, i]));
  return { at: kept.map((n) => at[n]), width: kept.map((n) => width[n]), next: kept.map((n) => [...links[n]].map((m) => now.get(m)!)) };
}
