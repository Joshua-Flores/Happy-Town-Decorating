import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { FURNITURE, type FurnitureId } from '../src/data/furniture';
import { house } from '../src/data/house';
import { PICKER } from '../src/data/picker';
import type { Vec3 } from '../src/engine/math';
import type { View } from '../src/engine/renderer';
import { Day } from '../src/game/day';
import { HouseSite } from '../src/game/houseSite';
import { Panda } from '../src/game/panda';
import { Sleep, SLEEP_STEPS } from '../src/game/sleep';
import { visitGate } from './visit';

// ---------- without a browser ----------
const DT = 1 / 30, stands: View = { pos: [-3.4, 4.35, 0.2], yaw: 0.15, pitch: -0.25, fov: 1.15 };
const bedroom = () => { const site = new HouseSite(house, null), bed = site.items.find((i) => i.kind === 'bed')!; return { site, bed }; };

test('a night takes 10 seconds, and then she stands where she stood before', () => {
  const { site, bed } = bedroom(), pillow = site.pillow(bed)!, sleep = new Sleep(stands, pillow), steps: string[] = ['down'];
  let t = 0;
  while (sleep.step && t < 20) { t += DT; if (sleep.pass(DT) && sleep.step) { steps.push(sleep.step); if (sleep.step === 'night') expect(sleep.view(false).pos).toEqual(pillow.pos); } }
  expect(t).toBeCloseTo(10, 0);
  expect(steps).toEqual(SLEEP_STEPS);
  expect(sleep.view(false)).toEqual(stands);
});

test('it is only morning after the night, and she can wake up early', () => {
  const { site, bed } = bedroom(), sleep = new Sleep(stands, site.pillow(bed)!);
  sleep.pass(0.5);
  expect([sleep.isMorning, sleep.wake(), sleep.step, sleep.isMorning, sleep.dark]).toEqual([false, true, 'open', true, 0]);
  expect(sleep.wake()).toBe(false);
});

test('she can sleep in every bed, and in nothing else', () => {
  const beds: FurnitureId[] = [...PICKER.flatMap((t) => t.groups).find((g) => g.name === 'Beds')!.things, 'leafBed', 'treehouseBed'];
  expect((Object.keys(FURNITURE) as FurnitureId[]).filter((k) => FURNITURE[k].pillows).sort()).toEqual([...beds].sort());
  for (const kind of beds) for (const [x, y, z] of FURNITURE[kind].pillows!) {
    const { size: [w, , d], top } = FURNITURE[kind];
    expect(Math.abs(x), kind).toBeLessThan(w / 2);
    expect(z, kind).toBeLessThan(0); // at the head of the bed
    expect(z, kind).toBeGreaterThan(-d / 2 + 0.2);
    if (top) expect(y, kind).toBeGreaterThan(top[0] + 0.15);
  }
});

test('with a teddy on one pillow, she takes the other one', () => {
  for (const side of [-1, 1]) {
    const { site, bed } = bedroom(), [x] = (bed.spot as { at: Vec3 }).at;
    site.items.push({ id: 99, kind: 'teddy', spot: { on: bed.id, at: [side * 0.3, 0.56, -0.5] }, rot: 0, born: -9 });
    expect(Math.sign(site.pillow(bed)!.pos[0] - x)).toBe(-side);
  }
});

test('the morning lasts 10 minutes, and turns into evening little by little', () => {
  const day = new Day();
  expect(day.morning).toBe(0);
  day.begin();
  expect(day.morning).toBe(1);
  let t = 0, was = 1, biggest = 0;
  for (; day.morning > 0 && t < 1000; t += DT) { day.step(DT); biggest = Math.max(biggest, was - day.morning); expect(day.morning).toBeLessThanOrEqual(was); was = day.morning; if (t < 440) expect(day.morning).toBe(1); }
  expect(t).toBeCloseTo(600, 0);
  expect(biggest).toBeLessThan(0.001);
});

test('the panda sleeps in its own bed, and in the morning it comes all the way back to her', () => {
  const { site } = bedroom(), panda = new Panda(), her = { at: [-3.4, 3, 0.2] as Vec3, yaw: 0.15, inside: true };
  panda.join(her, site);
  panda.sleep();
  for (let t = 0; t < CONFIG.sleep.steps.night * CONFIG.sleep.panda; t += DT) panda.step(DT, her, site, site);
  const bed = site.items.find((i) => i.kind === 'pandaBed')!, [x, , z] = (bed.spot as { at: Vec3 }).at;
  expect(panda.asleep).toBe(true);
  expect(Math.hypot(panda.at[0] - x, panda.at[2] - z)).toBeLessThan(0.5);
  panda.wake(true);
  panda.comeTo(her.at);
  for (let t = 0; t < 14; t += DT) panda.step(DT, her, site, site);
  expect(panda.at[1]).toBeCloseTo(3, 1);
  expect(Math.hypot(panda.at[0] - her.at[0], panda.at[2] - her.at[2])).toBeLessThan(3.2);
});

// ---------- in the browser ----------
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** The game itself, for what can't be seen in the page. */
const ask = <T>(page: Page, what: string) => page.evaluate((what) => {
  const { provides } = (document.querySelector('#hud') as unknown as { __vue_app__: { _context: { provides: Record<string | symbol, unknown> } } }).__vue_app__._context;
  const game = Object.getOwnPropertySymbols(provides).map((k) => provides[k]).find((v) => (v as { endDrive: unknown })?.endDrive);
  return new Function('g', `return (${what})`)(game) as unknown;
}, what) as Promise<T>;
/** In front of a bed, which she then clicks. */
async function atTheBed(page: Page, home: 'house' | 'penthouse'): Promise<void> {
  await ask(page, `(() => { const h = g.homes.${home}, up = ${home === 'house'}; Object.assign(h.player.view, up ? { pos: [-3.4, 4.35, 0.2], yaw: 0.15, pitch: -0.45 } : { pos: [-7.4, 1.35, 3.9], yaw: 0.15, pitch: -0.45 }); h.player.feet = up ? 3 : 0; })()`);
  const { width, height } = page.viewportSize()!;
  await page.waitForTimeout(200);
  await page.mouse.click(width / 2, height / 2);
  await expect(page.getByRole('group', { name: 'Bed' })).toBeVisible();
}

test('she sleeps in her bed, wakes up in the morning, and it is morning in town but not at the party', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await visitGate(page);
  await page.goto('/?start=home');
  await button(page, 'Start decorating').click();
  await atTheBed(page, 'house');
  const before = await ask<number[]>(page, 'g.homes.house.player.view.pos');
  await button(page, 'Sleep').click();
  await expect(button(page, 'Wake up')).toBeVisible();
  await expect(button(page, 'Menu')).toBeHidden();
  await page.keyboard.down('w'); // she can't walk in her sleep
  await expect(page.getByText('Good morning!')).toBeAttached({ timeout: 30_000 });
  await page.keyboard.up('w');
  await expect(button(page, 'Menu')).toBeVisible();
  (await ask<number[]>(page, 'g.homes.house.player.view.pos')).forEach((v, i) => expect(v).toBeCloseTo(before[i], 1));
  expect(await ask(page, 'g.day.morning')).toBe(1);
  expect(await page.evaluate(() => Number(localStorage.getItem('happy-town.day')))).toBeGreaterThan(560);
  await button(page, 'Back to town').click();
  await expect.poll(() => ask(page, '[g.state.place, g.world.morning]')).toEqual(['town', 1]);
  // It is remembered, and a party is always in the evening.
  await page.goto('/?start=lantern-street');
  await button(page, 'Start exploring').click();
  await expect.poll(() => ask(page, 'g.world.morning')).toBe(1);
  await button(page, 'Talk to Aunt Mei').click();
  await button(page, 'Do you want help decorating?').click();
  await button(page, 'Let’s go in!').click();
  await expect.poll(() => ask(page, '[g.state.place, g.world.morning]')).toEqual(['job', 0]);
  expect(problems).toEqual([]);
});

test('sleeping in the penthouse ends the night in New York, also when she wakes up early', async ({ page }) => {
  await visitGate(page);
  await page.evaluate(() => localStorage.setItem('happy-town.tower', JSON.stringify({ lit: true, on: true })));
  await page.goto('/?start=penthouse');
  await button(page, 'Start decorating').click();
  await expect(button(page, 'Make it day')).toBeVisible();
  await atTheBed(page, 'penthouse');
  await button(page, 'Sleep').click();
  await button(page, 'Wake up').click();
  await expect(button(page, 'Make it night')).toBeVisible({ timeout: 15_000 });
  expect(await ask(page, '[g.night.level, g.day.morning]')).toEqual([0, 1]);
});
