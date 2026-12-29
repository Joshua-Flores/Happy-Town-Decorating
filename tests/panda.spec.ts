import { expect, test } from '@playwright/test';
import { FURNITURE, type FurnitureId } from '../src/data/furniture';
import { house } from '../src/data/house';
import { lanternStreet } from '../src/data/levels/lantern-street';
import { FIRST_PANDA, mendPanda, PANDA_USES } from '../src/data/panda';
import { town } from '../src/data/town';
import type { Vec3 } from '../src/engine/math';
import { HouseSite, type SavedHouse } from '../src/game/houseSite';
import { Player } from '../src/game/movement';
import { Panda, type Leader, type PandaGround } from '../src/game/panda';
import { solidsOf } from '../src/game/solids';
import { heightAt, Walker } from '../src/game/walker';

const DT = 1 / 60, still = { forward: 0, side: 0, turn: 0, run: false, edge: 0 };
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const indoors = ([x, , z]: Vec3) => [...house.rooms, ...house.doorways].some((r) => r.x[0] <= x && x <= r.x[1] && r.z[0] <= z && z <= r.z[1]);

// ---------- without a browser ----------
test('an old or broken save still gives you a panda', () => {
  for (const bad of [null, 4, 'x', {}, { look: 3 }, { look: { fur: 'plaid' }, out: true }]) expect(mendPanda(bad)).toEqual({ look: FIRST_PANDA, name: 'Bamboo', met: false, out: false });
  expect(mendPanda({ look: { fur: 'pink' }, name: '  A very long name indeed ', met: true, out: true })).toEqual({ look: { ...FIRST_PANDA, fur: 'pink' }, name: 'A very long ', met: true, out: true });
});

test('it keeps up with her on every road, also when she runs, and never walks through anything', () => {
  const solids = solidsOf(town, lanternStreet), bad: string[] = [];
  const deep = ([x, , z]: Vec3) => Math.max(...solids.map((s) => { const dx = x - s.at[0], dz = z - s.at[1], t = s.turn ?? 0, a = Math.cos(t) * dx - Math.sin(t) * dz, b = Math.sin(t) * dx + Math.cos(t) * dz; return 'half' in s ? Math.min(s.half[0] - Math.abs(a), s.half[1] - Math.abs(b)) : s.r - Math.hypot(a, b); }));
  for (const [n, road] of town.roads.entries()) {
    const w = new Walker(town, solids), panda = new Panda(seeded(n + 1)), ground: PandaGround = { step: (from, to) => { const p = w.bump(to, [from[0], from[2]]); return [p[0], heightAt(town, p), p[1]]; } };
    const her = (): Leader => ({ at: w.feet, yaw: w.facing + Math.PI, inside: false });
    w.place(road.through.find((p) => solids.every((s) => Math.hypot(p[0] - s.at[0], p[1] - s.at[1]) > 3)) ?? town.start.at, 0);
    panda.join(her(), ground);
    for (const to of [...road.through, ...[...road.through].reverse()]) {
      w.walkTo(to);
      for (let t = 0; w.goTo && t < 40; t += DT) {
        w.step(DT, n % 2 ? { ...still, forward: 0 } : still);
        panda.step(DT, her(), ground, null);
        if (deep(panda.at) > 0.02) bad.push(`inside something at ${panda.at}`);
        if (far(panda.at, w.feet) > 6) bad.push(`left behind at ${panda.at}`);
      }
    }
    // Running this way and that.
    const random = seeded(n + 3);
    for (let i = 0; i < 1500; i++) {
      if (i % 50 === 0) w.lookBy((random() - 0.5) * 600, 0);
      w.step(DT, { ...still, forward: 1, run: true });
      panda.step(DT, her(), ground, null);
      if (deep(panda.at) > 0.02) bad.push(`inside something at ${panda.at}`);
      if (far(panda.at, w.feet) > 9) bad.push(`left behind while running at ${panda.at}`);
    }
    for (let i = 0; i < 240; i++) { w.step(DT, still); panda.step(DT, her(), ground, null); }
    if (far(panda.at, w.feet) > 3.2) bad.push(`never arrived: ${panda.at} and ${w.feet}`);
  }
  expect([...new Set(bad)].slice(0, 8)).toEqual([]);
});

test('it follows her to every room, up and down the stairs', () => {
  const site = new HouseSite(house, null), you = new Player({ start: house.start, step: (a, b) => site.step(a, b) }), panda = new Panda(seeded(2)), bad: string[] = [];
  const her = (): Leader => ({ at: [you.view.pos[0], you.standsAt, you.view.pos[2]], yaw: you.view.yaw, inside: true });
  panda.join(her(), site);
  const spots: Record<string, Vec3> = { living: [-3, 0, 1.5], bedroom: [-4, 3, 1], kitchen: [3.5, 0, 1], bathroom: [3.5, 3, 1], panda: [-9, 0, 1] };
  for (const [name, to] of Object.entries(spots)) {
    you.walkTo(...site.route(her().at, to));
    for (let i = 0; i < 1500; i++) { you.step(DT, still, true); panda.step(DT, her(), site, site); if (!indoors(panda.at)) bad.push(`outside at ${panda.at}`); }
    expect(far(her().at, to), `she reached ${name}`).toBeLessThan(0.5);
    if (far(panda.at, her().at) > 4 || Math.abs(panda.at[1] - to[1]) > 0.3) bad.push(`${name}: panda at ${panda.at}, she is at ${her().at}`);
  }
  expect(bad).toEqual([]);
});

test('left at home, it finds everything it likes, and goes to bed from any room', () => {
  const site = new HouseSite(house, null), panda = new Panda(seeded(9)), her: Leader = { at: [5, 3, 3], yaw: 0, inside: true }, used = new Set<FurnitureId>(), bad: string[] = [];
  // One of everything, spread over the rooms.
  const kinds = Object.keys(PANDA_USES) as FurnitureId[], places: Vec3[] = [[-5, 0, 2.6], [-2.6, 0, -0.6], [-11, 0, 2.6], [-8.4, 0, 2.6], [3.4, 0, 2.6], [3.4, 0, -1], [-5.5, 3, 0.9], [-2.9, 3, 2.6], [3.4, 3, 2.4], [-5.4, 0, -1.6], [-11.2, 0, 0], [-9.3, 0, 0.5], [5, 3, -0.6]];
  site.items.push(...kinds.filter((k) => !site.items.some((i) => i.kind === k)).map((kind, n) => ({ id: 50 + n, kind, spot: { at: places[n] }, rot: 0, born: 0 })));
  panda.place([-2.6, 0, 1.8], 0, 'wait');
  panda.stay();
  for (let i = 0; i < 60 * 60 * 40 && used.size < kinds.length; i++) {
    panda.step(DT, her, site, site);
    if (!indoors(panda.at)) bad.push(`outside at ${panda.at}`);
    const { plan, on } = panda as unknown as { plan: { id: number; until: number | null; on?: unknown } | null; on: unknown };
    if (plan?.until && (!plan.on || on)) used.add(site.items.find((k) => k.id === plan.id)!.kind);
  }
  expect([...used].sort()).toEqual([...kinds].sort());
  for (const at of [[2.4, 0, 0.8], [-6, 3, 0], [2.6, 3, -1], [0, 0, 3]] as Vec3[]) {
    panda.place(at, 0, 'wait');
    panda.sleep();
    for (let i = 0; i < 60 * 40 && !panda.asleep; i++) panda.step(DT, her, site, site);
    const bed = site.items.find((i) => i.kind === 'pandaBed')!, spot = site.matrix(bed);
    expect(far(panda.at, [spot[12], 0, spot[14]]), `to bed from ${at}`).toBeLessThan(0.3);
  }
  // If its bed goes away it is on the floor again, and still asleep or awake but never floating.
  site.items = site.items.filter((i) => i.kind !== 'pandaBed');
  for (let i = 0; i < 120; i++) panda.step(DT, her, site, site);
  expect(panda.at[1]).toBe(0);
  expect(bad).toEqual([]);
});

test('a house from before the panda gets its room, and nothing blocks the way in', () => {
  const before: SavedHouse = {
    items: [
      { id: 1, kind: 'sofa', spot: { at: [-6.3, 0, 0.4] }, rot: Math.PI / 2 }, { id: 2, kind: 'teddy', spot: { on: 1, at: [0, 0.48, 0] }, rot: 0 }, { id: 3, kind: 'bookshelf', spot: { at: [-6.6, 0, 1.6] }, rot: Math.PI / 2 },
      { id: 4, kind: 'painting', spot: { at: [-6.8, 0.45, 0.4] }, rot: Math.PI / 2 }, { id: 7, kind: 'bed', spot: { at: [-4, 3, -2.95] }, rot: 0 },
    ],
    papers: Object.fromEntries(house.rooms.filter((r) => r.id !== 'panda').map((r) => [r.id, { wall: 'hearts', floor: 'oakFloor' }])) as SavedHouse['papers'],
  };
  const site = new HouseSite(house, before), kinds = site.items.map((i) => i.kind);
  expect(kinds.slice(0, 5)).toEqual(['sofa', 'teddy', 'bookshelf', 'painting', 'bed']);
  expect(kinds.slice(5)).toEqual(['pandaBed', 'bambooGrove', 'bambooPile']);
  expect(new Set(site.items.map((i) => i.id)).size).toBe(site.items.length);
  expect(site.papers.living.wall).toBe('hearts');
  expect(site.items[4].spot).toEqual(before.items[4].spot);
  const you = new Player({ start: house.start, step: (a, b) => site.step(a, b) });
  you.walkTo(...site.route([0.55, 0, 3.35], [-9, 0, 1]));
  for (let i = 0; i < 1200; i++) you.step(DT, still, true);
  expect(far(you.view.pos, [-9, 0, 1])).toBeLessThan(0.5);
  const picture = site.items[3].spot as { at: Vec3 }, [w] = FURNITURE.painting.size, door = house.doorways.find((d) => d.x[0] === -7)!;
  expect(picture.at[2] + w / 2 < door.z[0] || picture.at[2] - w / 2 > door.z[1] || picture.at[1] > door.y[1]).toBe(true);
  // Next time it is an ordinary save, and nothing is added again.
  expect(new HouseSite(house, site.saved).items.length).toBe(site.items.length);
});

// ---------- playing ----------
test('she meets her panda, takes it to town, and sends it home', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('happy-town.panda') ?? 'null')), button = (name: string) => page.getByRole('button', { name, exact: true }), panda = page.locator('#panda');
  /** Clicks around where the panda usually is until its buttons show. */
  const clickPanda = async (spots: [number, number][]) => { await expect(async () => { for (const [x, y] of spots) { if (await panda.count()) return; await page.mouse.click(x, y); await page.waitForTimeout(60); } expect(await panda.count()).toBe(1); }).toPass({ timeout: 15_000 }); };
  await page.goto('/?start=home');
  await button("That's me!").click();
  await button('Start decorating').click();

  // It is waiting for her, and the first click says hi.
  await expect(page.getByRole('status')).toHaveText('Hi! Click me!');
  const says = (await page.getByRole('status').boundingBox())!;
  await page.mouse.click(says.x + says.width / 2, says.y + says.height + 60);
  await expect(page.getByRole('heading', { name: 'Meet your panda!' })).toBeVisible();
  await page.getByLabel('Name').fill('Mochi');
  await button('Pink').click();
  await page.getByRole('group', { name: 'Eye patches' }).getByRole('button', { name: 'Stars' }).click();
  await expect(page.getByRole('group', { name: 'Fur' }).locator('img')).toHaveCount(9);
  await button('That’s my panda!').click();
  await expect.poll(saved).toEqual({ look: { fur: 'pink', eyes: 'round', patches: 'stars', cheeks: 'none' }, name: 'Mochi', met: true, out: true });
  await expect(page.getByRole('status')).toBeHidden();

  // Out in town it is beside her. It can be sent home, and is not in town after that.
  await button('Back to town').click();
  await expect(button('Back to town')).toHaveCount(0);
  await clickPanda([[720, 480], [780, 500], [560, 500], [740, 560], [640, 560], [800, 560], [500, 520], [860, 520]]);
  await expect(panda.locator('button')).toHaveText(['Cuddle', 'Go home', 'Change']);
  await button('Cuddle').click();
  await button('Go home').click();
  await expect(panda).toHaveCount(0);
  expect((await saved()).out).toBe(false);

  // Next time she plays it is still Mochi, waiting at home.
  await page.goto('/?start=home');
  await button('Start decorating').click();
  await page.waitForTimeout(300);
  await clickPanda([[550, 420], [550, 380], [530, 440], [570, 400]]);
  await expect(panda).toHaveAttribute('aria-label', 'Mochi');
  await expect(panda.locator('button')).toHaveText(['Cuddle', 'Bamboo', 'Bedtime', 'Come with me', 'Change']);
  await button('Bamboo').click();
  await button('Come with me').click();
  await expect(button('Stay home')).toBeVisible();
  expect((await saved()).out).toBe(true);
  await button('Bedtime').click();
  await expect(panda).toHaveCount(0);
  expect(errors).toEqual([]);
});
