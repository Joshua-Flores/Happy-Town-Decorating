import { expect, test, type Page } from '@playwright/test';
import { town } from '../src/data/town';
import { townsfolk } from '../src/data/townsfolk';
import { zoo } from '../src/data/zoo';
import { Crowd } from '../src/game/crowd';
import { pay } from '../src/game/purse';
import { HomeLife } from '../src/game/zooAnimals';
import { seenFrom, ZooSite } from '../src/game/zooSite';

/** The same surprises every time. */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const site = new ZooSite(zoo);
const purse = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('happy-town.purse')!).money);
/** Someone who has been here before, with this much money, standing just inside the zoo. */
async function goToZoo(page: Page, money: number): Promise<string[]> {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.addInitScript((money) => { if (!localStorage.getItem('happy-town.look')) { localStorage.setItem('happy-town.look', '{}'); localStorage.setItem('happy-town.purse', JSON.stringify({ money, owned: ['cap'] })); } }, money);
  await page.goto('/?start=zoo');
  await page.getByRole('button', { name: 'Start exploring' }).click();
  return problems;
}
async function leaveZoo(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Back to town' }).click();
  await expect(page.getByRole('button', { name: 'Back to town' })).toBeHidden(); // it fades, and keys do nothing until then
}
/** Holds a key until something shows. */
async function walkUntil(page: Page, key: string, name: string): Promise<void> {
  await page.keyboard.down(key);
  // Looks every frame: she walks past someone in half a second, and `expect` may look only once a second.
  await page.waitForFunction((name) => [...document.querySelectorAll('button')].some((b) => b.textContent!.includes(name) && b.getClientRects().length), name, { polling: 'raf', timeout: 10_000 });
  await page.keyboard.up(key);
}

test('a ticket is paid for, and only when she has enough', () => {
  expect(pay({ money: 10, owned: ['cap'] }, zoo.ticket)).toEqual({ money: 0, owned: ['cap'] });
  expect(pay({ money: 9, owned: [] }, zoo.ticket)).toBeNull();
  expect(town.places.some((p) => p.leads.to === 'zoo')).toBe(true);
});

test('every home has a sign, facts and animals, and everyone has their own name', () => {
  expect(new Set(zoo.homes.map((h) => h.animal)).size).toBe(12);
  for (const h of zoo.homes) { expect(new Set(h.facts).size, h.name).toBe(3); expect(h.who.length, h.name).toBeGreaterThanOrEqual(3); }
  const names = [...zoo.visitors, ...townsfolk].map((p) => p.name).concat(zoo.keeper.name);
  expect(new Set(names).size).toBe(names.length);
});

for (const [i, home] of zoo.homes.entries()) test(`the ${home.many} stay in their home, keep apart and stay busy`, () => {
  const life = new HomeLife(home, dice(7 + i)), [w, d] = zoo.homeHalf, wrong = new Set<string>(), did = new Set<string>(), still = life.animals.map(() => 0), longest = life.animals.map(() => 0), dt = 1 / 30;
  for (let t = 0; t < 900; t += dt) {
    const before = life.animals.map((a) => a.at);
    life.step(dt, t % 60 < 30 ? [0, 0, d + 1] : null, false);
    life.animals.forEach((a, n) => {
      const where = `${home.animal} ${n} at ${a.at.map((v) => v.toFixed(1))}, ${a.pose}`;
      if (a.at.some(Number.isNaN) || Math.hypot(a.at[0] / (w - 0.4), a.at[2] / (d - 0.4)) > 1) wrong.add(`outside: ${where}`);
      if (!a.hop) { if (a.on) did.add(a.on.stop.pose + a.on.stop.from); for (const b of life.animals.slice(n + 1)) if (!b.hop && Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1], a.at[2] - b.at[2]) < 0.55) wrong.add(`too close: ${where}`); }
      const moved = Math.hypot(a.at[0] - before[n][0], a.at[2] - before[n][2]) > 1e-4;
      still[n] = moved ? 0 : still[n] + dt;
      longest[n] = Math.max(longest[n], still[n]);
    });
  }
  expect([...wrong].slice(0, 5)).toEqual([]);
  expect(did.size).toBe(home.stops?.length ?? 0); // everything there is to do gets done
  expect(Math.max(...longest)).toBeLessThan(60);
});

test('she can walk up to every fence, sign and person, and never gets stuck', () => {
  const key = (p: number[]) => `${Math.round(p[0] * 5)},${Math.round(p[2] * 5)}`, start = [zoo.start.at[0], 0, zoo.start.at[1]] as [number, number, number], seen = new Map([[key(start), start]]), todo = [start], wrong: string[] = [];
  expect(site.blocked(zoo.start.at)).toBe(false);
  while (todo.length) {
    const p = todo.pop()!;
    let ways = 0;
    for (const [dx, dz] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) {
      const q = site.step(p, [p[0] + dx, p[2] + dz]);
      if (site.blocked([q[0], q[2]])) wrong.push(`in something at ${key(q)}`);
      if (Math.hypot(q[0] - p[0], q[2] - p[2]) > 0.05) ways++;
      if (!seen.has(key(q))) { seen.set(key(q), q); todo.push(q); }
    }
    if (!ways) wrong.push(`stuck at ${key(p)}`);
  }
  expect(wrong).toEqual([]);
  const spots = [...seen.values()], near = (x: number, z: number) => Math.min(...spots.map((p) => Math.hypot(p[0] - x, p[2] - z)));
  for (const h of site.homes) {
    expect(near(...h.sign), h.home.name).toBeLessThan(1.1);
    const front = spots.filter(([x, , z]) => { const [a, b] = seenFrom(h, [x, z]); return Math.abs(a) < 2 && b > 0 && b < zoo.homeHalf[1] + 1.5; });
    expect(front.length, h.home.name).toBeGreaterThan(10);
    for (const p of front) expect(site.homeNear(p, Math.atan2(p[0] - h.at[0], p[2] - h.at[1]))?.animal, `${h.home.name} from ${p}`).toBe(h.home.animal);
  }
  expect(near(...zoo.keeper.at)).toBeLessThan(1);
  expect(near(0, zoo.exit.z)).toBeLessThan(0.6);
});

test('visitors keep walking, and never through fences, things or her', () => {
  const crowd = new Crowd({ roads: zoo.roads, people: zoo.visitors, places: [{ at: [0, zoo.exit.z] }] }, (to, from) => site.bump(to, from), dice(11)), wrong = new Set<string>(), been = crowd.people.map(() => [Infinity, -Infinity, Infinity, -Infinity]), her: [number, number] = [2, 19];
  for (let t = 0; t < 400; t += 1 / 30) {
    crowd.step(1 / 30, her, [], null);
    crowd.people.forEach((p, n) => {
      if (site.blocked(p.at)) wrong.add(`${p.who.name} is in something at ${p.at.map((v) => v.toFixed(1))}`);
      if (t > 5 && Math.hypot(p.at[0] - her[0], p.at[1] - her[1]) < 0.35) wrong.add(`${p.who.name} walks through her`);
      const b = been[n]; b[0] = Math.min(b[0], p.at[0]); b[1] = Math.max(b[1], p.at[0]); b[2] = Math.min(b[2], p.at[1]); b[3] = Math.max(b[3], p.at[1]);
    });
  }
  expect([...wrong].slice(0, 5)).toEqual([]);
  // Everyone gets around, and nobody keeps circling the same spot.
  for (const [n, [a, b, c, d]] of been.entries()) expect(Math.max(b - a, d - c), zoo.visitors[n].name).toBeGreaterThan(8);
});

test('reads about the penguins, and talks to the zookeeper', async ({ page }) => {
  const problems = await goToZoo(page, 30);
  await expect(page.getByRole('status')).toHaveText(zoo.keeper.says.welcome);
  await page.mouse.click(1065, 356); // the sign at the penguins
  const card = page.getByRole('dialog', { name: 'Penguins' }), [one, two, three] = zoo.homes[0].facts;
  await expect(card.getByText(one)).toBeVisible();
  await expect(card.locator('img')).toHaveAttribute('src', /^data:image/);
  await card.getByRole('button', { name: 'Another fact' }).click();
  await expect(card.getByText(two)).toBeVisible();
  await card.getByRole('button', { name: 'Another fact' }).click();
  await expect(card.getByText(three)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await walkUntil(page, 'w', 'Talk to Fern');
  await page.keyboard.press('e');
  await expect(page.getByRole('status')).toHaveText(zoo.keeper.says.more[0]);
  await page.getByRole('button', { name: 'Tell me more' }).click();
  await expect(page.getByRole('status')).toHaveText(zoo.keeper.says.more[1]);
  await page.getByRole('button', { name: 'Bye!' }).click();
  await expect(page.getByRole('button', { name: 'Talk to Fern' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('buys a ticket at the gate, and needs a new one the next time', async ({ page }) => {
  const problems = await goToZoo(page, 15);
  await leaveZoo(page);
  await expect(page.locator('.money')).toHaveText('You have $15');
  await walkUntil(page, 's', 'Talk to Fern');
  await page.getByRole('button', { name: 'Talk to Fern' }).click();
  await expect(page.getByRole('status')).toHaveText(zoo.keeper.says.ticket);
  await page.getByRole('button', { name: 'Not now' }).click();
  expect(await purse(page)).toBe(15);
  await page.getByRole('button', { name: 'Talk to Fern' }).click();
  await page.getByRole('button', { name: /^One ticket/ }).click();
  await expect(page.getByRole('status')).toHaveText(zoo.keeper.says.welcome);
  await expect(page.locator('.money')).toHaveText('You have $5');
  expect(await purse(page)).toBe(5);
  await leaveZoo(page);
  await walkUntil(page, 's', 'Talk to Fern');
  await page.getByRole('button', { name: 'Talk to Fern' }).click();
  await expect(page.getByRole('status')).toHaveText(zoo.keeper.says.short);
  await expect(page.getByRole('button', { name: /^One ticket/ })).toBeHidden();
  await page.getByRole('button', { name: 'Okay, bye!' }).click();
  expect(await purse(page)).toBe(5);
  expect(problems).toEqual([]);
});
