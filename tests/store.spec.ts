import { expect, test, type Page } from '@playwright/test';
import { BOOKS } from '../src/data/books';
import { FURNITURE, type FurnitureId } from '../src/data/furniture';
import { house } from '../src/data/house';
import { hers, PICKER, search, STORE_TAB } from '../src/data/picker';
import { canPlace, SPECIALS } from '../src/data/specials';
import { stores } from '../src/data/stores';
import { town } from '../src/data/town';
import { THEMED } from '../src/data/themes';
import type { Vec3 } from '../src/engine/math';
import type { View } from '../src/engine/renderer';
import { ray } from '../src/game/aiming';
import { HouseSite } from '../src/game/houseSite';
import { Player } from '../src/game/movement';
import { StoreSite } from '../src/game/storeSite';

const [store] = stores, { plan } = store, UP = plan.stairs.y[1], EYE = 1.35;
const eye = (x: number, y: number, z: number, yaw = 0, pitch = 0): View => ({ pos: [x, y + EYE, z], yaw, pitch, fov: 1.15 });
const ahead = (v: View): Vec3 => ray(v, 1, 1, 2, 2);
const looking = (from: Vec3, to: Vec3): View => { const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1] - EYE, to[2] - from[2]]; return eye(...from, Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))); };

// ---------- the store, without a browser ----------
test('everything special is sold once, and every store has a door', () => {
  expect(stores.flatMap((s) => s.wares.map((w) => w.id)).sort()).toEqual(SPECIALS.map((s) => s.id).sort());
  for (const s of stores) expect(town.places.some((p) => p.leads.to === 'shop' && p.leads.shop === s.id)).toBe(true);
  // What is free stays free, also in the house she starts with.
  expect(house.items.filter((i) => !canPlace(i.kind, []))).toEqual([]);
});

test('the picker only has furniture from the store that she has bought', () => {
  const things = (owned: string[], text = '') => hers(text ? search(text, (id) => FURNITURE[id].name) : PICKER.flatMap((t) => t.groups), owned).flatMap((g) => g.things);
  const special = (list: string[]) => list.filter((id) => !canPlace(id, []));
  expect(special(things([]))).toEqual([]);
  expect(special(things(['leafBed']))).toEqual(['leafBed']);
  expect(things([], 'treehouse')).not.toContain('treehouseBed');
  expect(things(['treehouseBed'], 'treehouse')).toContain('treehouseBed');
  expect(things([]).length).toBe(Object.keys(FURNITURE).length - SPECIALS.length - THEMED.size - BOOKS.length);
});

test('she can walk to everything on both floors, and never through things or walls', () => {
  const site = new StoreSite(store), at = (p: Vec3) => p.map((v) => Math.round(v * 10)).join(), begin: Vec3 = [site.start.at[0], 0, site.start.at[1]], seen = new Map([[at(begin), begin]]), todo = [begin], wrong: string[] = [];
  while (todo.length) {
    const p = todo.pop()!;
    for (const [dx, dz] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) {
      const q = site.step(p, [p[0] + dx, p[2] + dz]);
      if (Math.abs(q[1] - p[1]) > 0.3 || !(plan.rooms.some((r) => r.x[0] < q[0] && q[0] < r.x[1] && r.z[0] < q[2] && q[2] < r.z[1]) || plan.doorways.some((o) => !o.rail && o.x[0] <= q[0] && q[0] <= o.x[1] && o.z[0] < q[2] && q[2] < o.z[1]))) wrong.push(`${p} to ${q}`);
      if (!seen.has(at(q))) { seen.set(at(q), q); todo.push(q); }
    }
  }
  expect(wrong).toEqual([]);
  const near = ([x, y, z]: Vec3) => Math.min(...[...seen.values()].filter((p) => Math.abs(p[1] - y) < 0.6).map((p) => Math.hypot(p[0] - x, p[2] - z)));
  for (const w of store.wares) { const [wide, , deep] = FURNITURE[w.id].size; expect(near(w.at), w.id).toBeLessThan(Math.hypot(wide, deep) / 2 + 0.6); }
  expect(near(plan.exit.at)).toBeLessThan(0.6);
  // Leo has a spot of his own.
  expect(near([store.keeper.at[0], 0, store.keeper.at[1]])).toBeGreaterThan(0.5);
});

test('everything can be pointed at, and only on the floor she is on', () => {
  const site = new StoreSite(store), wrong: string[] = [];
  for (const w of store.wares) {
    const up = w.at[1] >= UP, [, high] = FURNITURE[w.id].size, middle: Vec3 = [w.at[0], w.at[1] + high / 2, w.at[2]];
    const from: Vec3[] = [];
    for (let x = -5.5; x <= 3.5; x += 0.5) for (let z = -3.5; z <= 3.5; z += 0.5) from.push([x, up ? UP : 0, z]);
    if (!from.some((f) => { const v = looking(f, middle); return site.target(v, ahead(v))?.is === w.id; })) wrong.push(`${w.id} can't be clicked`);
    // From the other floor there is a floor in between.
    for (const f of from) { const v = looking([f[0], up ? 0 : UP, f[2]], middle), hit = site.target(v, ahead(v))?.is; if (hit === w.id) wrong.push(`${w.id} through the floor, from ${f}`); }
  }
  expect(wrong).toEqual([]);
});

test('a click takes her up the stairs and down again', () => {
  const site = new StoreSite(store), you = new Player(site);
  const walk = (to: [number, number][]) => { you.walkTo(...to); for (let i = 0; i < 1500; i++) you.step(1 / 60, { forward: 0, side: 0, turn: 0, run: false, edge: 0 }, true); };
  walk([...plan.ways.up, [-1, 2]]);
  expect([you.standsAt, ...you.view.pos.filter((_, i) => i !== 1).map(Math.round)]).toEqual([UP, -1, 2]);
  walk([...plan.ways.up].reverse().concat([[...plan.ways.down[0]], [-1, 2]]));
  expect([you.standsAt, ...you.view.pos.filter((_, i) => i !== 1).map(Math.round)]).toEqual([0, -1, 2]);
  // From the bottom, a click on the stairs goes up.
  const v = looking([5.25, 0, 3], [5.25, 0.6, 0.6]);
  expect(site.path(v, ahead(v))?.at(-1)?.[1]).toBeLessThan(-2.5);
});

test('pointing down upstairs never reaches the floor below, in the store or in her house', () => {
  const wrong: string[] = [];
  const places: [string, HouseSite, Vec3[], number][] = [['store', new StoreSite(store).house, [[-1, UP, 1], [2, UP, 1]], UP], ['house', new HouseSite(house, null), [[-4, 3, 1], [3.5, 3, 1]], 3]];
  for (const [name, site, spots, up] of places) for (const [x, y, z] of spots) for (let yaw = 0; yaw < 6.3; yaw += 0.35) for (let pitch = -1.3; pitch < -0.35; pitch += 0.1) {
    const v = eye(x, y, z, yaw, pitch), { spot } = site.aim('beanbag' as FurnitureId, 0, v, ahead(v)), hit = site.hit(v, ahead(v));
    if ('at' in spot && !('on' in spot) && spot.at[1] < up) wrong.push(`${name}: lands at ${spot.at}`);
    if (hit && typeof hit !== 'string' && site.matrix(hit)[13] < up - 0.1) wrong.push(`${name}: clicks ${hit.kind}`);
  }
  expect(wrong).toEqual([]);
});

// ---------- playing ----------
const read = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(`happy-town.${k}`) ?? 'null'), key);
async function visit(page: Page, start: string, saved: Record<string, unknown>): Promise<string[]> {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.addInitScript((all) => { if (!localStorage.getItem('happy-town.look')) for (const [k, v] of Object.entries(all)) localStorage.setItem(`happy-town.${k}`, JSON.stringify(v)); }, { look: {}, ...saved });
  await page.goto(`/?start=${start}`);
  return problems;
}

test('buys the aquarium, and puts two of them in her house', async ({ page }) => {
  const problems = await visit(page, 'shop-furniture', { purse: { money: 200, owned: [] } });
  await page.getByRole('button', { name: 'Keep shopping' }).click();
  await expect(page.getByRole('status')).toHaveText(store.keeper.says.hello);
  await page.mouse.click(640, 313);
  const card = page.getByRole('dialog', { name: 'Giant aquarium' }), picture = card.locator('.thing img');
  await expect(picture).toHaveAttribute('src', /^data:image/);
  // She can see it in other colors first.
  const plain = await picture.getAttribute('src');
  await card.locator('.swatches button').nth(3).click();
  await expect(picture).not.toHaveAttribute('src', plain!);
  await card.getByRole('button', { name: 'Buy it for $180' }).click();
  await expect(card.getByText('It’s yours!')).toContainText(STORE_TAB);
  await expect(card.getByRole('button', { name: /^Buy|Put it on/ })).toHaveCount(0);
  await card.getByRole('button', { name: 'Keep looking' }).click();
  await expect(page.getByRole('status')).toHaveText(store.keeper.says.bought[0]);
  expect(await read(page, 'purse')).toEqual({ money: 20, owned: ['giantAquarium'] });

  await page.goto('/?start=home');
  await page.getByRole('button', { name: 'Start decorating' }).click();
  const picker = page.locator('#picker');
  for (const x of [460, 820]) {
    await page.keyboard.press('e');
    await picker.getByRole('button', { name: STORE_TAB, exact: true }).click();
    await expect(picker.getByRole('button', { name: 'Leaf bed', exact: true })).toHaveCount(0);
    await picker.getByRole('button', { name: 'Giant aquarium', exact: true }).click();
    await page.mouse.click(x, 480);
  }
  await expect.poll(async () => (await read(page, 'house'))?.items.filter((i: { kind: string }) => i.kind === 'giantAquarium').length).toBe(2);
  expect(problems).toEqual([]);
});

test('Leo shows everything, and only talks to her downstairs', async ({ page }) => {
  const problems = await visit(page, 'shop-furniture', { purse: { money: 30, owned: ['mossRug'] } });
  await page.getByRole('button', { name: 'Keep shopping' }).click();
  const talk = page.getByRole('button', { name: `Talk to ${store.keeper.name}` });
  await talk.click();
  await page.getByRole('button', { name: 'Show me everything!' }).click();
  const all = page.getByRole('dialog', { name: /^Everything/ });
  await expect(all.locator('img')).toHaveCount(SPECIALS.length);
  await expect(all.getByRole('button', { name: /^Moss rug/ })).toContainText('Yours');
  await all.getByRole('button', { name: /^Treehouse bed/ }).click();
  await expect(page.getByRole('dialog', { name: 'Treehouse bed' }).getByText('You need $170 more.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(talk).toBeVisible();
  // To the stairs with the keyboard: right along the front, and then up.
  await page.keyboard.down('d');
  await page.waitForTimeout(3500);
  await page.keyboard.up('d');
  await page.keyboard.down('w');
  await expect(talk).toBeHidden({ timeout: 8000 });
  await page.keyboard.up('w');
  expect(problems).toEqual([]);
});

test('goes out to the street and in again', async ({ page }) => {
  const problems = await visit(page, 'shop-furniture', { purse: { money: 0, owned: [] } });
  await page.getByRole('button', { name: 'Keep shopping' }).click();
  await page.getByRole('button', { name: 'Back to town' }).click();
  await page.getByRole('button', { name: 'Go in' }).click();
  await expect(page.getByRole('status')).toHaveText(store.keeper.says.again);
  expect(problems).toEqual([]);
});

test('a save with furniture she never bought still works', async ({ page }) => {
  const item = (id: number, kind: string) => ({ id, kind, spot: { at: [-3, 0, 1] }, rot: 0 });
  const problems = await visit(page, 'home', { purse: { money: 0, owned: ['leafBed', 'spaceship'] }, house: { items: [item(1, 'leafBed'), item(2, 'treehouseBed'), item(3, 'beanbag')], papers: {} } });
  await page.getByRole('button', { name: 'Start decorating' }).click();
  await page.keyboard.press('e');
  const picker = page.locator('#picker');
  await picker.getByRole('button', { name: 'Pets', exact: true }).click();
  await picker.getByRole('button', { name: 'Pet bed', exact: true }).click();
  await page.mouse.click(640, 500);
  await expect.poll(async () => (await read(page, 'house')).items.map((i: { kind: string }) => i.kind)).toContain('petBed');
  const kinds = (await read(page, 'house')).items.map((i: { kind: string }) => i.kind);
  expect(kinds).toEqual(expect.arrayContaining(['leafBed', 'beanbag']));
  expect(kinds).not.toContain('treehouseBed');
  expect(problems).toEqual([]);
});
