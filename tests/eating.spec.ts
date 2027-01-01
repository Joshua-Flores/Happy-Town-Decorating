import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { FURNITURE, type FurnitureId } from '../src/data/furniture';
import { house } from '../src/data/house';
import { MeshBuilder } from '../src/engine/meshBuilder';
import type { View } from '../src/engine/renderer';
import { Eating } from '../src/game/eating';
import { HouseSite } from '../src/game/houseSite';
import { leftovers, pieceOf, SERVINGS, type FoodId } from '../src/models/servings';
import { visitGate } from './visit';

// ---------- without a browser ----------
const DT = 1 / 30, stands: View = { pos: [-4, 4.35, -1.2], yaw: 0.3, pitch: -0.5, fov: 1.15 };
const foods = Object.keys(SERVINGS) as FoodId[], foodOf = (id: FoodId) => FURNITURE[id].food!;
/** The lowest and highest x, y and z of a model. */
function ends({ data }: MeshBuilder): { low: number[]; high: number[] } {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let o = 0; o < data.length; o += MeshBuilder.STRIDE) for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], data[o + k]); high[k] = Math.max(high[k], data[o + k]); }
  return { low, high };
}

test('everything that can be eaten has leftovers and pieces, and nothing else has', () => {
  expect((Object.keys(FURNITURE) as FurnitureId[]).filter((k) => FURNITURE[k].food).sort()).toEqual([...foods].sort());
});

test('what is left stays within the size of the food, whatever has been eaten', () => {
  for (const id of foods) for (let n = 0; n < foodOf(id).servings; n++) for (const away of [false, true]) {
    const g = leftovers(id, n, undefined, away), { low, high } = ends(g), [w, h] = FURNITURE[id].size, name = `${id}, ${n} left`;
    expect(g.data.every(Number.isFinite), name).toBe(true);
    if (!g.data.length) { expect(away && foodOf(id).servings === 1, name).toBe(true); continue; } // she is holding all of it
    expect(low[1], name).toBeGreaterThan(-0.02);
    expect(high[1], name).toBeLessThan(h + 0.06);
    expect(Math.max(high[0], -low[0]), name).toBeLessThan(w / 2 + 0.09);
  }
});

test('every bite takes more off the front, and nothing off the back', () => {
  for (const id of foods.filter((f) => foodOf(f).with === 'hand')) for (let n = 0; n < foodOf(id).servings; n++) {
    const { mouthfuls } = foodOf(id), whole = ends(pieceOf(id, n, undefined, 0, false)), middle = (eaten: number) => { const g = pieceOf(id, n, undefined, eaten, false); let z = -Infinity; for (let o = 0; o < g.data.length; o += MeshBuilder.STRIDE) if (Math.abs(g.data[o]) < 0.006) z = Math.max(z, g.data[o + 2]); return { z, g }; };
    let was = middle(0).z;
    for (let bite = 1; bite < mouthfuls; bite++) {
      const { z, g } = middle(bite / mouthfuls);
      expect(g.data.every(Number.isFinite), id).toBe(true);
      expect(z, `${id}, bite ${bite}`).toBeLessThan(was - 0.008);
      expect(ends(g).low[2], id).toBeCloseTo(whole.low[2], 3);
      was = z;
    }
  }
});

test('she takes every mouthful, each one reaches her mouth, and then she stands the way she stood', () => {
  for (const id of foods) {
    const food = foodOf(id), eating = new Eating(stands, food);
    let bites = 0, t = 0;
    while (!eating.done && t < 30) { t += DT; if (eating.pass(DT)) { bites++; expect(eating.pose.near, id).toBeGreaterThan(0.95); } for (const v of Object.values(eating.pose).map(Number)) { expect(v, id).toBeGreaterThanOrEqual(0); expect(v, id).toBeLessThanOrEqual(1); } }
    expect(bites, id).toBe(food.mouthfuls);
    expect(t, id).toBeLessThan(8);
    expect(eating.view(false), id).toEqual(stands);
  }
});

test('food that is partly eaten is whole again after a reload, and can’t be eaten in the office', () => {
  const site = new HouseSite(house, null), cake = { id: 99, kind: 'cake' as const, spot: { at: [0, 0, 0] as [number, number, number] }, rot: 0, born: 0, plate: { left: 2, at: 0, away: false } };
  site.items.push(cake);
  expect(site.canEat(cake)).toBe('eat');
  expect(site.canEat({ ...cake, plate: { ...cake.plate, left: 0 } })).toBe('gone');
  expect(site.canEat({ ...cake, kind: 'bed' })).toBeNull();
  expect(JSON.stringify(site.saved)).not.toContain('plate');
});

// ---------- in the browser ----------
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** The game itself, for what can't be seen in the page. */
const ask = <T>(page: Page, what: string) => page.evaluate((what) => {
  const { provides } = (document.querySelector('#hud') as unknown as { __vue_app__: { _context: { provides: Record<string | symbol, unknown> } } }).__vue_app__._context;
  const game = Object.getOwnPropertySymbols(provides).map((k) => provides[k]).find((v) => (v as { endDrive: unknown })?.endDrive);
  return new Function('g', `return (${what})`)(game) as unknown;
}, what) as Promise<T>;
const serve = (page: Page, kind: FoodId) => ask(page, `(() => { const h = g.homes.house; h.decor.select(null); h.site.items = [{ id: 1, kind: 'desk', spot: { at: [-4, 3, -2.2] }, rot: 0, born: -9 }, { id: 2, kind: '${kind}', spot: { on: 1, at: [0, 0.72, 0] }, rot: 0, born: -9 }]; Object.assign(h.player.view, { pos: [-4, 4.35, -1.1], yaw: 0, pitch: -0.5 }); h.player.feet = 3; })()`);
const plate = (page: Page) => ask<number | undefined>(page, 'g.homes.house.site.items.find((i) => i.id === 2).plate?.left');

test('she eats a donut, then the rest, and later the plate is full again', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await visitGate(page);
  await page.goto('/?start=home');
  await button(page, 'Start decorating').click();
  await serve(page, 'donuts');
  await page.waitForTimeout(300);
  await page.mouse.click(640, 410);
  await expect(page.getByRole('group', { name: 'Donuts' })).toBeVisible();
  await button(page, 'Eat').click();
  await expect(page.getByRole('status').filter({ hasText: 'Eating: Donuts' })).toBeAttached();
  await expect(button(page, 'Menu')).toBeHidden();
  await page.keyboard.press('w'); // she doesn't walk with her mouth full
  await expect(button(page, 'Eat')).toBeVisible({ timeout: 20_000 });
  expect(await plate(page)).toBe(3);
  expect(await ask<number[]>(page, 'g.homes.house.player.view.pos')).toEqual([-4, 4.35, -1.1]);
  // Moving the plate doesn't fill it up.
  await button(page, 'Move').click();
  await page.mouse.click(640, 420);
  expect(await plate(page)).toBe(3);
  // The last one.
  await ask(page, '(() => { const h = g.homes.house, i = h.site.items.find((i) => i.id === 2); i.plate = { ...i.plate, left: 1 }; h.decor.select(i); })()');
  await button(page, 'Eat').click();
  await expect(button(page, 'All gone')).toBeDisabled({ timeout: 20_000 });
  await ask(page, `(() => { g.homes.house.site.items.find((i) => i.id === 2).plate.at -= ${CONFIG.eat.again}; })()`);
  await expect.poll(() => plate(page)).toBeUndefined();
  expect(problems).toEqual([]);
});

test('she drinks a whole cup of cocoa, and puts the empty cup back', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await visitGate(page);
  await page.goto('/?start=home');
  await button(page, 'Start decorating').click();
  await serve(page, 'cocoa');
  await ask(page, 'g.homes.house.decor.select(g.homes.house.site.items[1])');
  await button(page, 'Drink').click();
  await expect(page.getByRole('status').filter({ hasText: 'Drinking: Hot cocoa' })).toBeAttached();
  await expect(button(page, 'All gone')).toBeDisabled({ timeout: 20_000 });
  expect(await ask(page, 'g.homes.house.site.items[1].plate.away')).toBe(false);
  expect(problems).toEqual([]);
});
