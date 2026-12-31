import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { ride } from '../src/data/busRide';
import { city } from '../src/data/city';
import { penthouse } from '../src/data/penthouse';
import { town } from '../src/data/town';
import type { Door, Solid } from '../src/data/types';
import type { HudState } from '../src/game/api';
import { BusRide } from '../src/game/busRide';
import { Crowd } from '../src/game/crowd';
import { pathsOf, type Spot } from '../src/game/paths';
import { Pigeons } from '../src/game/pigeons';
import { solidsOf } from '../src/game/solids';
import { Stroll } from '../src/game/stroll';
import { Traffic, type Car } from '../src/game/traffic';
import { Walker } from '../src/game/walker';
import { CAR } from '../src/models/city';
import { visitGate } from './visit';

// ---------- the map, without a browser ----------
const solids = solidsOf(city, null), DT = 1 / 60, still = { forward: 0, side: 0, turn: 0, run: false, edge: 0 };
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** How far a spot is inside something solid. */
const inside = (s: Solid, [x, z]: number[]) => {
  const dx = x - s.at[0], dz = z - s.at[1], t = s.turn ?? 0, a = Math.cos(t) * dx - Math.sin(t) * dz, b = Math.sin(t) * dx + Math.cos(t) * dz;
  return 'half' in s ? Math.min(s.half[0] - Math.abs(a), s.half[1] - Math.abs(b)) : s.r - Math.hypot(a, b);
};
const deep = (p: number[]) => Math.max(...solids.map((s) => inside(s, p)));
const walker = () => new Walker(city, solids, CONFIG.city.camera);

test('she can walk every street, and nothing stands in front of a door', () => {
  for (const road of city.roads) {
    const w = walker(), points = road.through.filter((p) => deep(p) < -0.3);
    expect(points.length, `${road.through[0]}`).toBe(road.through.length);
    w.place(points[0], 0);
    for (const p of points) { w.walkTo(p); for (let t = 0; w.goTo && t < 60; t += DT) w.step(DT, still); expect(far(w.at, p), `walking to ${p}`).toBeLessThan(0.5); }
  }
  for (const p of city.places) { expect(deep(p.at), p.id).toBeLessThan(-0.3); if ('out' in p.leads) expect(deep(p.leads.out), `out of ${p.id}`).toBeLessThan(-0.3); }
  expect(deep(city.start.at)).toBeLessThan(-0.3);
});

test('wandering anywhere in New York, she never ends up inside something or outside it', () => {
  const bad: string[] = [], random = seeded(7);
  for (const start of [city.start.at, [0, -40], [-31, 14], [34, 30], [0, 60], [-40, 87], [50, -26]] as Spot[]) {
    const w = walker();
    w.place(start, random() * 6);
    for (let i = 0; i < 40; i++) {
      const steps = { ...still, forward: random() < 0.85 ? 1 : -1, side: Math.floor(random() * 3) - 1, run: random() < 0.6 };
      w.lookBy((random() - 0.5) * 700, 0);
      for (let k = 0; k < 70; k++) {
        w.step(DT, steps);
        if (deep(w.at) >= 0.02) bad.push(`inside something at ${w.at.map(Math.round)}`);
        if (!(w.at[0] > city.edge.x[0] && w.at[0] < city.edge.x[1] && w.at[1] > city.edge.z[0] && w.at[1] < city.edge.z[1])) bad.push(`outside at ${w.at.map(Math.round)}`);
      }
    }
  }
  expect([...new Set(bad)]).toEqual([]);
});

test('everyone in New York has their own name and something of their own to say', () => {
  const all = [...city.people, ...town.people];
  for (const key of ['id', 'name'] as const) expect(new Set(all.map((p) => p[key])).size, key).toBe(all.length);
  expect(new Set(all.flatMap((p) => p.says)).size).toBe(all.flatMap((p) => p.says).length);
  const { at, next } = pathsOf(city), seen = new Set([0]), todo = [0];
  while (todo.length) for (const n of next[todo.pop()!]) if (!seen.has(n)) { seen.add(n); todo.push(n); }
  expect(seen.size).toBe(at.length); // every sidewalk leads to every other
});

/** How far a car's sides are from a spot, or 0 if the spot is under it. */
const gapTo = (c: Car, p: Spot) => { const { at, facing } = c.place, dx = p[0] - at[0], dz = p[1] - at[1], a = Math.cos(facing) * dx - Math.sin(facing) * dz, b = Math.sin(facing) * dx + Math.cos(facing) * dz; return Math.hypot(Math.max(0, Math.abs(a) - CAR.wide / 2), Math.max(0, Math.abs(b) - CAR.long / 2)); };

test('for ten minutes, people walk and cars drive, and no car ever touches anybody or another car', () => {
  const w = walker(), crowd = new Crowd(city, (to, from) => w.bump(to, from), seeded(5)), traffic = new Traffic(city), bad: string[] = [], began = crowd.people.map((p) => p.walked), gone = traffic.cars.map(() => 0), waited = traffic.cars.map(() => 0);
  crowd.carAt = (spot) => traffic.at(spot);
  let longest = 0;
  for (let i = 0; i < 60 * 600; i++) {
    crowd.step(DT, [0, 0], [], null);
    const before = traffic.cars.map((c) => c.s);
    traffic.step(DT, crowd.people.map((p) => p.at));
    traffic.cars.forEach((c, n) => { gone[n] += (c.s - before[n] + c.route.long) % c.route.long; waited[n] = c.speed ? 0 : waited[n] + DT; longest = Math.max(longest, waited[n]); });
    if (i % 6) continue;
    for (const p of crowd.people) if (deep(p.at) > 0.02) bad.push(`${p.who.name} is inside something at ${p.at.map(Math.round)}`);
    traffic.cars.forEach((c, n) => {
      for (const p of crowd.people) if (gapTo(c, p.at) < 0.25) bad.push(`a car is at ${p.who.name}, ${p.at.map(Math.round)}`);
      for (const o of traffic.cars.slice(n + 1)) if (far(c.place.at, o.place.at) < CAR.wide + 0.3) bad.push(`two cars at ${c.place.at.map(Math.round)}`);
      if (Math.abs(c.place.at[0]) < 57 && deep(c.place.at) > -0.5) bad.push(`a car is inside something at ${c.place.at.map(Math.round)}`);
    });
  }
  expect([...new Set(bad)].slice(0, 8)).toEqual([]);
  crowd.people.forEach((p, n) => expect(p.walked - began[n], `${p.who.name} walked`).toBeGreaterThan(p.speed * 600 * 0.8));
  gone.forEach((m, n) => expect(m, `car ${n}`).toBeGreaterThan(600 * CONFIG.city.traffic.speed * 0.4));
  expect(longest).toBeLessThan(45);
});

test('cars stop for her wherever she stands, and drive on when she leaves', () => {
  for (const spot of [[-2.2, 5], [2.2, 0], [-30, -24], [30, -28], [20, 28], [-2.2, -20], [-2.6, 27]] as Spot[]) {
    const traffic = new Traffic(city);
    let closest = Infinity, stopped = 0;
    for (let t = 0; t < 90; t += DT) { traffic.step(DT, t < 1 ? [] : [spot]); if (t < 1) { if (traffic.cars.some((c) => gapTo(c, spot) < 8)) t = 0; continue; } closest = Math.min(closest, ...traffic.cars.map((c) => gapTo(c, spot))); stopped = traffic.cars.filter((c) => c.speed === 0).length; }
    expect(closest, `${spot}`).toBeGreaterThan(0.25);
    expect(stopped, `${spot}`).toBeGreaterThan(0);
    const before = traffic.cars.map((c) => c.s);
    for (let t = 0; t < 10; t += DT) traffic.step(DT, []);
    traffic.cars.forEach((c, i) => expect(c.s, `${spot}`).not.toBe(before[i]));
  }
});

test('pigeons fly up when she comes close, and never land inside anything', () => {
  const w = walker(), birds = new Pigeons(city.pigeons, (to, from) => w.bump(to, from), seeded(3)), bad: string[] = [];
  let flights = 0;
  for (let i = 0; i < 60 * 240; i++) {
    const a = i / 240, flock = city.pigeons[i % 14400 < 7200 ? 0 : 1], her: Spot = [flock.at[0] + Math.sin(a) * flock.r, flock.at[1] + Math.cos(a * 1.7) * flock.r];
    birds.step(DT, [her]);
    for (const p of birds.all) {
      if (p.flight) { if (p.flight.t > 0 && p.flight.t < DT) flights++; continue; }
      if (deep(p.at) > 0.02) bad.push(`inside something at ${p.at}`);
      if (far(p.at, p.home.at) > p.home.r + 1.5) bad.push(`far from home at ${p.at}`);
    }
  }
  expect([...new Set(bad)].slice(0, 5)).toEqual([]);
  expect(flights).toBeGreaterThan(20);
});

test('the doorman sells her the penthouse once, for $500, and then lets her up', () => {
  let hud: Partial<HudState> = {}, money = 480, owned: string[] = [];
  const went: Door[] = [], stroll = new Stroll(city, null, { tell: (c) => { hud = { ...hud, ...c }; }, chime() {}, openMap() {}, money: () => money, owns: (id) => owned.includes(id), buy: (id) => { money -= penthouse.price; owned.push(id); }, go: (d) => { went.push(d); } }, seeded(2), CONFIG.city.camera);
  const door = city.places.find((p) => p.id === 'penthouse')!, texts = () => hud.talk!.choices, talk = () => { stroll.step(DT, still, false); stroll.act(); };
  stroll.walker.place(door.at, 0);
  stroll.step(DT, still, false);
  expect(hud.near).toBe('Talk to Otis');
  talk();
  expect(stroll.line).toContain('$20 more');
  expect(texts().length).toBe(1);
  stroll.answer(0);
  money = 520;
  talk();
  expect(owned).toEqual([]);
  expect(texts()[0]).toContain('$500');
  stroll.answer(1); // she wants to think about it
  expect(owned).toEqual([]);
  talk(); stroll.answer(0);
  expect(owned).toEqual(['penthouse']);
  expect(money).toBe(20);
  expect(went).toEqual([]);
  stroll.answer(0);
  expect(went.map((d) => d.to)).toEqual(['penthouse']);
  talk(); stroll.answer(0);
  expect(went.length).toBe(2);
  expect(money).toBe(20);
});

test('the bus starts and stops gently, and its road is clear', () => {
  const bus = new BusRide(ride, null!, null!, { arrive() {} }, null!), { seconds } = bus, long = ride.from - ride.to;
  expect(seconds).toBeGreaterThan(20);
  expect(seconds).toBeLessThan(35);
  let before = 0, fastest = 0;
  for (let t = DT; t <= seconds; t += DT) { const now = bus.gone(t), speed = (now - before) / DT; expect(speed).toBeGreaterThanOrEqual(0); expect(speed - fastest).toBeLessThan(0.2); fastest = Math.max(fastest, speed); before = now; }
  expect(fastest).toBeCloseTo(CONFIG.bus.speed, 1);
  expect(bus.gone(seconds)).toBe(long);
  for (const t of ride.things) expect(Math.abs(t.at[0]), t.build).toBeGreaterThan(7.2);
  for (const t of ride.things) expect(t.at[1] > ride.water.from + 1 || t.at[1] < ride.water.to - 1, `${t.build} at ${t.at} is not in the water`).toBe(true);
});

// ---------- in the game ----------
const problemsOf = (page: Page): string[] => { const all: string[] = []; page.on('pageerror', (e) => all.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') all.push(m.text()); }); return all; };
const saved = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(`happy-town.${k}`) ?? 'null'), key);

test('she rides the bus to New York and back', async ({ page }) => {
  const problems = problemsOf(page), button = (name: string) => page.getByRole('button', { name, exact: true });
  await visitGate(page);
  await page.goto('/?start=bus');
  await button('Keep riding').click();
  await button('Skip the ride').click();
  await button('Take the bus home').click();
  await button('Skip the ride').click();
  await expect(button('Take the bus to New York')).toBeVisible();
  await page.keyboard.press('e'); // and with a key
  await expect(button('Skip the ride')).toBeVisible();
  expect(problems).toEqual([]);
});

test('she decorates the penthouse apart from her house, buys it, and finds it the same', async ({ page }) => {
  const problems = problemsOf(page), button = (name: string) => page.getByRole('button', { name, exact: true }), says = page.getByRole('status'), picker = page.locator('#picker');
  await visitGate(page);
  await page.evaluate(() => localStorage.setItem('happy-town.purse', JSON.stringify({ money: 505, owned: [] })));
  await page.goto('/?start=penthouse');
  await button('Start decorating').click();
  await page.keyboard.press('e');
  await picker.getByRole('button', { name: 'Toys and games', exact: true }).click();
  await picker.getByRole('button', { name: 'Robot', exact: true }).click();
  await page.mouse.click(560, 500);
  await expect.poll(async () => (await saved(page, 'penthouse'))?.items.at(-1).kind).toBe('robot');
  expect(await saved(page, 'house')).toBeNull(); // her house stays as it was
  const before = await saved(page, 'penthouse');
  await button('Back to the city').click();
  await button('Talk to Otis').click();
  await expect(says).toContainText('for sale');
  await button('Yes, I’ll buy it! ($500)').click();
  await expect(says).toContainText('Congratulations');
  expect(await saved(page, 'purse')).toMatchObject({ money: 5, owned: ['penthouse'] });
  await button('Let’s go up!').click();
  await expect(page.locator('#housetray')).toBeVisible();
  expect(await saved(page, 'penthouse')).toEqual(before);
  await button('Back to the city').click();
  await button('Talk to Otis').click();
  await expect(says).toContainText('Welcome back');
  await button('Not now').click();
  await button('Back to Happy Town').click();
  await expect(button('Take the bus to New York')).toBeVisible();
  expect(problems).toEqual([]);
});
