import { expect, test, type Page } from '@playwright/test';
import { goIn } from './visit';

const STALL = [345, 460] as const, GROUND = [640, 560] as const; // where the ramen stand and some empty street are when the game starts
const task = (page: Page, text: string) => page.getByRole('listitem').filter({ hasText: text });
const chosen = (page: Page) => page.locator('#tray [aria-pressed=true]');
const itemButton = (page: Page, name: string) => page.locator('#item').getByRole('button', { name });
const ramenIsThere = (page: Page, there: boolean) => expect(task(page, 'Hot ramen for everyone')).toHaveClass(there ? 'on' : '');
async function start(page: Page) {
  await goIn(page);
  await page.getByRole('button', { name: 'Start decorating' }).click();
}

test('nothing is chosen until you choose it, or after you place it', async ({ page, baseURL }) => {
  const outside: string[] = [];
  // The only other site it may talk to is Plausible, which counts visits.
  page.on('request', (r) => { if (/^http/.test(r.url()) && !r.url().startsWith(baseURL!) && new URL(r.url()).origin !== 'https://plausible.io') outside.push(r.url()); });
  await start(page);
  await expect(chosen(page)).toHaveCount(0);
  // Looking around by dragging, even starting on the ramen stand, changes nothing.
  await page.mouse.move(...STALL); await page.mouse.down(); await page.mouse.move(445, 460, { steps: 4 }); await page.mouse.move(...STALL, { steps: 4 }); await page.mouse.up();
  await expect(chosen(page)).toHaveCount(0);
  await expect(page.locator('#item')).toHaveCount(0);
  await ramenIsThere(page, true);

  const table = page.getByRole('button', { name: 'Table' }), seat = task(page, 'Somewhere to sit');
  await table.click();
  await expect(chosen(page)).toHaveCount(1);
  await page.mouse.dblclick(...GROUND); // the second click must not do anything
  await expect(seat).toHaveClass('on');
  await expect(chosen(page)).toHaveCount(0);
  await expect(page.locator('#item')).toHaveCount(0);

  // Four ways to change your mind.
  for (const cancel of [() => table.click(), () => page.getByRole('button', { name: 'Cancel' }).click(), () => page.keyboard.press('Escape'), () => page.mouse.click(...GROUND, { button: 'right' })]) {
    await table.click();
    await expect(chosen(page)).toHaveCount(1);
    await cancel();
    await expect(chosen(page)).toHaveCount(0);
  }
  // Dragging out of the tray works too.
  await page.getByRole('button', { name: 'Fireworks' }).hover(); await page.mouse.down(); await page.mouse.move(640, 160, { steps: 5 }); await page.mouse.up();
  await expect(task(page, 'Fireworks!')).toHaveClass('on');
  await expect(chosen(page)).toHaveCount(0);
  expect(outside).toEqual([]);
});

test('things on the street can be deleted, moved and turned', async ({ page }) => {
  await start(page);
  await page.mouse.click(...STALL);
  await itemButton(page, 'Turn').click();
  await expect(itemButton(page, 'Turn')).toBeVisible(); // so you can keep turning
  await itemButton(page, 'Delete').click();
  await ramenIsThere(page, false);
  await expect(page.locator('#item')).toHaveCount(0);

  await page.getByRole('button', { name: 'Ramen stand' }).click();
  await page.mouse.click(...STALL);
  await ramenIsThere(page, true);
  await page.mouse.click(...STALL);
  await itemButton(page, 'Move').click();
  await ramenIsThere(page, false);
  await page.keyboard.press('Escape'); // changed your mind: it goes back
  await ramenIsThere(page, true);

  await page.mouse.click(...STALL);
  await itemButton(page, 'Move').click();
  await page.mouse.click(...GROUND);
  await ramenIsThere(page, true);
  await expect(chosen(page)).toHaveCount(0);
  await page.mouse.click(GROUND[0], GROUND[1] - 60); // it really moved
  await page.keyboard.press('Delete');
  await ramenIsThere(page, false);
});

test('fireworks can be deleted, but not turned', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Fireworks' }).click();
  await page.mouse.click(640, 120);
  await expect(task(page, 'Fireworks!')).toHaveClass('on');
  await page.mouse.click(640, 120);
  await expect(itemButton(page, 'Turn')).toHaveCount(0);
  await itemButton(page, 'Delete').click();
  await expect(task(page, 'Fireworks!')).not.toHaveClass('on');
});

test('the list and the menu', async ({ page }) => {
  await start(page);
  const title = page.getByRole('button', { name: "Aunt Mei's list" }), wish = page.getByText('Somewhere to sit');
  await title.click();
  await expect(wish).toBeHidden();
  await page.mouse.click(952, 440); // Aunt Mei
  await expect(wish).toBeVisible();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.keyboard.press('1'); // the game ignores keys while the menu is open
  await expect(chosen(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear the street' }).click();
  await expect(page.getByText('How to decorate')).toBeHidden();
  await expect(task(page, 'Lots of red lanterns')).toContainText('0 of 4');
});
