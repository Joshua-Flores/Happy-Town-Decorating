import { expect, test } from '@playwright/test';
import { FURNITURE, HOUSE_TABS, type FurnitureId } from '../src/data/furniture';
import { house } from '../src/data/house';
import type { Vec3 } from '../src/engine/math';
import type { View } from '../src/engine/renderer';
import { ray } from '../src/game/aiming';
import { HouseSite } from '../src/game/houseSite';
import { Player } from '../src/game/movement';
import { visitGate } from './visit';

// ---------- the house, without a browser ----------
const EYE = 1.35, DT = 1 / 60, still = { forward: 0, side: 0, turn: 0, run: false, edge: 0 };
const eye = (x: number, y: number, z: number, yaw = 0, pitch = 0): View => ({ pos: [x, y + EYE, z], yaw, pitch, fov: 1.15 });
const ahead = (v: View): Vec3 => ray(v, 1, 1, 2, 2); // the middle of a screen
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** A spot to stand in each part of the house. */
const SPOTS: Record<string, Vec3> = { hall: [0, 0, 3], living: [-3, 0, 1.5], kitchen: [3.5, 0, 1], landing: [0, 3, -3.2], bedroom: [-4, 3, 1], bathroom: [3.5, 3, 1], panda: [-9, 0, 1] };
const kinds = Object.keys(FURNITURE) as FurnitureId[];

test('everything for the house is in the tray once', () => {
  expect(HOUSE_TABS.flatMap((t) => t.things).sort()).toEqual([...kinds].sort());
});

test('wherever you point, things land inside the walls, and nothing hangs over a door or window', () => {
  const bad: string[] = [], random = seeded(11);
  for (const [name, [x, y, z]] of Object.entries(SPOTS)) for (let n = 0; n < 700; n++) {
    const site = new HouseSite(house, null), kind = kinds[Math.floor(random() * kinds.length)], { zone, size: [w, h, d] } = FURNITURE[kind], view = eye(x, y, z, random() * 6.3, random() * 2 - 1.1);
    if (zone === 'wallpaper' || zone === 'flooring') continue;
    const { spot, rot } = site.aim(kind, Math.floor(random() * 8) * (Math.PI / 4), view, ahead(view)), say = `${kind} from ${name}: ${JSON.stringify({ spot, rot })}`;
    if (!('at' in spot)) { bad.push(say); continue; }
    if ('on' in spot) { if (zone !== 'small' || !FURNITURE[site.items.find((i) => i.id === spot.on)!.kind].top) bad.push(say); continue; }
    const [a, b, c] = spot.at, room = site.roomOf(spot.at);
    if (zone === 'wall') {
      const [across, along] = Math.abs(Math.sin(rot)) > 0.5 ? [a, c] : [c, a];
      if (b - h / 2 < room.y[0] || b + h / 2 > room.y[1]) bad.push(say);
      for (const o of [...house.windows, house.exit]) {
        const [oa, ob] = Math.abs(Math.sin(o.turn)) > 0.5 ? [o.at[0], o.at[2]] : [o.at[2], o.at[0]];
        if (Math.abs(oa - across) < 0.01 && Math.cos(o.turn - rot) > 0.9 && Math.abs(ob - along) < (o.wide + w) / 2 && b + h / 2 > o.at[1] && b - h / 2 < o.at[1] + o.high) bad.push(`over a window: ${say}`);
      }
      continue;
    }
    if (zone === 'ceiling' ? b !== room.y[1] : !room.floors.some((f) => f.y === b)) bad.push(say);
    const cos = Math.abs(Math.cos(rot)), sin = Math.abs(Math.sin(rot)), hx = (w * cos + d * sin) / 2, hz = (w * sin + d * cos) / 2;
    const fits = (v: number, [low, high]: [number, number], half: number) => high - low < half * 2 || (v - half >= low - 0.01 && v + half <= high + 0.01);
    const area = zone === 'ceiling' ? room : room.floors.find((f) => f.y === b)!;
    if (zone !== 'ceiling' && !(fits(a, area.x, hx) && fits(c, area.z, hz))) bad.push(say);
    if (zone === 'ceiling' && !(a > room.x[0] && a < room.x[1] && c > room.z[0] && c < room.z[1])) bad.push(say);
  }
  expect(bad).toEqual([]);
});

test('a click takes you to every room, up and down the stairs', () => {
  const site = new HouseSite(house, null), you = new Player({ start: house.start, step: (a, b) => site.step(a, b) }), chain = (n: string) => house.ways[n];
  const walk = (to: [number, number][]) => { you.walkTo(...to); for (let i = 0; i < 1200; i++) you.step(DT, still, true); };
  for (const name of ['living', 'kitchen', 'bedroom', 'bathroom', 'panda']) {
    const [x, y, z] = SPOTS[name];
    you.restart();
    walk([...chain(name), [x, z]]);
    expect(Math.hypot(you.view.pos[0] - x, you.view.pos[2] - z), name).toBeLessThan(0.4);
    expect(you.view.pos[1], name).toBeCloseTo(y + EYE, 1);
    walk([...chain(name)].reverse().concat([[0, 3.2]]));
    expect(you.view.pos[1], `${name} and back`).toBeCloseTo(EYE, 1);
  }
  // Clicking the stairs from the bottom goes up, and from the top goes down.
  const up = eye(0, 0, 3.2, 0, 0.1);
  expect(site.path(up, ahead(up))).toEqual([[0, 1.9], [0, -3.1]]);
  const down = eye(0, 3, -3.1, Math.PI, -0.95);
  expect(site.path(down, ahead(down))?.at(-1)).toEqual([0, 1.9]);
});

test('wandering around a full house, you never go through walls or get stuck', () => {
  const random = seeded(5), site = new HouseSite(house, null), bad: string[] = [];
  for (let n = 0; n < 60; n++) {
    const [x, y, z] = Object.values(SPOTS)[n % 7], floor = kinds.filter((k) => FURNITURE[k].zone === 'floor'), kind = floor[Math.floor(random() * floor.length)], view = eye(x, y, z, random() * 6.3, -random());
    site.items.push({ id: 100 + n, kind, ...site.aim(kind, 0, view, ahead(view)), born: 0 });
  }
  for (const [name, [x, y, z]] of Object.entries(SPOTS)) {
    // Even if something was put down right where she stands, she can walk away from it.
    let at: Vec3 = [x, y, z], far = 0;
    for (let i = 0; i < 6000; i++) {
      const way = Math.floor(i / 45) * 2.4 + random() * 0.2, before = at;
      at = site.step(at, [at[0] + Math.sin(way) * 0.05, at[2] + Math.cos(way) * 0.05]);
      far = Math.max(far, Math.hypot(at[0] - x, at[2] - z));
      if (Math.abs(at[1] - before[1]) > 0.2 || !(house.rooms.some((r) => r.x[0] < at[0] && at[0] < r.x[1] && r.z[0] < at[2] && at[2] < r.z[1]) || house.doorways.some((o) => o.x[0] <= at[0] && at[0] <= o.x[1] && o.z[0] < at[2] && at[2] < o.z[1]))) bad.push(`${name}: ${before} to ${at}`);
    }
    if (far < 0.4) bad.push(`stuck in ${name}`);
  }
  expect(bad).toEqual([]);
});

// ---------- playing ----------
test('she can go in, decorate, and find it the same the next time', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await visitGate(page);
  await page.goto('/?start=home');
  await page.getByRole('button', { name: 'Start decorating' }).click();
  const tray = page.locator('#housetray'), saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('happy-town.house') ?? 'null'));
  const choose = async (tab: string, thing: string) => { await tray.getByRole('button', { name: tab, exact: true }).click(); await tray.getByRole('button', { name: thing, exact: true }).click(); };

  // Nothing is chosen until she chooses it, and nothing stays chosen after she places it.
  await expect(page.locator('#hint')).toHaveCount(0);
  await choose('Pets', 'Pet bed');
  await expect(page.locator('#hint')).toContainText('Click the floor');
  await page.mouse.click(480, 480);
  await expect(page.locator('#hint')).toHaveCount(0);
  await expect.poll(async () => (await saved())?.items.at(-1).kind).toBe('petBed');

  // Clicking it offers the same three buttons as on the street.
  await page.mouse.click(480, 480);
  await expect(page.locator('#item button')).toHaveText(['Move', 'Turn', 'Delete']);
  await page.getByRole('button', { name: 'Turn' }).click();
  await expect.poll(async () => Math.abs((await saved()).items.at(-1).rot)).toBeGreaterThan(0.1);

  // While she moves something, it isn't lost if the page closes.
  await page.getByRole('button', { name: 'Move' }).click();
  expect((await saved()).items.at(-1).kind).toBe('petBed');
  await page.keyboard.press('Escape');

  await choose('Walls', 'Hearts');
  await page.mouse.click(300, 240);
  await expect.poll(async () => Object.values((await saved()).papers as Record<string, { wall: string }>).filter((p) => p.wall === 'hearts').length).toBe(1);

  const before = await saved();
  await page.reload();
  await page.getByRole('button', { name: 'Start decorating' }).click();
  await choose('Fun', 'Robot');
  await page.mouse.click(560, 500);
  await expect.poll(async () => (await saved()).items.length).toBe(before.items.length + 1);
  expect((await saved()).items.slice(0, -1)).toEqual(before.items);

  await page.getByRole('button', { name: 'Back to town' }).click();
  await expect(tray).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Back to town' })).toHaveCount(0);
  // Walk back to the door, and in again.
  await page.keyboard.down('s');
  await expect(page.getByRole('button', { name: 'Go in' })).toBeVisible();
  await page.keyboard.up('s');
  await page.getByRole('button', { name: 'Go in' }).click();
  await expect(tray).toBeVisible();
  expect(errors).toEqual([]);
});
