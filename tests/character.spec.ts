import { expect, test, type Page } from '@playwright/test';
import { PRODUCTS } from '../src/data/clothes';
import { FIRST_LOOK, PARTS, TABS } from '../src/data/looks';

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('happy-town.look')!));
const choose = (page: Page, group: string, name: string) => page.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true }).click();
const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click();

test('the first visit makes your character, and later visits remember her', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.goto('/');
  await expect(page.getByText('Make your character')).toBeVisible();
  await choose(page, 'Skin', 'Caramel');
  await tab(page, 'Hair');
  await choose(page, 'Hair', 'Puffs');
  await choose(page, 'Hair color', 'Pink');
  await tab(page, 'Extras');
  await expect(page.getByRole('group', { name: 'Glasses color' })).toBeHidden(); // no color to pick without glasses
  await choose(page, 'Glasses', 'Hearts');
  await choose(page, 'Glasses color', 'Purple');
  await page.getByRole('button', { name: "That's me!" }).click();

  const me = { ...FIRST_LOOK, skin: 'caramel', hair: 'puffs', hairColor: 'pink', glasses: 'hearts', glassesColor: 'purple' };
  expect(await saved(page)).toEqual(me);
  await page.reload();
  await expect(page.getByText('How to play')).toBeVisible(); // straight to the menu this time
  await page.getByRole('button', { name: 'Change your character' }).click();
  await expect(page.getByRole('group', { name: 'Skin' }).getByRole('button', { name: 'Caramel' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Surprise me' }).click();
  expect(await saved(page)).not.toEqual(me);
  expect(problems).toEqual([]);
});

test('every choice has its own picture', async ({ page }) => {
  await page.addInitScript((owned) => localStorage.setItem('happy-town.purse', JSON.stringify({ money: 0, owned })), PRODUCTS.map((p) => p.id)); // with everything from the shop
  await page.goto('/');
  for (const { name, parts } of TABS) await test.step(name, async () => {
    await tab(page, name);
    for (const { part, name: group, colorOf } of parts) {
      if (colorOf || 'color' in PARTS[part][0]) continue;
      const pictures = page.getByRole('group', { name: group, exact: true }).locator('img');
      await expect(pictures).toHaveCount(PARTS[part].length);
      await expect.poll(async () => new Set(await pictures.evaluateAll((all) => all.map((i) => (i as HTMLImageElement).src))).size).toBe(PARTS[part].length);
    }
  });
});

test('a broken save still starts the game', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('happy-town.look', '{"hair":"spaghetti","skin":"cocoa","top":7}'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Change your character' }).click();
  await expect(page.getByRole('group', { name: 'Skin' }).getByRole('button', { name: 'Cocoa' })).toHaveAttribute('aria-pressed', 'true');
  await tab(page, 'Hair');
  await expect(page.getByRole('group', { name: 'Hair', exact: true }).getByRole('button', { name: 'Two buns' })).toHaveAttribute('aria-pressed', 'true');
});
