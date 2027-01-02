import { expect, test } from '@playwright/test';
import { FURNITURE, type FurnitureId } from '../src/data/furniture';
import { house } from '../src/data/house';
import { office } from '../src/data/office';
import { penthouse } from '../src/data/penthouse';
import { FIRST_THINGS, PICKER, search } from '../src/data/picker';
import { THEMED } from '../src/data/themes';
import type { Vec3 } from '../src/engine/math';
import { MeshBuilder, type Rgb } from '../src/engine/meshBuilder';
import type { View } from '../src/engine/renderer';
import { ray } from '../src/game/aiming';
import { HouseSite } from '../src/game/houseSite';
import { OfficeSite } from '../src/game/officeSite';
import { Player } from '../src/game/movement';
import type { Draw } from '../src/models/bits';
import { FURNITURE_MODELS, type FurnitureModelId } from '../src/models/furniture';
import { visitGate } from './visit';

// ---------- the house, without a browser ----------
const EYE = 1.35, DT = 1 / 60, still = { forward: 0, side: 0, turn: 0, run: false, edge: 0 };
const eye = (x: number, y: number, z: number, yaw = 0, pitch = 0): View => ({ pos: [x, y + EYE, z], yaw, pitch, fov: 1.15 });
const ahead = (v: View): Vec3 => ray(v, 1, 1, 2, 2); // the middle of a screen
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** A spot to stand in each part of the house. */
const SPOTS: Record<string, Vec3> = { hall: [0, 0, 3], living: [-3, 0, 1.5], kitchen: [3.5, 0, 1], landing: [0, 3, -3.2], bedroom: [-4, 3, 1], bathroom: [3.5, 3, 1], panda: [-9, 0, 1] };
const UPSTAIRS: Record<string, Vec3> = { hall: [0, 0, 3.4], living: [-1, 0, -1.5], kitchen: [7, 0, -2.5], bathroom: [7, 0, 2.6], bedroom: [-6, 0, 2.6], terrace: [-7, 0, -2.6] }; // in the penthouse
const kinds = Object.keys(FURNITURE) as FurnitureId[];

test('everything for the house is in the picker once, and has its own name', () => {
  expect(PICKER.flatMap((t) => t.groups.flatMap((g) => g.things)).sort()).toEqual(kinds.filter((k) => !THEMED.has(k)).sort()); // things for the office are only there
  const names = kinds.map((k) => FURNITURE[k].name);
  expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  expect(new Set(FIRST_THINGS).size).toBe(9); // one for each number key
});

test('searching finds things by their name, their row, or another word for them', () => {
  const find = (text: string) => search(text, (id) => FURNITURE[id].name).flatMap((g) => g.things);
  expect(find('refrigerator')).toEqual(['fridge', 'fridgeDouble', 'fridgeMini', 'fridgeGlass', 'fridgeCow']);
  expect(find('COUCH heart')).toEqual(['heartSofa']);
  expect(find('panda')).toEqual(expect.arrayContaining(['pandaBed', 'giantPanda', 'pandas', 'bambooGrove']));
  expect(find('xyz')).toEqual([]);
});

/** Leaves, a tap and what holds up a shelf stick out further, and that is fine. */
const LOOSE: Partial<Record<FurnitureId, number>> = { bathtub: 0.25, shelf: 0.12, bambooGrove: 0.15, climbTree: 0.15, rockCave: 0.25, mossRock: 0.15, plant: 0.14, pineTree: 0.13, christmasTree: 0.12 };
test('every model fits the size it says, and takes a color only if it says so', () => {
  const bad: string[] = [], built = (id: FurnitureModelId, c?: Rgb) => { const g = new MeshBuilder(), draw: Draw = FURNITURE_MODELS[id]; draw(g, c); return g.data; };
  for (const id of Object.keys(FURNITURE_MODELS) as FurnitureModelId[]) {
    const { zone, size: [w, h, d], paint } = FURNITURE[id], data = built(id), other = built(id, [0.123, 0.456, 0.789]);
    const slack = LOOSE[id] ?? 0.1; // handles and ears may stick out a little
    const low = zone === 'wall' ? -h / 2 : zone === 'ceiling' ? -h : 0, back = zone === 'wall' ? 0 : -d / 2;
    const out = [0, 0, 0], room = [[-w / 2, w / 2], [low, low + h], [back, back + d]];
    let changes = false;
    for (let i = 0; i < data.length; i += MeshBuilder.STRIDE) {
      for (let k = 0; k < 3; k++) out[k] = Math.max(out[k], room[k][0] - data[i + k], data[i + k] - room[k][1], Number.isFinite(data[i + k]) ? 0 : Infinity);
      changes ||= data[i + 9] !== other[i + 9];
    }
    if (out.some((v) => v > slack)) bad.push(`${id} sticks out by ${out.map((v) => v.toFixed(2))}`);
    if (paint && !changes) bad.push(`${id} never changes color`);
  }
  expect(bad).toEqual([]);
});

for (const [where, make, spots, things] of [
  ['the house', () => new HouseSite(house, null), SPOTS, kinds.filter((k) => !THEMED.has(k))],
  ['the penthouse', () => new HouseSite(penthouse.plan, null), UPSTAIRS, kinds.filter((k) => !THEMED.has(k))],
  ['the office', () => new OfficeSite(office, { items: [], papers: null, art: {} }), { door: [3.3, 0, 0.1], west: [1.2, 0, -3], east: [5.6, 0, -2.4] }, kinds.filter((k) => THEMED.has(k))],
] as [string, () => HouseSite, Record<string, Vec3>, FurnitureId[]][]) test(`wherever you point in ${where}, things land inside the walls, and nothing hangs over a door or window`, () => {
  const bad: string[] = [], random = seeded(11);
  for (const [name, [x, y, z]] of Object.entries(spots)) for (let n = 0; n < 700; n++) {
    const site = make(), kind = things[Math.floor(random() * things.length)], { zone, size: [w, h, d] } = FURNITURE[kind], view = eye(x, y, z, random() * 6.3, random() * 2 - 1.1);
    if (zone === 'wallpaper' || zone === 'flooring') continue;
    const { spot, rot } = site.aim(kind, Math.floor(random() * 8) * (Math.PI / 4), view, ahead(view)), say = `${kind} from ${name}: ${JSON.stringify({ spot, rot })}`;
    if (!('at' in spot)) { bad.push(say); continue; }
    if ('on' in spot) { if (zone !== 'small' || !FURNITURE[site.items.find((i) => i.id === spot.on)!.kind].top) bad.push(say); continue; }
    const [a, b, c] = spot.at, room = site.roomOf(spot.at);
    if (zone === 'wall') {
      const [across, along] = Math.abs(Math.sin(rot)) > 0.5 ? [a, c] : [c, a];
      if (b - h / 2 < room.y[0] || b + h / 2 > room.y[1]) bad.push(say);
      if (room.outside?.rails.some((r) => Math.cos(r - rot) > 0.9)) bad.push(`on a railing: ${say}`);
      for (const o of [...site.house.windows, site.house.exit]) {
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

test('a click takes you to every room of the penthouse, and out on the terrace', () => {
  const { plan } = penthouse, site = new HouseSite(plan, null), you = new Player({ start: plan.start, step: (a, b) => site.step(a, b) });
  const walk = (to: [number, number][]) => { you.walkTo(...to); for (let i = 0; i < 1200; i++) you.step(DT, still, true); };
  for (const [name, [x, , z]] of Object.entries(UPSTAIRS)) {
    you.restart();
    walk([...plan.ways[name], [x, z]]);
    expect(Math.hypot(you.view.pos[0] - x, you.view.pos[2] - z), name).toBeLessThan(0.4);
    walk([...plan.ways[name]].reverse().concat([[0, 3.6]]));
    expect(Math.hypot(you.view.pos[0], you.view.pos[2] - 3.6), `${name} and back`).toBeLessThan(0.4);
  }
});

for (const [where, plan, SPOTS_THERE] of [['house', house, SPOTS], ['penthouse', penthouse.plan, UPSTAIRS]] as const) test(`wandering around a full ${where}, you never go through walls or get stuck`, () => {
  const random = seeded(5), site = new HouseSite(plan, null), bad: string[] = [], spots = Object.values(SPOTS_THERE);
  for (let n = 0; n < 60; n++) {
    const [x, y, z] = spots[n % spots.length], floor = kinds.filter((k) => FURNITURE[k].zone === 'floor'), kind = floor[Math.floor(random() * floor.length)], view = eye(x, y, z, random() * 6.3, -random());
    site.items.push({ id: 100 + n, kind, ...site.aim(kind, 0, view, ahead(view)), born: 0 });
  }
  for (const [name, [x, y, z]] of Object.entries(SPOTS_THERE)) {
    // Even if something was put down right where she stands, she can walk away from it.
    let at: Vec3 = [x, y, z], far = 0;
    for (let i = 0; i < 6000; i++) {
      const way = Math.floor(i / 45) * 2.4 + random() * 0.2, before = at;
      at = site.step(at, [at[0] + Math.sin(way) * 0.05, at[2] + Math.cos(way) * 0.05]);
      far = Math.max(far, Math.hypot(at[0] - x, at[2] - z));
      if (Math.abs(at[1] - before[1]) > 0.2 || !(plan.rooms.some((r) => r.x[0] < at[0] && at[0] < r.x[1] && r.z[0] < at[2] && at[2] < r.z[1]) || plan.doorways.some((o) => !o.rail && o.x[0] <= at[0] && at[0] <= o.x[1] && o.z[0] < at[2] && at[2] < o.z[1]))) bad.push(`${name}: ${before} to ${at}`);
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
  const picker = page.locator('#picker'), choose = async (tab: string, thing: string) => { await page.keyboard.press('e'); await picker.getByRole('button', { name: tab, exact: true }).click(); await picker.getByRole('button', { name: thing, exact: true }).click(); await expect(picker).toHaveCount(0); };

  // Nothing is chosen until she chooses it, and nothing stays chosen after she places it.
  await expect(page.locator('#hint')).toHaveCount(0);
  await choose('Pets', 'Pet bed');
  await expect(page.locator('#hint')).toContainText('Click the floor');
  await page.mouse.click(480, 480);
  await expect(page.locator('#hint')).toHaveCount(0);
  await expect.poll(async () => (await saved())?.items.at(-1).kind).toBe('petBed');

  // Clicking it offers the same buttons as on the street, and Color.
  await page.mouse.click(480, 480);
  await expect(page.locator('#item button')).toHaveText(['Move', 'Turn', 'Color', 'Delete']);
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
  await choose('Toys and games', 'Robot');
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

test('she can choose colors, and the bar remembers what she used', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await visitGate(page);
  // A house from before there were colors, with one thing and one color that this version doesn't know.
  await page.evaluate(() => localStorage.setItem('happy-town.house', JSON.stringify({
    items: [{ id: 1, kind: 'sofa', spot: { at: [-6, 0, 0] }, rot: 0 }, { id: 2, kind: 'chair', color: 'octarine', spot: { at: [-5, 0, 2] }, rot: 0 }, { id: 3, kind: 'spaceship', spot: { at: [0, 0, 0] }, rot: 0 }],
    papers: Object.fromEntries(['hall', 'living', 'kitchen', 'bedroom', 'bathroom', 'panda'].map((r) => [r, { wall: 'cream', floor: 'oakFloor' }])),
  })));
  await page.goto('/?start=home');
  await page.getByRole('button', { name: 'Start decorating' }).click();
  type Saved = { items: { kind: string; color?: string }[]; papers: Record<string, { wall: string; wallColor?: string }> };
  const saved = (): Promise<Saved> => page.evaluate(() => JSON.parse(localStorage.getItem('happy-town.house')!)), last = async () => (await saved()).items.at(-1);
  const bar = page.locator('#housetray'), picker = page.locator('#picker');
  await expect(bar.getByRole('button')).toHaveCount(10);

  // The color she picks is for everything in the picker that can have one.
  await bar.getByRole('button', { name: 'All things' }).click();
  await picker.getByRole('button', { name: 'Purple', exact: true }).click();
  await picker.getByRole('button', { name: 'Heart sofa' }).click();
  await page.mouse.click(480, 480);
  await expect.poll(last).toMatchObject({ kind: 'heartSofa', color: 'purple' });
  expect((await saved()).items.map((i) => [i.kind, i.color])).toEqual([['sofa', undefined], ['chair', undefined], ['heartSofa', 'purple']]);

  // What she used is first in the bar now, in its color.
  await expect(bar.getByRole('button').nth(1)).toHaveAccessibleName('Heart sofa');
  await expect(bar.getByRole('button')).toHaveCount(10);

  // Something that is already there can get another color, or its own color back.
  await page.mouse.click(480, 470);
  await page.locator('#item').getByRole('button', { name: 'Color' }).click();
  await page.locator('#item').getByRole('button', { name: 'Yellow', exact: true }).click();
  await expect.poll(last).toMatchObject({ kind: 'heartSofa', color: 'yellow' });
  await page.locator('#item').getByRole('button', { name: 'Its own color' }).click();
  await expect.poll(async () => (await last())?.color).toBeUndefined();
  await page.keyboard.press('Escape');

  // Searching, and wallpaper in a color.
  await page.keyboard.press('e');
  await picker.getByRole('searchbox').fill('moons');
  await expect(picker.locator('.things button')).toHaveCount(1);
  await picker.getByRole('button', { name: 'Moons' }).click();
  await page.mouse.click(300, 240);
  await expect.poll(async () => Object.values((await saved()).papers).filter((p) => p.wall === 'moons' && p.wallColor === 'purple').length).toBe(1);

  // E and Escape close the picker, and closing it chooses nothing.
  for (const key of ['e', 'Escape']) { await page.keyboard.press('e'); await expect(picker).toBeVisible(); await page.keyboard.press(key); await expect(picker).toHaveCount(0); }
  await expect(page.locator('#hint')).toHaveCount(0);

  await page.reload();
  await page.getByRole('button', { name: 'Start decorating' }).click();
  await expect(bar.getByRole('button').nth(1)).toHaveAccessibleName('Moons');
  await expect(bar.getByRole('button').nth(2)).toHaveAccessibleName('Heart sofa');
  // The number keys take things from the bar.
  await page.keyboard.press('2');
  await expect(bar.getByRole('button').nth(2)).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});
