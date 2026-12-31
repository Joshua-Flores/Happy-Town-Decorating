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
test('no screen draws more often than the limit, and an ordinary one never misses a frame', () => {
  const { most, menus } = CONFIG.frames, seconds = 20;
  const drawn = (screen: number, limit: number, early = 2, wobble = 0) => { const beat = new Beat(early); let n = 0; for (let i = 1; i <= screen * seconds; i++) if (beat.ready(5000 + (i * 1000) / screen + (i % 3) * wobble, limit)) n++; return n / seconds; };
  expect(drawn(60, most)).toBe(60);
  expect(drawn(60, most, 2, 0.6)).toBe(60); // some browsers round the time
  expect(drawn(59.94, most)).toBeCloseTo(59.94, 0);
  for (const screen of [75, 90, 120, 144, 165]) { expect(drawn(screen, most), `${screen}`).toBeLessThanOrEqual(61); expect(drawn(screen, most), `${screen}`).toBeGreaterThan(54); }
  for (const screen of [60, 90, 120]) expect(drawn(screen, menus), `${screen}`).toBeCloseTo(30, 0);
  expect(drawn(30, most)).toBe(30); // saving power
});

test('things that are far away have fewer triangles, and are the same size', () => {
  const made = (draw: (g: MeshBuilder) => void) => { const g = new MeshBuilder(); draw(g); return g; }, all: [string, MeshBuilder][] = [];
  for (const [id, { build }] of [...Object.entries(TOWN_MODELS), ...Object.entries(CITY_MODELS)]) all.push([id, made(build)]);
  for (const [id, draw] of Object.entries(ZOO_THINGS)) all.push([id, made(draw)]);
  for (const [id, draw] of Object.entries(FURNITURE_MODELS)) all.push([id, made((g) => draw(g, undefined))]);
  for (const [id, make] of Object.entries(DECORATION_MODELS)) all.push([id, make()]);
  for (const [id, make] of Object.entries(PEOPLE)) all.push([id, make('happy')]);
  for (const { id, look, grown } of [...townsfolk, ...cityfolk, { id: 'you', look: FIRST_LOOK, grown: false }]) { const { trunk, legs, arms } = avatarParts(look, grown); [trunk, ...legs, ...arms].forEach((g, i) => all.push([`${id} ${i}`, g])); }
  const box = (data: number[]) => [0, 1, 2].map((k) => { let low = Infinity, high = -Infinity; for (let i = k; i < data.length; i += MeshBuilder.STRIDE) { low = Math.min(low, data[i]); high = Math.max(high, data[i]); } return [low, high]; });
  let near = 0, far = 0;
  for (const [id, g] of all) {
    const a = box(g.data), b = box(g.far), size = Math.max(...a.map(([low, high]) => high - low));
    a.forEach(([low, high], k) => { expect(Math.abs(low - b[k][0]) / size, id).toBeLessThan(0.08); expect(Math.abs(high - b[k][1]) / size, id).toBeLessThan(0.08); });
    near += g.data.length; far += g.far.length;
  }
  expect(far / near).toBeLessThan(0.7);
});

// ---------- in the game ----------
const perSecond = async (page: Page): Promise<number> => { await page.waitForTimeout(1200); return parseInt(await page.locator('#look span').innerText(), 10); }; // counted every half second

test('menus and the character maker draw half as often as the game', async ({ page }) => {
  test.setTimeout(30_000);
  const { most, menus } = CONFIG.frames, press = (name: string) => page.getByRole('button', { name }).press('Enter'); // the counter covers some of them
  await page.goto('/?look');
  await expect(page.locator('#maker img').first()).toBeVisible();
  await expect.poll(() => perSecond(page)).toBeLessThanOrEqual(menus + 2); // once the pictures are done
  await press("That's me!");
  await press('Start exploring');
  await expect.poll(() => perSecond(page)).toBeGreaterThan(menus + 5);
  expect(await perSecond(page)).toBeLessThanOrEqual(most + 2);
  await press('Menu');
  await expect.poll(() => perSecond(page)).toBeLessThanOrEqual(menus + 2);
});
