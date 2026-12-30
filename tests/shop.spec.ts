import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { lanternStreet } from '../src/data/levels/lantern-street';
import { canWear, PRODUCTS } from '../src/data/clothes';
import { FIRST_LOOK, PARTS, surprise, type Part } from '../src/data/looks';
import { shops } from '../src/data/shops';
import { town } from '../src/data/town';
import { wareOf } from '../src/data/wares';
import { buy, earn } from '../src/game/purse';
import { ShopSite } from '../src/game/shopSite';

const [shop] = shops;
const purse = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('happy-town.purse')!));
/** Someone who has been here before, with this much money, standing in the shop. */
async function goShopping(page: Page, saved: unknown, look: object = {}): Promise<string[]> {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.addInitScript(([saved, look]) => { if (!localStorage.getItem('happy-town.look')) { localStorage.setItem('happy-town.look', look); localStorage.setItem('happy-town.purse', saved); } }, [JSON.stringify(saved), JSON.stringify(look)]);
  await page.goto('/?start=shop-clothes');
  await page.getByRole('button', { name: 'Keep shopping' }).click();
  return problems;
}
const money = (page: Page) => page.locator('.money');

test('money is only spent on something she can pay for and does not have', () => {
  const beanie = wareOf('beanie'), cap = wareOf('cap'), start = { money: 0, owned: [] };
  expect(buy(start, beanie)).toBeNull();
  const some = earn(start, beanie.price), bought = buy(some, beanie)!;
  expect(some).toEqual({ money: 15, owned: [] });
  expect(bought).toEqual({ money: 0, owned: ['beanie'] }); // exactly enough is enough
  expect(buy({ money: 500, owned: ['beanie'] }, beanie)).toBeNull();
  expect(buy({ money: 19, owned: [] }, cap)).toBeNull();
});

test('everything special is sold in a shop, and nothing free is', () => {
  const sold = shops.flatMap((s) => s.stands.flatMap((st) => st.shows.map((x) => x.product)));
  expect([...sold].sort()).toEqual(PRODUCTS.map((p) => p.id).sort());
  for (const p of PRODUCTS) { expect(PARTS[p.part].some((c) => c.id === p.id), p.id).toBe(true); expect(FIRST_LOOK[p.part]).not.toBe(p.id); expect(p.price).toBeGreaterThanOrEqual(15); expect(p.price).toBeLessThanOrEqual(200); }
  // One party buys the three cheapest things.
  expect(PRODUCTS.map((p): number => p.price).sort((a, b) => a - b).slice(0, 3).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(lanternStreet.client.pay);
  // Every shop has a door in town.
  for (const s of shops) expect(town.places.some((p) => p.leads.to === 'shop' && p.leads.shop === s.id)).toBe(true);
});

test('a surprise never has clothes that she has not bought', () => {
  const wrong = Array.from({ length: 400 }, () => Object.entries(surprise((part, id) => canWear(part, id, ['cap']))) as [Part, string][]).flat().filter(([part, id]) => !canWear(part, id, ['cap']));
  expect(wrong).toEqual([]);
});

test('she can walk up to everything, and never gets stuck or walks through things', () => {
  const site = new ShopSite(shop), { room } = shop, { body } = CONFIG.shop, inside = ([x, , z]: number[]) => site.blocks.some((b) => x > b.x[0] - body + 1e-6 && x < b.x[1] + body - 1e-6 && z > b.z[0] - body + 1e-6 && z < b.z[1] + body - 1e-6);
  expect(inside([site.start.at[0], 0, site.start.at[1]])).toBe(false);
  // Fill the floor from where she starts, in small steps.
  const at = (p: number[]) => `${Math.round(p[0] * 10)},${Math.round(p[2] * 10)}`, todo = [[site.start.at[0], 0, site.start.at[1]]], seen = new Map([[at(todo[0]), todo[0]]]), wrong: string[] = [];
  while (todo.length) { const p = todo.pop()!; for (const [dx, dz] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) { const q = site.step([p[0], 0, p[2]], [p[0] + dx, p[2] + dz]); if (inside(q)) wrong.push(at(q)); if (!seen.has(at(q))) { seen.set(at(q), q); todo.push(q); } } }
  expect(wrong).toEqual([]);
  const near = (x: number, z: number) => Math.min(...[...seen.values()].map((p) => Math.hypot(p[0] - x, p[2] - z)));
  for (const s of shop.stands) expect(near(...s.at), s.shows[0].product).toBeLessThan(1.1);
  expect(near(shop.exit.at[0], shop.exit.at[2])).toBeLessThan(0.5);
  expect(near(0, -1.4)).toBeLessThan(0.5); // the counter
  expect([...seen.values()].filter(([x, , z]) => x <= room.x[0] || x >= room.x[1] || z <= room.z[0] || z >= room.z[1])).toEqual([]);
});

test('buys something from the shelf, puts it on, and still has it next time', async ({ page }) => {
  const problems = await goShopping(page, { money: 100, owned: [] });
  await expect(money(page)).toHaveText('You have $100');
  await expect(page.getByRole('status')).toHaveText(shop.keeper.says.hello);
  await page.mouse.click(470, 400); // the beanie, on the table in front of her
  const card = page.getByRole('dialog', { name: 'Beanie' });
  await expect(card.getByRole('button', { name: 'Put it on' })).toBeHidden();
  await card.getByRole('button', { name: 'Buy it for $15' }).click();
  await expect(card.getByText('It’s yours!')).toBeVisible();
  await expect(card.getByText('You have $85')).toBeVisible();
  await expect(card.getByRole('button', { name: /^Buy/ })).toBeHidden();
  await card.getByRole('button', { name: 'Put it on' }).click();
  await expect(card.getByRole('button', { name: 'Take it off' })).toBeVisible();
  await card.getByRole('button', { name: 'Keep looking' }).click();
  await expect(page.getByRole('status')).toHaveText(shop.keeper.says.bought[0]);
  expect(await purse(page)).toEqual({ money: 85, owned: ['beanie'] });

  await page.reload();
  await expect(money(page)).toBeHidden(); // behind the menu
  await page.getByRole('button', { name: 'Change your character' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Extras' }).click();
  await expect(page.getByRole('group', { name: 'Hat', exact: true }).getByRole('button', { name: 'Beanie' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('group', { name: 'Hat color', exact: true }).getByRole('button', { name: 'Yellow' }).click();
  // Only what she has bought is there.
  await expect(page.getByRole('group', { name: 'Hat', exact: true }).getByRole('button')).toHaveCount(2);
  await expect(page.getByRole('group', { name: 'Bag', exact: true })).toBeHidden();
  expect(problems).toEqual([]);
});

test('taking it off gives her back what she wore before', async ({ page }) => {
  await goShopping(page, { money: 0, owned: ['highTops'] }, { shoes: 'rain', shoeColor: 'yellow' });
  const look = () => page.evaluate(() => { const { shoes, shoeColor } = JSON.parse(localStorage.getItem('happy-town.look')!); return [shoes, shoeColor]; });
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Show me everything!' }).click();
  await page.getByRole('button', { name: /High-tops/ }).click();
  await page.getByRole('button', { name: 'Put it on' }).click();
  expect(await look()).toEqual(['highTops', 'purple']);
  await page.getByRole('button', { name: 'Take it off' }).click();
  expect(await look()).toEqual(['rain', 'yellow']);
});

test('the shopkeeper shows everything, and says how much more she needs', async ({ page }) => {
  const problems = await goShopping(page, { money: 85, owned: ['cap'] });
  await page.getByRole('button', { name: 'Talk to Juno' }).click();
  await expect(page.getByRole('status')).toHaveText(shop.keeper.says.ask);
  await page.getByRole('button', { name: 'Show me everything!' }).click();
  const all = page.getByRole('dialog', { name: 'Everything Juno makes' });
  await expect(all.getByRole('button', { name: /\$|Yours/ })).toHaveCount(PRODUCTS.length);
  await expect(all.getByRole('button', { name: /^Cap/ })).toContainText('Yours');
  await expect(all.locator('img')).toHaveCount(PRODUCTS.length);
  await expect.poll(async () => new Set(await all.locator('img').evaluateAll((i) => i.map((x) => (x as HTMLImageElement).src))).size).toBe(PRODUCTS.length);
  await all.getByRole('button', { name: /^Star jacket/ }).click();
  const card = page.getByRole('dialog', { name: 'Star jacket' });
  await expect(card.getByText('You need $115 more.')).toBeVisible();
  await expect(card.getByRole('button')).toHaveText(['Not now']);
  await page.keyboard.press('Escape'); // back to everything
  await expect(all).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(all).toBeHidden();
  await expect(page.getByRole('button', { name: 'Talk to Juno' })).toBeVisible();
  expect(await purse(page)).toEqual({ money: 85, owned: ['cap'] });
  expect(problems).toEqual([]);
});

test('goes out to town and back in through the door', async ({ page }) => {
  const problems = await goShopping(page, { money: 30, owned: [] });
  await page.getByRole('button', { name: 'Back to town' }).click();
  await expect(money(page)).toHaveText('You have $30');
  await page.getByRole('button', { name: 'Go in' }).click();
  await expect(page.getByRole('status')).toHaveText(shop.keeper.says.again);
  // Turn around and click the door.
  await page.mouse.move(1100, 330);
  await page.mouse.down();
  await page.mouse.move(1100 - CONFIG.dragStart - 1, 330); // from here on it counts as a drag
  await page.mouse.move(1100 - CONFIG.dragStart - 1 - Math.PI / CONFIG.look, 330, { steps: 10 });
  await page.mouse.up();
  await page.mouse.click(640, 330);
  await expect(page.getByRole('button', { name: 'Go in' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('a broken save, or one with clothes she never bought, still works', async ({ page }) => {
  const problems = await goShopping(page, { money: 'lots', owned: ['beanie', 'crown', 7] }, { hat: 'headphones', jacket: 'varsity', hair: 'bob', shoes: 'highTops' });
  await expect(money(page)).toHaveText('You have $0');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Change your character' }).click();
  await page.getByRole('button', { name: "That's me!" }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('happy-town.look')!))).toEqual({ ...FIRST_LOOK, hair: 'bob' });
  expect(problems).toEqual([]);
});
