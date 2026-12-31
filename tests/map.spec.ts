import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { city } from '../src/data/city';
import { arrivalOf, MAPS, townMap } from '../src/data/maps';
import { lanternStreet } from '../src/data/levels/lantern-street';
import { town } from '../src/data/town';
import type { WareId } from '../src/data/wares';
import type { HudState } from '../src/game/api';
import { solidsOf } from '../src/game/solids';
import { Stroll } from '../src/game/stroll';
import { Walker } from '../src/game/walker';
import { layoutOf } from '../src/models/mapPicture';
import { visitGate } from './visit';

const WORLDS = [{ world: town, solids: solidsOf(town, lanternStreet) }, { world: city, solids: solidsOf(city, null) }];

test('every place is on the map, and she lands right in front of it', () => {
  for (const { world, solids } of WORLDS) {
    const { spots, area } = MAPS[world.id];
    expect(new Set(spots.map((s) => s.name)).size).toBe(spots.length);
    // A new place has to be put on the map too.
    expect(spots.flatMap((s) => (s.place === undefined ? [] : [s.place])).sort()).toEqual(world.places.filter((p) => p.leads.to !== 'map').map((p) => p.id).sort());
    for (const s of spots) {
      expect(s.pin[0] > area.x[0] && s.pin[0] < area.x[1] && s.pin[1] > area.z[0] && s.pin[1] < area.z[1], s.name).toBe(true);
      const { at, facing } = arrivalOf(world, s), w = new Walker(world, solids);
      w.place(at, facing);
      for (let i = 0; i < 30; i++) w.step(1 / 60, { forward: 0, side: 0, turn: 0, run: false, edge: 0 });
      expect(Math.hypot(w.at[0] - at[0], w.at[1] - at[1]), `${s.name} is a free spot`).toBeLessThan(0.05);
    }
  }
});

test('on every screen the pins are apart, and her arrow points the way she really goes', () => {
  for (const { world } of WORLDS) for (const [wide, high, apart] of [[1204, 624, 58], [816, 316, 40], [362, 640, 40]] as const) {
    const map = MAPS[world.id], l = layoutOf(map, { wide, high }), dots = map.spots.map((s) => ({ name: s.name, at: l.to(s.pin) }));
    expect(l.wide <= wide + 0.01 && l.high <= high + 0.01).toBe(true);
    dots.forEach((a, i) => dots.slice(i + 1).forEach((b) => expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]), `${a.name} and ${b.name} at ${wide}`).toBeGreaterThan(apart)));
    for (const f of [0, 1, 2.5, -2]) { const [x, y] = l.to([0, 0]), [p, q] = l.to([Math.sin(f), Math.cos(f)]), off = Math.atan2(p - x, y - q) - l.way(f); expect(Math.cos(off)).toBeCloseTo(1, 5); }
  }
});

test('the map is sold once for $10, and only when she has enough', () => {
  let hud = {} as Partial<HudState>, money = 7, opened = 0;
  const owned: WareId[] = [], stroll = new Stroll(city, null, { tell: (c) => { hud = { ...hud, ...c }; }, chime() {}, openMap: () => { opened++; }, money: () => money, owns: (id) => owned.includes(id), buy: (id) => { money -= townMap.price; owned.push(id); }, go() {} }, Math.random, CONFIG.city.camera);
  const seller = city.places.find((p) => p.leads.to === 'map')!;
  stroll.offerMap(); // too little money, so nobody bothers her
  expect(hud.talk ?? null).toBeNull();
  stroll.walker.place(seller.at, 0);
  const wait = () => stroll.step(1 / 60, { forward: 0, side: 0, turn: 0, run: false, edge: 0 }, true);
  wait();
  expect(hud.near).toBe(`Talk to ${townMap.seller.name}`);
  stroll.act();
  expect(stroll.line).toContain('you need $3 more');
  expect(hud.talk!.choices).toHaveLength(1);
  stroll.answer(0);
  wait();
  money = 25;
  stroll.act();
  stroll.answer(0);
  expect([money, owned]).toEqual([15, ['map']]);
  expect(stroll.line).toBe(townMap.seller.says.bought);
  stroll.answer(0);
  expect(opened).toBe(1);
  stroll.offerMap();
  expect(hud.talk).toBeNull();
});

const problemsOf = (page: Page): string[] => { const all: string[] = []; page.on('pageerror', (e) => all.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') all.push(m.text()); }); return all; };

test('she gets off the bus, buys the map, and goes straight to places with it in both towns', async ({ page }) => {
  test.setTimeout(90_000);
  const problems = problemsOf(page), button = (name: string) => page.getByRole('button', { name, exact: true }), map = (name: string) => page.getByRole('dialog', { name, exact: true });
  await visitGate(page);
  await expect(button('Map')).toHaveCount(0);
  await page.keyboard.press('m'); // she has none yet
  await expect(map('Happy Town')).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem('happy-town.purse', JSON.stringify({ money: 12, owned: [] })));
  await page.goto('/?start=bus');
  await button('Keep riding').click();
  await button('Skip the ride').click();
  await button('One map, please! ($10)').click();
  await button('Look at the map').click();
  await expect(map('New York').locator('.you span')).toBeVisible();
  await button('Go to Fashion house').click();
  await expect(button('Go into the fashion house')).toBeVisible();
  await expect(map('New York')).toHaveCount(0);
  // With a key, and away again in every way.
  await page.keyboard.press('m');
  await expect(map('New York')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(map('New York')).toHaveCount(0);
  await page.keyboard.press('m');
  await button('Close the map').click();
  await expect(map('New York')).toHaveCount(0);
  // Off the ice too.
  await button('Map').click();
  await button('Go to Ice rink').click();
  await button('Go ice skating').click();
  await expect(button('Leave the ice')).toBeVisible();
  await button('Map').click();
  await button('Go to Bus home').click();
  await button('Take the bus home').click();
  await button('Skip the ride').click();
  await button('Map').click();
  await button('Go to Zoo').click();
  await expect(button('Talk to Fern')).toBeVisible();
  // It is remembered.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('happy-town.purse')!))).toEqual({ money: 2, owned: ['map'] });
  await page.goto('/?start=city');
  await button('Start exploring').click();
  await expect(button('Map')).toBeVisible();
  expect(problems).toEqual([]);
});

test('on a phone the whole map fits, both ways up', async ({ page }) => {
  await visitGate(page);
  await page.evaluate(() => localStorage.setItem('happy-town.purse', JSON.stringify({ money: 1250, owned: ['map'] })));
  await page.goto('/?start=city');
  await button(page, 'Start exploring').click();
  for (const [width, height] of [[844, 340], [390, 664]]) {
    await page.setViewportSize({ width, height });
    await expect(button(page, 'Menu')).toBeVisible();
    await expect(page.locator('#corner .money')).toBeInViewport({ ratio: 1 });
    await button(page, 'Map').click();
    for (const { name } of MAPS['new-york'].spots) await expect(button(page, `Go to ${name}`)).toBeInViewport({ ratio: 0.99 });
    await button(page, 'Close the map').click();
  }
});
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
