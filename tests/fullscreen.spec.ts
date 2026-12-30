import { expect, test, type Page } from '@playwright/test';
import { visitGate } from './visit';

const filled = (page: Page) => page.evaluate(() => document.fullscreenElement === document.documentElement);
const enter = (page: Page) => page.getByRole('button', { name: 'Full screen', exact: true }), leave = (page: Page) => page.getByRole('button', { name: 'Leave full screen' });

test('one button fills the screen everywhere in the game, and the space bar stays with the game', async ({ page }) => {
  await page.goto('/');
  await enter(page).click(); // while making her character
  await expect.poll(() => filled(page)).toBe(true);
  await leave(page).click();
  await expect.poll(() => filled(page)).toBe(false);

  await page.getByRole('button', { name: "That's me!" }).click();
  await enter(page).click(); // over the menu
  await expect.poll(() => filled(page)).toBe(true);
  await page.getByRole('button', { name: 'Start exploring' }).click(); // the game goes on
  await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
  await leave(page).click();
  await expect(enter(page)).toBeVisible();
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  expect(await filled(page)).toBe(false);
});

test('it stays beside the other buttons in the corner', async ({ page }) => {
  await visitGate(page);
  const a = (await enter(page).boundingBox())!, b = (await page.getByRole('button', { name: 'Menu' }).boundingBox())!;
  expect(b.x).toBeGreaterThanOrEqual(a.x + a.width);
  expect(Math.abs(a.y - b.y)).toBeLessThan(1);
});

test('older Safari has its own names for it', async ({ page }) => {
  await page.addInitScript(() => {
    let on: Element | null = null;
    const change = (to: Element | null) => { on = to; document.dispatchEvent(new Event('webkitfullscreenchange')); };
    for (const k of ['fullscreenEnabled', 'fullscreenElement', 'exitFullscreen']) Object.defineProperty(Document.prototype, k, { value: undefined });
    Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined });
    Object.defineProperties(document, { webkitFullscreenEnabled: { value: true }, webkitFullscreenElement: { get: () => on }, webkitExitFullscreen: { value: () => change(null) } });
    Object.defineProperty(Element.prototype, 'webkitRequestFullscreen', { value(this: Element) { change(this); } });
  });
  await page.goto('/');
  await enter(page).click();
  await leave(page).click();
  await expect(enter(page)).toBeVisible();
});

test('without it, as on an iPhone, there is no button and no gap', async ({ page }) => {
  await page.addInitScript(() => { for (const k of ['fullscreenEnabled', 'webkitFullscreenEnabled']) Object.defineProperty(Document.prototype, k, { value: undefined }); });
  await visitGate(page);
  await expect(enter(page)).toHaveCount(0);
  expect((await page.getByRole('button', { name: 'Menu' }).boundingBox())!.x).toBeLessThan(30);
});
