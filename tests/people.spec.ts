import { expect, test } from '@playwright/test';
import { CONFIG } from '../src/config';
import { lanternStreet } from '../src/data/levels/lantern-street';
import { town } from '../src/data/town';
import { Crowd, type Passerby } from '../src/game/crowd';
import type { HudState } from '../src/game/api';
import { pathsOf, type Spot } from '../src/game/paths';
import { solidsOf } from '../src/game/solids';
import { Stroll } from '../src/game/stroll';
import type { TownScene } from '../src/game/townScene';
import { heightAt, Walker } from '../src/game/walker';

const DT = 1 / 60, still = { forward: 0, side: 0, turn: 0, run: false, edge: 0 }, solids = solidsOf(town, lanternStreet);
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const deep = ([x, z]: Spot) => Math.max(...solids.map((s) => { const dx = x - s.at[0], dz = z - s.at[1], t = s.turn ?? 0, a = Math.cos(t) * dx - Math.sin(t) * dz, b = Math.sin(t) * dx + Math.cos(t) * dz; return 'half' in s ? Math.min(s.half[0] - Math.abs(a), s.half[1] - Math.abs(b)) : s.r - Math.hypot(a, b); }));
const wet = (p: Spot) => Math.hypot((p[0] - town.pond.at[0]) / town.pond.half[0], (p[1] - town.pond.at[1]) / town.pond.half[1]) < 0.98 && heightAt(town, p) === 0;

test('everyone has their own name and something to say', () => {
  const { people } = town;
  expect(people.length).toBe(20);
  for (const key of ['id', 'name'] as const) expect(new Set(people.map((p) => p[key])).size).toBe(people.length);
  expect(new Set(people.flatMap((p) => p.says)).size).toBe(people.flatMap((p) => p.says).length);
  expect(people.some((p) => p.grown) && people.some((p) => !p.grown)).toBe(true);
});

test('all the roads are connected, and none of them lead up to a door', () => {
  const { at, next } = pathsOf(town), seen = new Set([0]), todo = [0];
  while (todo.length) for (const n of next[todo.pop()!]) if (!seen.has(n)) { seen.add(n); todo.push(n); }
  expect(seen.size).toBe(at.length);
  for (const p of town.places) expect(Math.min(...at.map((a) => far(a, p.at))), p.id).toBeGreaterThanOrEqual(CONFIG.town.people.keepOff);
  for (const [x, z] of [[-94, 0], [-50, 30], [-50, 43], [-65, 14], [-77.5, 28], [-19, 0]]) expect(Math.min(...at.map((a) => far(a, [x, z]))), `${x}, ${z}`).toBeLessThan(2.5);
});

test('for ten minutes, everyone keeps walking and nobody walks through anything', () => {
  const w = new Walker(town, solids), crowd = new Crowd(town, (to, from) => w.bump(to, from), seeded(5)), bad: string[] = [], seen = new Map<Passerby, Set<string>>(crowd.people.map((p) => [p, new Set()]));
  const began = crowd.people.map((p) => p.walked);
  let close = 0;
  for (let i = 0; i < 60 * 600; i++) {
    crowd.step(DT, [0, 0], [], null);
    if (i % 6) continue;
    crowd.people.forEach((p, n) => {
      if (deep(p.at) > 0.02) bad.push(`${p.who.name} is inside something at ${p.at.map(Math.round)}`);
      if (wet(p.at)) bad.push(`${p.who.name} is in the pond at ${p.at.map(Math.round)}`);
      for (const o of crowd.people.slice(n + 1)) if (far(p.at, o.at) < 0.4) close++;
      seen.get(p)!.add(p.at.map((v) => Math.round(v / 12)).join());
    });
  }
  expect([...new Set(bad)].slice(0, 8)).toEqual([]);
  expect(close).toBe(0);
  crowd.people.forEach((p, n) => {
    expect(p.walked - began[n], `${p.who.name} walked`).toBeGreaterThan(p.speed * 600 * 0.85);
    expect(seen.get(p)!.size, `${p.who.name} got around`).toBeGreaterThan(8);
  });
});

test('nobody can block her, also when she runs, and they walk around her when she stands still', () => {
  const w = new Walker(town, solids), alone = new Walker(town, solids), crowd = new Crowd(town, (to, from) => w.bump(to, from), seeded(8)), route = town.roads[0].through.slice(1);
  let through = 0, frames = 0;
  for (let lap = 0; lap < 6; lap++) for (const to of lap % 2 ? [...route].reverse() : route) {
    w.walkTo(to); alone.walkTo(to);
    for (let t = 0; w.goTo && t < 40; t += DT) { w.step(DT, { ...still, run: true }); alone.step(DT, { ...still, run: true }); crowd.step(DT, w.at, [], null); frames++; if (crowd.people.some((p) => far(p.at, w.at) < 0.25)) through++; }
    expect(far(w.at, alone.at)).toBeLessThan(0.01);
  }
  expect(through / frames).toBeLessThan(0.005);
  // Standing in the middle of the main road.
  w.place([-62, -3], 0);
  const passed = new Set<Passerby>(), side = new Map(crowd.people.map((p) => [p, Math.sign(p.at[0] + 62)]));
  let closest = Infinity;
  for (let i = 0; i < 60 * 300; i++) {
    crowd.step(DT, w.at, [], null);
    for (const p of crowd.people) { const d = far(p.at, w.at), s = Math.sign(p.at[0] + 62); if (i > 120) closest = Math.min(closest, d); if (d < 5 && s !== side.get(p)) passed.add(p); side.set(p, s); }
  }
  expect(passed.size).toBeGreaterThan(3);
  expect(closest).toBeGreaterThan(0.45);
});

test('she clicks someone, they wait for her, and they talk', () => {
  let hud: Partial<HudState> = {};
  const scene = { moveGate() {}, setGate() {} } as unknown as TownScene;
  const stroll = new Stroll(town, lanternStreet, scene, { tell: (c) => { hud = { ...hud, ...c }; }, progress: () => ({ visited: false, done: false, paid: false }), enter() {}, goHome() {}, goShopping() {}, money: () => 0, goToOffice() {}, goToZoo() {}, startOver() {}, chime() {} }, seeded(3));
  const run = (seconds: number) => { for (let t = 0; t < seconds; t += DT) { stroll.step(DT, still, false); stroll.stepCrowd(DT, []); } };
  const someone = stroll.crowd.people.find((p) => Math.abs(p.at[0] + 65) < 8 && Math.abs(p.at[1] + 2) < 4)!, { says, name } = someone.who;
  stroll.walker.place([someone.at[0] + 6, -2.4], 0);
  const click = () => { const eye = [stroll.walker.at[0], 1.6, stroll.walker.at[1]] as [number, number, number], to = [someone.at[0], 0.9, someone.at[1]], d = to.map((v, i) => v - eye[i]), l = Math.hypot(...d); stroll.click(eye, d.map((v) => v / l) as [number, number, number]); };

  click();
  run(4);
  const at = [...someone.at] as Spot;
  expect(hud.talk).toMatchObject({ title: name, choices: ['Tell me more', 'Bye!'] });
  expect(stroll.speaker).toBe(someone);
  expect(far(someone.at, stroll.walker.at)).toBeLessThan(2.2);
  const heard = [stroll.line];
  while (hud.talk!.choices.length > 1) { stroll.answer(0); heard.push(stroll.line); }
  expect(heard).toEqual(says);
  run(3);
  expect(far(someone.at, at)).toBeLessThan(0.05);
  stroll.answer(0);
  expect(hud.talk).toBeNull();
  run(5);
  expect(far(someone.at, at)).toBeGreaterThan(3);

  // Changing her mind on the way lets them walk on.
  stroll.walker.place([someone.at[0] + 6, someone.at[1]], 0);
  click();
  stroll.walker.stop();
  const then = [...someone.at] as Spot;
  run(4);
  expect(hud.talk).toBeNull();
  expect(far(someone.at, then)).toBeGreaterThan(2);
});
