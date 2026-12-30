import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { FURNITURE, type FurnitureId } from '../src/data/furniture';
import { hers, PICKER } from '../src/data/picker';
import { office } from '../src/data/office';
import { canPlace } from '../src/data/specials';
import { nextTheme, THEMED, THEMES } from '../src/data/themes';
import { town } from '../src/data/town';
import type { Vec3 } from '../src/engine/math';
import type { View } from '../src/engine/renderer';
import { ray } from '../src/game/aiming';
import { BossWalk } from '../src/game/boss';
import { OfficeSite } from '../src/game/officeSite';
import { score } from '../src/game/scoring';

const EYE = CONFIG.eye, nothing = { items: [], papers: null, art: {} };
const eye = ([x, , z]: Vec3, yaw: number, pitch: number): View => ({ pos: [x, EYE, z], yaw, pitch, fov: 1.15 });
const ahead = (v: View): Vec3 => ray(v, 1, 1, 2, 2);

// ---------- the rules, without a browser ----------
test('every theme can be finished with its own things, and none of them can go in her house', () => {
  const all = THEMES.flatMap((t) => t.things.map(([id]) => id));
  expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([]);
  expect(all.filter((id) => canPlace(id, []))).toEqual([]);
  expect(hers(PICKER.flatMap((t) => t.groups), all).flatMap((g) => g.things).filter((id) => THEMED.has(id))).toEqual([]);
  for (const t of THEMES) {
    const ids = t.things.map(([id]) => id), placed = t.wishes.flatMap((w) => Array<FurnitureId>(w.count).fill(w.kinds[0]));
    expect(t.wishes.flatMap((w) => w.kinds).filter((k) => !ids.includes(k))).toEqual([]);
    expect(score(t, []).happy).toBe(0);
    const almost = score(t, placed), extras = almost.tasks.at(-1)!.need;
    expect(almost.happy).toBeLessThan(CONFIG.happiness.done);
    const spare = ids.filter((id) => !t.wishes.some((w) => w.kinds.includes(id)));
    expect(spare.length).toBeGreaterThanOrEqual(extras);
    expect(score(t, [...placed, ...spare.slice(0, extras)])).toMatchObject({ happy: CONFIG.happiness.done, granted: t.wishes.length });
  }
  expect(nextTheme(null)).toBe(THEMES[0]);
  expect(nextTheme(THEMES[0].id)).toBe(THEMES[1]);
  expect(nextTheme(THEMES.at(-1)!.id)).toBe(THEMES[0]);
  expect(town.places.filter((p) => p.leads.to === 'office')).toHaveLength(1);
});

/** Everywhere she can get to from the front door. */
function floor(site: OfficeSite): Vec3[] {
  const at = (p: Vec3) => `${Math.round(p[0] * 10)},${Math.round(p[2] * 10)}`, begin: Vec3 = [site.house.start.at[0], 0, site.house.start.at[1]], seen = new Map([[at(begin), begin]]), todo = [begin];
  while (todo.length) { const p = todo.pop()!; for (const [dx, dz] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) { const q = site.step(p, [p[0] + dx, p[2] + dz]); if (!seen.has(at(q))) { seen.set(at(q), q); todo.push(q); } } }
  return [...seen.values()];
}
test('she can walk to both offices, the photos and the door, and so can the boss', () => {
  const site = new OfficeSite(office, nothing), all = floor(site), near = (x: number, z: number) => Math.min(...all.map((p) => Math.hypot(p[0] - x, p[2] - z)));
  const { at } = office.boss;
  for (const [x, z] of [at.first, at.his, at.hers, office.photo.you, office.photo.boss, office.photo.panda, [0, 1.4], [office.plan.exit.at[0], office.plan.exit.at[2] - 0.6]]) expect(near(x, z), `${x},${z}`).toBeLessThan(0.15);
  expect(all.filter((p) => !site.canStand(p))).toEqual([]);
  // He finds his way between all of his places.
  for (const from of Object.values(at)) for (const to of Object.values(at)) {
    const walk = new BossWalk([...from]);
    walk.walkTo(site.wayAround([from[0], 0, from[1]], [to[0], 0, to[1]]));
    for (let i = 0; i < 1200 && walk.walking; i++) { walk.step(1 / 60, [0, 20]); expect(site.canStand([walk.at[0], 0, walk.at[1]]), `${from} to ${to}: ${walk.at}`).toBe(true); }
    expect(Math.hypot(walk.at[0] - to[0], walk.at[1] - to[1]), `${from} to ${to}`).toBeLessThan(0.3);
  }
});

test('she never walks through the boss', () => {
  const site = new OfficeSite(office, nothing);
  site.boss = [0, 2];
  let at: Vec3 = [0.05, 0, 5];
  for (let i = 0; i < 300; i++) { at = site.step(at, [at[0], at[2] - 0.03]); expect(Math.hypot(at[0], at[2] - 2)).toBeGreaterThan(CONFIG.office.boss.apart - 0.01); }
});

test('things can only go in her own office, from anywhere in it', () => {
  const site = new OfficeSite(office, nothing), { x, z } = site.mine, wrong: string[] = [];
  for (const kind of ['clamChair', 'jellyLight', 'porthole', 'seashell'] as FurnitureId[]) for (const spot of [[3.3, 0, 0.1], [1, 0, -4], [5.8, 0, -1]] as Vec3[]) for (let yaw = 0; yaw < 6.28; yaw += 0.2) for (const pitch of [-0.9, -0.4, -0.1, 0.1, 0.5]) {
    const v = eye(spot, yaw, pitch), { spot: to } = site.aim(kind, 0, v, ahead(v));
    if (!('at' in to) || 'on' in to || to.at[0] < x[0] - 0.01 || to.at[0] > x[1] + 0.01 || to.at[2] < z[0] - 0.01 || to.at[2] > z[1] + 0.01) wrong.push(`${kind} ${JSON.stringify(to)}`);
  }
  expect(wrong).toEqual([]);
  // The boss's own things stay where they are.
  const v = eye([-3.6, 0, -2.2], 0, -0.45), what = site.hit(v, ahead(v));
  expect(typeof what === 'object' && what !== null).toBe(false);
});

test('a new theme empties only her room', () => {
  const site = new OfficeSite(office, { items: [{ id: 1, kind: 'clamChair', spot: { at: [3, 0, -3] }, rot: 0 }], papers: { wall: 'deepSea', floor: 'seaFloor' }, art: { 1: 'x', 7: 'gone' } });
  expect([...site.placed].sort()).toEqual(['clamChair', 'deepSea', 'seaFloor']);
  expect(site.kept.art).toEqual({ 1: 'x' });
  const others = site.items.length - 1;
  site.clearOut();
  expect(site.items).toHaveLength(others);
  expect(site.placed).toEqual([]);
  expect(FURNITURE[site.papers.hers.wall].zone).toBe('wallpaper');
});

// ---------- playing it ----------
async function visit(page: Page, saved: unknown): Promise<string[]> {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.addInitScript((saved) => { if (localStorage.getItem('happy-town.look')) return; localStorage.setItem('happy-town.look', '{}'); if (saved) localStorage.setItem('happy-town.office', saved); }, saved ? JSON.stringify(saved) : '');
  await page.goto('/?start=office');
  await page.locator('button.go').click();
  return problems;
}
const kept = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('happy-town.office')!));
const said = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
/** An office with everything on the first list, except for one last thing. */
const at = (id: number, kind: string, x: number, y: number, z: number) => ({ id, kind, spot: { at: [x, y, z] }, rot: 0 });
const nearly = { name: 'Mia', theme: 'sea', paid: false, papers: { wall: 'deepSea', floor: 'seaFloor' }, art: {}, photos: [], items: [at(1, 'clamChair', 2, 0, -4.4), at(2, 'jellyLight', 2.2, 2.9, -4), at(3, 'jellyLight', 4.6, 2.9, -4), at(4, 'bigCoral', 1, 0, -4.8), at(5, 'bigCoral', 5.9, 0, -4.6), at(6, 'bigCoral', 5, 0, -4.9), at(7, 'treasure', 3.2, 0, -4.8), at(8, 'seashell', 4, 0, -4.8)] };
/** From the front door into her own office, by clicking on the floor. */
async function walkIn(page: Page, door: 'hers' | 'his' = 'hers'): Promise<void> {
  const { start } = office.plan, click = async (from: [number, number], [x, z]: [number, number]) => {
    const { pitch } = start, dx = x - from[0], ahead = from[1] - z, y = -EYE, deep = ahead * Math.cos(pitch) + y * Math.sin(pitch), up = y * Math.cos(pitch) - ahead * Math.sin(pitch), k = 360 / Math.tan(1.15 / 2) / deep;
    await page.mouse.click(640 + dx * k, 360 - up * k);
  };
  await click(start.at, [0, 3.6]);
  await page.waitForTimeout(2500);
  await click([0, 3.6], [door === 'hers' ? 3.3 : -3.3, 0.25]);
  await expect(door === 'hers' ? page.locator('#housetray') : page.getByRole('button', { name: 'Talk to Mr. Glitz' })).toBeVisible();
  await page.waitForTimeout(500);
}

test('the boss gives her an office with her name on it, and a theme', async ({ page }) => {
  const problems = await visit(page, null);
  await page.keyboard.down('w');
  await expect(said(page, 'Talk to Mr. Glitz')).toBeVisible();
  await page.keyboard.up('w');
  await page.keyboard.press('e');
  await said(page, 'My own office? Yes, please!').click();
  await page.getByRole('textbox').fill('  Mia  ');
  await expect(page.locator('#doorname p')).toHaveText('Mia’s office');
  await page.getByRole('textbox').press('Enter');
  await said(page, 'I’ll do it!').click();
  await expect(page.locator('#list')).toContainText('Under the Sea');
  await expect(page.locator('#housetray')).toHaveCount(0); // only in her own office
  expect(await kept(page)).toMatchObject({ name: 'Mia', theme: 'sea', paid: false, items: [] });
  expect(problems).toEqual([]);
});

test('she finishes her office, and gets paid for it once', async ({ page }) => {
  const problems = await visit(page, nearly);
  await walkIn(page);
  await expect(page.locator('#housetray button')).toHaveCount(THEMES[0].things.length);
  await page.locator('#housetray').getByRole('button', { name: FURNITURE.shellRug.name, exact: true }).click();
  await page.mouse.click(640, 520);
  await page.keyboard.press('Escape');
  await said(page, 'Take the photo').click();
  await expect(page.getByText('You earned $150.')).toBeVisible();
  await said(page, 'Keep decorating').click();
  await said(page, 'Take the photo').click();
  await expect(page.getByText('You already got paid for this office.')).toBeVisible();
  await said(page, 'Keep decorating').click();
  const before = await kept(page);
  expect(before).toMatchObject({ paid: true });
  expect(before.photos).toHaveLength(1);
  // It is all still there the next time.
  await page.reload();
  await page.locator('button.go').click();
  await expect(page.locator('#list')).toContainText('Under the Sea');
  expect((await kept(page)).items).toHaveLength(9);
  expect(problems).toEqual([]);
});

test('a new theme clears the room and keeps the photo', async ({ page }) => {
  const photo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const problems = await visit(page, { ...nearly, paid: true, photos: [photo] });
  await walkIn(page, 'his');
  await said(page, 'Talk to Mr. Glitz').click();
  await said(page, 'A new theme, please!').click();
  await said(page, 'I’ll do it!').click();
  await expect(page.locator('#list')).toContainText('Art Studio');
  expect(await kept(page)).toMatchObject({ name: 'Mia', theme: 'art', paid: false, items: [], art: {}, photos: [photo] });
  expect(problems).toEqual([]);
});

test('the front door leads to town and back in', async ({ page }) => {
  const problems = await visit(page, nearly);
  await said(page, 'Back to town').click();
  await expect(page.locator('#list')).toBeHidden();
  await said(page, 'Go in').click();
  await expect(page.locator('#list')).toContainText('Under the Sea');
  expect(problems).toEqual([]);
});

test('she can draw a picture and hang it up', async ({ page }) => {
  const problems = await visit(page, { ...nearly, theme: 'art', papers: null, items: [] });
  await walkIn(page);
  await page.locator('#housetray').getByRole('button', { name: FURNITURE.myArt.name, exact: true }).click();
  await page.mouse.click(640, 300);
  await page.keyboard.press('Escape');
  await page.mouse.click(640, 300);
  await said(page, 'Draw').click();
  const paper = page.locator('#draw canvas'), box = (await paper.boundingBox())!;
  await page.mouse.move(box.x + 100, box.y + 100); await page.mouse.down(); await page.mouse.move(box.x + 300, box.y + 250, { steps: 8 }); await page.mouse.up();
  await said(page, 'Hang it up!').click();
  await expect(page.locator('#draw')).toHaveCount(0);
  const { items, art } = await kept(page);
  expect(items).toHaveLength(1);
  expect(art[items[0].id]).toMatch(/^data:image\/jpeg;base64,/);
  expect(problems).toEqual([]);
});

test('a broken or strange save never stops the office', async ({ page }) => {
  const problems = await visit(page, { name: 42, theme: 'moon', photos: ['https://example.com/x.png'], items: 'no', art: 3 });
  await expect(said(page, 'Back to town')).toBeVisible();
  expect(problems).toEqual([]);
});
