import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { city } from '../src/data/city';
import { solidsOf } from '../src/game/solids';
import type { Steps } from '../src/game/movement'; import { Walker } from '../src/game/walker';
import { Zamboni } from '../src/game/zamboni';
import { around, outOf } from '../src/models/rinkShape';
import { WASHER } from '../src/models/zamboni';
import { visitGate } from './visit';

type Spot = [number, number];
const DT = 1 / 60, c = CONFIG.city.zamboni, home = city.zamboni, far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const { half } = WASHER;
const made = () => { const z = new Zamboni(city.rink, home); z.start(); return z; };
/** Both of its circles are between the boards, or between the gate and its spot. */
const fits = (z: Zamboni): boolean => [1, -1].every((s) => {
  const p: Spot = [z.at[0] + Math.sin(z.facing) * c.body.axle * s, z.at[1] + Math.cos(z.facing) * c.body.axle * s], dx = p[0] - home.at[0], dz = p[1] - home.at[1], sin = Math.sin(home.facing), cos = Math.cos(home.facing), a = dx * sin + dz * cos, b = dx * cos - dz * sin;
  return outOf(city.rink, p).far < -c.body.r + 0.05 || (a > -c.body.axle - 0.3 && a < c.gate.inside + 0.05 && Math.abs(b) < c.gate.wide / 2 - c.body.r + 0.05);
});
/** Clicks here and there until it gets there. */
const go = (z: Zamboni, to: Spot, wrong: string[] = []): number => { let t = 0; z.driveTo(to); while (z.route.length && t < 40) { z.move(DT, null); t += DT; if (!fits(z)) wrong.push(`${z.at} ${z.facing}`); } return t; };
/** Around and around like a real driver, each time closer to the middle, and then a click on every spot that is left. */
function cleanAll(z: Zamboni, wrong: string[] = []): { seconds: number; clicks: number } {
  const { at: [x, y] } = city.rink, edge = around(city.rink);
  let t = go(z, z.entrance, wrong), clicks = 0;
  for (const off of [1.42, 3.9, 6.4, 8.9, 11.4]) for (let k = 0.17, n = 0; k < 1.2 && n < 4000; n++) {
    const [p, q] = edge(k, -off), d: Spot = [x + p - z.at[0], y + q - z.at[1]];
    if (Math.hypot(...d) < 3.2) { k += 0.004; continue; }
    z.move(DT, d); t += DT;
    if (!fits(z)) wrong.push(`${z.at} ${z.facing}`);
  }
  for (; clicks < 40 && z.ice.left; clicks++) t += go(z, z.ice.nearest(z.at)!, wrong);
  return { seconds: t, clicks };
}

test('it starts off the ice, all of the ice can be cleaned, and only parking it again is the end', () => {
  const z = made(), wrong: string[] = [];
  expect([z.step, z.onIce, z.ice.done, z.at]).toEqual(['out', false, 0, home.at]);
  const { seconds, clicks } = cleanAll(z, wrong);
  expect(wrong).toEqual([]);
  expect([z.ice.left, z.ice.done, z.step]).toEqual([0, 100, 'park']);
  // It takes a while, but not forever.
  expect(seconds).toBeGreaterThan(60);
  expect(seconds).toBeLessThan(200);
  expect(clicks).toBeLessThan(15);
  for (let i = 0; i < 300; i++) z.move(DT, null);
  expect(z.step).toBe('park');
  go(z, home.at, wrong);
  for (let i = 0; i < 240; i++) z.move(DT, null);
  expect(wrong).toEqual([]);
  expect(z.step).toBe('paid');
  expect(far(z.at, home.at)).toBeLessThan(0.06);
});

test('parking before the ice is clean is not the end, and what she cleaned stays clean until she is back', () => {
  const z = made();
  go(z, [0, 112]);
  const { left } = z.ice;
  expect([z.step, left < z.ice.total, z.ice.done < 100]).toEqual(['clean', true, true]);
  go(z, home.at);
  for (let i = 0; i < 200; i++) z.move(DT, null);
  expect(z.step).toBe('clean');
  z.rest(); z.start();
  expect([z.step, z.ice.left <= left, z.at]).toEqual(['out', true, home.at]);
  // After the last bit is clean, the next time all of it is dirty again.
  z.ice.left = 0; z.start();
  expect(z.ice.left).toBe(z.ice.total);
});

test('with the keys it goes any way she wants, stays between the boards, and never gets stuck', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, z = made(), wrong: string[] = [];
  let still = 0, from = [...z.at] as Spot, push: Spot = [0, 1];
  for (let i = 0; i < 60 * 240; i++) {
    if (i % 90 === 0) { const away = !z.onIce && push[0] * Math.sin(home.facing) + push[1] * Math.cos(home.facing) < 0.3; /* it can't go that way at its parking spot */ still = far(from, z.at) < 0.4 && !away ? still + 1 : 0; if (still > 4) wrong.push(`stuck at ${z.at}`); from = [...z.at]; const a = random() * Math.PI * 2; push = [Math.sin(a), Math.cos(a)]; }
    z.move(DT, push);
    if (!fits(z)) wrong.push(`${z.at} ${z.facing}`);
  }
  expect(wrong.slice(0, 5)).toEqual([]);
  // In the middle of the ice, every way is possible.
  for (let k = 0; k < 8; k++) { go(z, [0, 112]); const a = (k / 8) * Math.PI * 2, at = [...z.at]; for (let i = 0; i < 150; i++) z.move(DT, [Math.sin(a), Math.cos(a)]); const dx = z.at[0] - at[0], dz = z.at[1] - at[1]; expect((dx * Math.sin(a) + dz * Math.cos(a)) / Math.hypot(dx, dz), `way ${k}`).toBeGreaterThan(0.75); }
});

test('with the keys she finds the gate again, from anywhere near it', () => {
  for (const start of [[20, 108], [10, 104], [22, 116], [27, 110], [16, 102]] as Spot[]) {
    const z = made();
    go(z, start); z.ice.left = 0; z.step = 'park'; z.ice.cells.fill(2);
    let t = 0;
    while (z.step === 'park' && t < 25) { z.move(DT, [home.at[0] - z.at[0], home.at[1] - z.at[1]]); t += DT; }
    expect(z.step, `from ${start}`).toBe('parking');
  }
});

test('driving back a little crooked, she never gets stuck next to the gate', () => {
  const way = (a: number, s: number): Spot => [Math.sin(a) * s, Math.cos(a) * s], stuck: string[] = [];
  for (const dt of [1 / 60, 1 / 30]) for (let more = 0; more < 2.4; more += 0.2) for (const tilt of [-0.3, -0.15, 0, 0.15, 0.3]) {
    const z = made();
    while (z.step === 'out') z.move(dt, way(home.facing, 1));
    for (let t = 0; t < more; t += dt) z.move(dt, way(home.facing, 1));
    z.ice.left = 0; z.ice.cells.fill(2); z.step = 'park';
    for (let t = 0; z.step === 'park' && t < 12; t += dt) z.move(dt, way(home.facing + tilt, -1));
    if (z.step === 'park') stuck.push(`${more.toFixed(1)} s, ${tilt}: ${z.at}`);
  }
  expect(stuck).toEqual([]);
});

test('only what is right under its back gets clean, and the arrow never points at the ice she is cleaning', () => {
  const z = made(), wrong: string[] = [], { square } = c;
  let driven = 0;
  z.driveTo([-10, 112]);
  while (z.route.length) {
    const before = z.ice.cells.slice(), thin = z.move(DT, null).map(String);
    driven++;
    if (z.step === 'clean' && z.target) wrong.push('an arrow');
    z.ice.cells.forEach((v, i) => {
      if (v === before[i]) return;
      const p = z.ice.middle(i), dx = p[0] - z.at[0], dz = p[1] - z.at[1], along = dx * Math.sin(z.facing) + dz * Math.cos(z.facing), across = dx * Math.cos(z.facing) - dz * Math.sin(z.facing);
      if (!thin.includes(String(p)) && (Math.abs(across) > half || along < WASHER.from || along > WASHER.to)) wrong.push(`${along}, ${across}`);
      if (thin.includes(String(p)) && Math.abs(across) > half + square) wrong.push(`thin ${across}`);
    });
  }
  expect(driven).toBeGreaterThan(200);
  expect(wrong).toEqual([]);
  // One stripe is as wide as the machine.
  const { cells, wide } = z.ice, x = Math.floor(wide / 2), stripe = Array.from({ length: z.ice.deep }, (_, r) => cells[r * wide + x]).filter((v) => v === 2).length * square;
  expect(Math.abs(stripe - half * 2)).toBeLessThanOrEqual(square);
});

test('a click cleans the spot she clicked, in the middle and next to the boards', () => {
  const { at: [x, y], half: [a, b] } = city.rink;
  for (const to of [[x, y], [x + 9, y - 6], [x - 4, y - b + 0.4], [x + 6, y + b - 0.4], [x - a + 0.5, y], [x + a - 1, y + 3], [x - a + 5, y - 8.5]] as Spot[]) {
    const z = made();
    go(z, [x + 8, y + 1]); go(z, to);
    const dirty = z.ice.cells.reduce((n, v, i) => n + (v === 1 && far(z.ice.middle(i), to) < 0.45 ? 1 : 0), 0);
    expect(dirty, `at ${to}`).toBe(0);
  }
});

test('nothing stands where it is parked or on its way to the ice', () => {
  const sin = Math.sin(home.facing), cos = Math.cos(home.facing);
  for (const s of solidsOf(city, null)) for (let a = -2.4; a < 2.6; a += 0.2) for (const b of [-1.3, 0, 1.3]) {
    const p: Spot = [home.at[0] + sin * a + cos * b, home.at[1] + cos * a - sin * b], t = s.turn ?? 0, dx = p[0] - s.at[0], dz = p[1] - s.at[1], x = Math.cos(t) * dx - Math.sin(t) * dz, z = Math.sin(t) * dx + Math.cos(t) * dz;
    expect('half' in s ? Math.abs(x) < s.half[0] && Math.abs(z) < s.half[1] : Math.hypot(x, z) < s.r, `${s.at} at ${a}, ${b}`).toBe(false);
  }
});

test('wherever she walks and looks around it, the camera stays out of the parked Zamboni', () => {
  let seed = 5, least = 9, near = 9;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = () => Math.round(random() * 2 - 1), half: Spot = [WASHER.half, -WASHER.from], high = 2, sin = Math.sin(home.facing), cos = Math.cos(home.facing), solids = solidsOf(city, null);
  const room = ([x, y, z]: number[]) => { const dx = x - home.at[0], dz = z - home.at[1]; return Math.max(Math.abs(cos * dx - sin * dz) - half[0], Math.abs(sin * dx + cos * dz) - half[1], y - high); };
  for (let i = 0; i < 100; i++) {
    const w = new Walker(city, solids, CONFIG.city.camera), a = random() * Math.PI * 2;
    w.parked = [{ at: home.at, half, high, turn: home.facing }];
    w.place(w.bump([home.at[0] + Math.cos(a) * 5, home.at[1] + Math.sin(a) * 5]), random() * Math.PI * 2);
    for (let n = 0, steps: Steps = { forward: 0, side: 0, turn: 0, run: false, edge: 0 }; n < 300; n++) {
      if (n % 30 === 0) steps = { forward: pick(), side: pick(), turn: pick(), run: random() > 0.5, edge: 0 };
      w.lookBy((random() - 0.5) * 80, (random() - 0.5) * 40);
      w.step(1 / 30, steps);
      least = Math.min(least, room(w.view(1 / 30).pos)); near = Math.min(near, room([w.at[0], 0, w.at[1]]));
    }
  }
  expect(least).toBeGreaterThan(0);
  expect(near).toBeGreaterThan(CONFIG.city.camera.closest);
});

// ---------- in the browser ----------
const problemsOf = (page: Page): string[] => { const all: string[] = []; page.on('pageerror', (e) => all.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') all.push(m.text()); }); return all; };
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }), purse = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('happy-town.purse')!));
/** Starts in New York with a map, so she can go straight to the rink. */
async function atTheRink(page: Page): Promise<void> {
  await visitGate(page);
  await page.evaluate(() => localStorage.setItem('happy-town.purse', JSON.stringify({ money: 5, owned: ['map'] })));
  await page.goto('/?start=city');
  await button(page, 'Start exploring').click();
  await button(page, 'Map').click();
  await button(page, 'Go to Ice rink').click();
}
/** Drives over all of the ice in one go, the way the tests above do it slowly. */
const cleanNow = (page: Page, left: number) => page.evaluate((n) => {
  const { provides } = (document.querySelector('#hud') as unknown as { __vue_app__: { _context: { provides: Record<string | symbol, unknown> } } }).__vue_app__._context;
  type Game = { city: { zamboni: { ice: { cells: Uint8Array; left: number } } }; endDrive: unknown };
  const { ice } = (Object.getOwnPropertySymbols(provides).map((k) => provides[k]).find((v) => (v as Game)?.endDrive) as Game).city.zamboni;
  let keep = n; ice.cells.forEach((c, i) => { if (c === 1 && keep-- <= 0) ice.cells[i] = 2; }); ice.left = n;
}, left);

test('at the rink she chooses: skate, or drive the Zamboni. She is only paid once the ice is clean and it is parked', async ({ page }) => {
  test.setTimeout(90_000);
  const problems = problemsOf(page), job = page.getByRole('region', { name: 'Your job' });
  await atTheRink(page);
  await expect(button(page, 'Go ice skating')).toBeVisible();
  await button(page, 'Drive the Zamboni').click();
  await expect(job).toContainText('Drive onto the ice');
  await expect(button(page, 'Go ice skating')).toHaveCount(0);
  await page.keyboard.down('w');
  await expect(job).toContainText('Clean all of the ice');
  await expect.poll(async () => Number(await job.getByRole('progressbar').getAttribute('aria-valuenow'))).toBeGreaterThan(2);
  await page.keyboard.up('w');
  // Space and Enter don't throw her off. Stopping early pays nothing, but what is clean stays clean.
  await page.keyboard.press(' ');
  await button(page, 'Stop driving').click();
  await expect(button(page, 'Drive the Zamboni')).toBeVisible();
  expect((await purse(page)).money).toBe(5);
  await button(page, 'Drive the Zamboni').click();
  await expect(job).toContainText('Drive onto the ice');
  expect(Number(await job.getByRole('progressbar').getAttribute('aria-valuenow'))).toBeGreaterThan(2);
  await page.keyboard.down('w');
  await expect(job).toContainText('Clean all of the ice');
  await cleanNow(page, 0);
  await page.keyboard.up('w');
  await expect(job).toContainText('Now park it');
  expect((await purse(page)).money).toBe(5);
  // Back the way she came: around, and through the gate.
  await page.keyboard.down('s');
  await expect(page.getByRole('dialog', { name: 'The ice is like a mirror!' })).toContainText('You earned $25', { timeout: 20_000 });
  await page.keyboard.up('s');
  expect((await purse(page)).money).toBe(30);
  await button(page, 'Skate on it').click();
  await expect(button(page, 'Leave the ice')).toBeVisible();
  await button(page, 'Leave the ice').click();
  await expect(button(page, 'Go ice skating')).toBeVisible();
  expect((await purse(page)).money).toBe(30);
  expect(problems).toEqual([]);
});

test('the camera is never inside the Zamboni, not when she hops off and not when she walks around it', async ({ page }) => {
  test.setTimeout(90_000);
  await atTheRink(page);
  /** How far the camera is from the Zamboni's sides, in meters. Below 0 is inside. */
  const room = () => page.evaluate(() => {
    const { provides } = (document.querySelector('#hud') as unknown as { __vue_app__: { _context: { provides: Record<string | symbol, unknown> } } }).__vue_app__._context;
    type Game = { endDrive: unknown; city: { view: { pos: number[] }; parked: { at: number[]; half: number[]; turn: number; high: number } } };
    const { view: { pos: [x, y, z] }, parked: { at, half, turn, high } } = (Object.getOwnPropertySymbols(provides).map((k) => provides[k]).find((v) => (v as Game)?.endDrive) as Game).city;
    const dx = x - at[0], dz = z - at[1], c = Math.cos(turn), s = Math.sin(turn);
    return Math.max(Math.abs(c * dx - s * dz) - half[0], Math.abs(s * dx + c * dz) - half[1], y - high);
  });
  await button(page, 'Drive the Zamboni').click();
  await button(page, 'Stop driving').click();
  await expect(button(page, 'Drive the Zamboni')).toBeVisible();
  await page.waitForTimeout(700);
  expect(await room()).toBeGreaterThan(1);
  // Up to it, and then all the way around with the camera.
  await page.keyboard.down('w'); await page.waitForTimeout(1200); await page.keyboard.up('w');
  await page.keyboard.down('ArrowLeft');
  let least = 9;
  for (const until = Date.now() + 3000; Date.now() < until;) least = Math.min(least, await room());
  await page.keyboard.up('ArrowLeft');
  expect(least).toBeGreaterThan(0);
});

test('its motor is only heard while she drives, and works harder the faster she goes', async ({ page }) => {
  test.setTimeout(90_000);
  const { zamboni } = CONFIG.sound.around, full = zamboni.loud, idle = full * zamboni.idle;
  await page.addInitScript(() => {
    const loops: { long: number; gain: GainNode; source: AudioBufferSourceNode }[] = [], { connect } = AudioNode.prototype;
    Object.assign(window, { loops });
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode, ...rest: number[]) { if (this instanceof AudioBufferSourceNode && this.loop && to instanceof GainNode) loops.push({ long: this.loopEnd - this.loopStart, gain: to, source: this }); return connect.call(this, to as never, ...rest); } as typeof connect;
  });
  /** The motor starts first, and then its wheels. */
  const hear = () => page.evaluate(() => { const [motor, wheels] = (window as unknown as { loops: { long: number; gain: GainNode; source: AudioBufferSourceNode }[] }).loops.filter((l) => Math.abs(l.long - 10) < 0.01); return { motor: motor?.gain.gain.value ?? 0, rate: motor?.source.playbackRate.value ?? 0, wheels: wheels?.gain.gain.value ?? 0 }; });
  const motor = async () => (await hear()).motor, wheels = async () => (await hear()).wheels;
  await atTheRink(page);
  await expect(button(page, 'Drive the Zamboni')).toBeVisible();
  expect(await hear()).toEqual({ motor: 0, rate: 0, wheels: 0 });
  await button(page, 'Drive the Zamboni').click();
  await expect.poll(motor).toBeCloseTo(idle, 2);
  expect(await wheels()).toBeLessThan(0.001);
  const slow = (await hear()).rate;
  expect(slow).toBeCloseTo(zamboni.rate[0], 2);
  await page.keyboard.down('w');
  await expect.poll(motor).toBeGreaterThan(full * 0.9);
  const fast = await hear();
  expect(fast.motor).toBeLessThanOrEqual(full + 0.001);
  expect(fast.wheels).toBeGreaterThan(zamboni.wheels * 0.8);
  expect(fast.rate).toBeGreaterThan(slow + 0.2);
  // With the menu open it stands still.
  await button(page, 'Menu').click();
  await expect.poll(motor).toBeCloseTo(idle, 2);
  await page.keyboard.up('w');
  await page.keyboard.press('Escape');
  await button(page, 'Stop driving').click();
  await expect(button(page, 'Drive the Zamboni')).toBeVisible();
  await expect.poll(motor).toBeLessThan(0.001);
  await expect.poll(wheels).toBeLessThan(0.001);
  // Once it is parked and the job is done, it is switched off.
  await button(page, 'Drive the Zamboni').click();
  await expect.poll(motor).toBeCloseTo(idle, 2);
  await page.keyboard.down('w');
  await expect(page.locator('#drive')).toContainText('Clean all of the ice');
  expect(await motor()).toBeGreaterThan(idle);
  await cleanNow(page, 0);
  await page.keyboard.up('w');
  await page.keyboard.down('s');
  await expect(page.getByRole('dialog', { name: 'The ice is like a mirror!' })).toBeVisible({ timeout: 20_000 });
  await page.keyboard.up('s');
  await expect.poll(motor).toBeLessThan(0.001);
});

test('on a phone everything for the job is on the screen, and the map takes her off the Zamboni', async ({ page }) => {
  await atTheRink(page);
  await button(page, 'Drive the Zamboni').click();
  for (const [width, height] of [[844, 340], [390, 664]]) {
    await page.setViewportSize({ width, height });
    for (const thing of [page.locator('#drive'), button(page, 'Stop driving')]) await expect(thing).toBeInViewport({ ratio: 1 });
    const [a, b] = await Promise.all(['#drive', '#corner .money'].map((s) => page.locator(s).boundingBox()));
    expect(a!.x > b!.x + b!.width || a!.y > b!.y + b!.height).toBe(true);
  }
  await button(page, 'Map').click();
  await button(page, 'Go to Green square').click();
  await expect(page.locator('#drive')).toHaveCount(0);
  await expect(button(page, 'Stop driving')).toHaveCount(0);
  await button(page, 'Map').click();
  await button(page, 'Go to Zamboni').click();
  await expect(button(page, 'Drive the Zamboni')).toHaveCount(1);
});
