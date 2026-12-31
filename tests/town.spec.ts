import { expect, test } from '@playwright/test';
import { lanternStreet } from '../src/data/levels/lantern-street';
import { town } from '../src/data/town';
import type { Solid } from '../src/data/types';
import { CONFIG } from '../src/config';
import { perches } from '../src/game/perches';
import { solidsOf } from '../src/game/solids';
import { heightAt, Walker } from '../src/game/walker';
import { visitGate } from './visit';

// ---------- the map, without a browser ----------
const solids = solidsOf(town, lanternStreet), DT = 1 / 60, still = { forward: 0, side: 0, turn: 0, run: false, edge: 0 };
/** How far a spot is inside something solid. */
const inside = (s: Solid, [x, z]: number[]) => {
  const dx = x - s.at[0], dz = z - s.at[1], t = s.turn ?? 0, a = Math.cos(t) * dx - Math.sin(t) * dz, b = Math.sin(t) * dx + Math.cos(t) * dz;
  return 'half' in s ? Math.min(s.half[0] - Math.abs(a), s.half[1] - Math.abs(b)) : s.r - Math.hypot(a, b);
};
const blocked = (p: number[]) => solids.some((s) => inside(s, p) > -0.3);
/** Walks to a spot and says how long it took, or Infinity if she got stuck. */
function walk(w: Walker, to: [number, number]): number {
  w.walkTo(to);
  let t = 0;
  while (w.goTo && t < 90) { w.step(DT, still); t += DT; }
  return Math.hypot(w.at[0] - to[0], w.at[1] - to[1]) < 0.5 ? t : Infinity;
}

test('you can walk every road, and nothing stands in front of a door', () => {
  for (const road of town.roads) {
    if (road.parking) continue; // the bus is there
    const w = new Walker(town, solids), points = road.through.filter((p) => !blocked(p) && p[0] !== town.fountain[0]);
    if (points.length < 2) continue;
    w.place(points[0], 0);
    for (const p of points) expect(walk(w, p), `walking to ${p}`).toBeLessThan(60);
  }
  for (const p of town.places) expect(blocked(p.at), p.id).toBe(false);
});

test('home to Lantern Street takes less than a minute', () => {
  const w = new Walker(town, solids), road = town.roads[0].through.slice(1), t = road.reduce((sum, p) => sum + walk(w, p), 0);
  expect(t).toBeGreaterThan(15);
  expect(t).toBeLessThan(60);
});

test('over the bridge, never through the pond', () => {
  const w = new Walker(town, solids), [x, z] = town.bridge.at;
  w.place([x, z - 9], 0);
  let top = 0;
  w.walkTo([x, z + 9]);
  while (w.goTo) { w.step(DT, still); top = Math.max(top, w.feet[1]); }
  expect(w.at[1]).toBeGreaterThan(z + 8.5);
  expect(top).toBeGreaterThan(town.bridge.rise * 0.9);
});

test('wandering anywhere, you never end up inside something or outside the hedge', () => {
  // Every step is checked, and the bad ones are collected, because asking the test runner each time is slow.
  const bad: string[] = [];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const start of [town.start.at, [-50, 21], [-17, 0], [-60, 48], [-34, -3]] as [number, number][]) {
    const w = new Walker(town, solids);
    w.place(start, random() * 6);
    for (let i = 0; i < 40; i++) {
      const steps = { ...still, forward: random() < 0.85 ? 1 : -1, side: Math.floor(random() * 3) - 1, run: random() < 0.6 };
      w.lookBy((random() - 0.5) * 700, 0);
      for (let k = 0; k < 70; k++) {
        w.step(DT, steps);
        const deep = Math.max(...solids.map((s) => inside(s, w.at)));
        if (deep >= 0.02) bad.push(`inside something at ${w.at}`);
        const wet = Math.hypot((w.at[0] - town.pond.at[0]) / town.pond.half[0], (w.at[1] - town.pond.at[1]) / town.pond.half[1]) < 0.98;
        if (wet && heightAt(town, w.at) === 0) bad.push(`in the pond at ${w.at}`);
        if (!(w.at[0] > town.edge.x[0] && w.at[0] < town.edge.x[1] && w.at[1] > town.edge.z[0] && w.at[1] < town.edge.z[1])) bad.push(`outside the hedge at ${w.at}`);
      }
    }
  }
  expect(bad).toEqual([]);
});

test('every tree you hear birds in has birds you can see, on all sides', () => {
  const trees = town.things.filter((t) => t.birds);
  expect(trees.length).toBeGreaterThan(0);
  for (const t of trees) {
    const all = perches(t), high = CONFIG.town.birds.hop.high;
    expect(all.length, t.build).toBe(CONFIG.town.birds.inTree);
    for (const { seat: [x, y, z], at, way } of all) {
      expect(y).toBeGreaterThan(2); // out of reach
      expect(y).toBeLessThan(5 + high);
      expect(Math.hypot(x - t.at[0], z - t.at[1])).toBeGreaterThan(Math.hypot(at[0] - t.at[0], at[2] - t.at[1])); // outside the leaves
      expect(Math.cos(way - Math.atan2(x - t.at[0], z - t.at[1]))).toBeGreaterThan(0.99); // and looking out of the tree
    }
    const ways = all.map((p) => ((p.way % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)).sort((a, b) => a - b);
    ways.forEach((w, i) => expect((ways[(i + 1) % ways.length] - w + Math.PI * 2) % (Math.PI * 2)).toBeLessThan(Math.PI * 0.8));
  }
});

// ---------- in the game ----------
test('the first visit starts outside her house, and she can walk in', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.goto('/');
  await page.getByRole('button', { name: "That's me!" }).click();
  await page.getByRole('button', { name: 'Start exploring' }).click();
  await expect(page.getByRole('button', { name: "Aunt Mei's list" })).toBeHidden();
  // Look towards the house by dragging, then walk up to the front door.
  await page.mouse.move(800, 300); await page.mouse.down(); await page.mouse.move(415, 300, { steps: 12 }); await page.mouse.up();
  await page.keyboard.down('w');
  await page.getByRole('button', { name: 'Go in' }).waitFor({ timeout: 8000 });
  await page.keyboard.up('w');
  await page.keyboard.press('e');
  await expect(page.getByRole('heading', { name: 'How to decorate' })).toBeVisible();
  await page.getByRole('button', { name: 'Start decorating' }).click();
  await expect(page.locator('#housetray')).toBeVisible();
  expect(problems).toEqual([]);
});

test('Aunt Mei takes no for an answer', async ({ page }) => {
  await visitGate(page);
  const says = page.getByRole('status'), talk = page.getByRole('button', { name: 'Talk to Aunt Mei' });
  await talk.click();
  await expect(says).toHaveText('Hello, dear! My party is tonight, and the street looks so empty.');
  await page.getByRole('button', { name: 'Bye!' }).click();
  await talk.click();
  await page.getByRole('button', { name: 'Do you want help decorating?' }).click();
  await expect(says).toHaveText('Oh, yes please! Come in, come in!');
  await page.getByRole('button', { name: 'Not yet' }).click();
  await expect(talk).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start decorating' })).toHaveCount(0);
});
