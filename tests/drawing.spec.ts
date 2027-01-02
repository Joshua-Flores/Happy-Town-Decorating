import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { FIRST_LOOK } from '../src/data/looks';
import { cityfolk } from '../src/data/cityfolk';
import { townsfolk } from '../src/data/townsfolk';
import { MeshBuilder } from '../src/engine/meshBuilder';
import { Beat } from '../src/engine/pace';
import { avatarParts } from '../src/models/avatar';
import { CITY_MODELS } from '../src/models/city';
import { DECORATION_MODELS } from '../src/models/decorations';
import { FURNITURE_MODELS } from '../src/models/furniture';
import { PEOPLE } from '../src/models/people';
import { TOWN_MODELS } from '../src/models/town';
import { ZOO_THINGS } from '../src/models/zooThings';

// ---------- without a browser ----------
test('no screen draws more often than 30 times a second, and none draws less', () => {
  const { most, menus } = CONFIG.frames, seconds = 20;
  const drawn = (screen: number, limit: number, early = 2, wobble = 0) => { const beat = new Beat(early); let n = 0; for (let i = 1; i <= screen * seconds; i++) if (beat.ready(5000 + (i * 1000) / screen + (i % 3) * wobble, limit)) n++; return n / seconds; };
  expect(Math.max(most, menus)).toBe(30);
  expect(drawn(60, most, 2, 0.6)).toBeCloseTo(30, 0); // some browsers round the time
  for (const screen of [59.94, 60, 75, 90, 120, 144, 165, 240]) for (const limit of [most, menus]) { expect(drawn(screen, limit), `${screen}`).toBeLessThanOrEqual(30.5); expect(drawn(screen, limit), `${screen}`).toBeGreaterThan(28.5); }
  expect(drawn(30, most)).toBe(30); // saving power
});

test('things that are far away have fewer triangles, and are the same size', () => {
  // Made one at a time, because all of them together don't fit in memory.
  const made = (draw: (g: MeshBuilder) => void) => (): MeshBuilder => { const g = new MeshBuilder(); draw(g); return g; }, all: [string, () => MeshBuilder][] = [];
  for (const [id, { build }] of [...Object.entries(TOWN_MODELS), ...Object.entries(CITY_MODELS)]) all.push([id, made(build)]);
  for (const [id, draw] of Object.entries(ZOO_THINGS)) all.push([id, made(draw)]);
  for (const [id, draw] of Object.entries(FURNITURE_MODELS)) all.push([id, made((g) => draw(g, undefined))]);
  for (const [id, make] of Object.entries(DECORATION_MODELS)) all.push([id, make]);
  for (const [id, make] of Object.entries(PEOPLE)) all.push([id, () => make('happy')]);
  for (const { id, look, grown } of [...townsfolk, ...cityfolk, { id: 'you', look: FIRST_LOOK, grown: false }]) for (let i = 0; i < 5; i++) all.push([`${id} ${i}`, () => { const { trunk, legs, arms } = avatarParts(look, grown); return [trunk, ...legs, ...arms][i]; }]);
  const box = (data: Float32Array) => { const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < data.length; i += MeshBuilder.STRIDE) for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], data[i + k]); high[k] = Math.max(high[k], data[i + k]); } return [0, 1, 2].map((k) => [low[k], high[k]]); };
  const bad: string[] = []; let near = 0, far = 0;
  for (const [id, make] of all) {
    const g = make(), a = box(g.data), b = box(g.far), size = Math.max(...a.map(([low, high]) => high - low)), off = Math.max(...a.flatMap(([low, high], k) => [Math.abs(low - b[k][0]), Math.abs(high - b[k][1])])) / size;
    if (!(off < 0.08)) bad.push(`${id} is off by ${off.toFixed(3)}`);
    near += g.data.length; far += g.far.length;
  }
  expect(bad).toEqual([]);
  expect(far / near).toBeLessThan(0.7);
});

// ---------- in the game ----------
const perSecond = async (page: Page): Promise<number> => { await page.waitForTimeout(1200); return parseInt(await page.locator('#look span').first().innerText(), 10); }; // counted every half second

test('the game never draws more than 30 frames a second, not while you play and not in menus', async ({ page }) => {
  test.setTimeout(30_000);
  const { most, menus } = CONFIG.frames, press = (name: string) => page.getByRole('button', { name }).press('Enter'); // the counter covers some of them
  await page.goto('/?look');
  await expect(page.locator('#maker img').first()).toBeVisible();
  await expect.poll(() => perSecond(page)).toBeLessThanOrEqual(menus + 2); // once the pictures are done
  await press("That's me!");
  await press('Start exploring');
  await expect.poll(() => perSecond(page)).toBeGreaterThan(most - 6);
  for (let i = 0; i < 3; i++) expect(await perSecond(page)).toBeLessThanOrEqual(most + 2);
  await press('Menu');
  await expect.poll(() => perSecond(page)).toBeLessThanOrEqual(menus + 2);
});
