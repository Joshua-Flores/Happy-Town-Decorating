import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { Pace } from '../src/engine/pace';
import { goIn } from './visit';

const SIDEWAYS = { width: 844, height: 340 }, UPRIGHT = { width: 390, height: 664 }; // what a phone's browser leaves for the page
test.use({ viewport: SIDEWAYS, isMobile: true, hasTouch: true });

const nudge = (page: Page) => page.getByRole('dialog', { name: 'Turn it sideways!' });
const chosen = (page: Page) => page.locator('#tray [aria-pressed=true]');
const task = (page: Page, text: string) => page.getByRole('listitem').filter({ hasText: text });
async function decorate(page: Page) {
  await goIn(page);
  await page.getByRole('button', { name: 'Start decorating' }).tap();
}
/** One finger that goes down, moves and lets go. */
async function swipe(page: Page, [x, y]: [number, number], [toX, toY]: [number, number], steps = 8) {
  const finger = await page.context().newCDPSession(page);
  await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= steps; i++) await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + ((toX - x) * i) / steps, y: y + ((toY - y) * i) / steps }] });
  await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await finger.detach();
}
const middle = async (page: Page, name: string): Promise<[number, number]> => { const b = (await page.locator('#tray').getByRole('button', { name, exact: true }).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2]; };

test('an upright phone asks to be turned, until it is or she would rather play like that', async ({ page }) => {
  await page.setViewportSize(UPRIGHT);
  await page.goto('/');
  await expect(nudge(page)).toBeVisible();
  await page.setViewportSize(SIDEWAYS);
  await expect(nudge(page)).toHaveCount(0);
  await page.setViewportSize(UPRIGHT);
  await nudge(page).getByRole('button', { name: 'Play like this' }).tap();
  await expect(nudge(page)).toHaveCount(0);
  await page.setViewportSize(SIDEWAYS);
  await page.setViewportSize(UPRIGHT);
  await page.getByRole('button', { name: "That's me!" }).tap();
  await expect(page.getByRole('button', { name: 'Start exploring' })).toBeInViewport({ ratio: 1 });
  await expect(nudge(page)).toHaveCount(0);
});

test('a finger can choose, place, look around and change its mind', async ({ page }) => {
  await goIn(page);
  await expect(page.getByRole('dialog', { name: 'How to decorate' })).not.toContainText(/click|W/);
  for (const name of ['Start decorating', 'Change your character', 'Sound on']) await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Start decorating' }).tap();

  const table = page.locator('#tray').getByRole('button', { name: 'Table' }), seat = task(page, 'Somewhere to sit');
  await table.tap();
  await expect(chosen(page)).toHaveCount(1);
  await expect(page.locator('#hint')).toContainText('Tap the ground to put it down');
  await swipe(page, [420, 200], [300, 200]); // looking around while holding it doesn't place it
  await swipe(page, [300, 200], [420, 200]);
  await expect(chosen(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Cancel' }).tap();
  await expect(chosen(page)).toHaveCount(0);

  await table.tap();
  await page.touchscreen.tap(400, 262); await page.touchscreen.tap(400, 262); // a double tap places it, and doesn't then select it
  await expect(seat).toHaveClass('on');
  await expect(chosen(page)).toHaveCount(0);
  await expect(page.locator('#item')).toHaveCount(0);
  await page.waitForTimeout(500);
  await page.touchscreen.tap(400, 262);
  await page.locator('#item').getByRole('button', { name: 'Delete' }).tap();
  await expect(seat).not.toHaveClass('on');

  await swipe(page, await middle(page, 'Fireworks'), [420, 60]); // pulled up out of the bar and let go in the sky
  await expect(task(page, 'Fireworks!')).toHaveClass('on');
  await expect(chosen(page)).toHaveCount(0);
});

test('a second finger changes nothing', async ({ page }) => {
  await decorate(page);
  await page.locator('#tray').getByRole('button', { name: 'Table' }).tap();
  const fingers = await page.context().newCDPSession(page), a = { x: 300, y: 250, id: 0 }, b = { x: 500, y: 250, id: 1 };
  await fingers.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
  await fingers.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a, b] });
  await fingers.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [a] }); // only the second one lets go
  await expect(chosen(page)).toHaveCount(1);
  await fingers.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(chosen(page)).toHaveCount(0);
});

test('sliding the bar shows the rest of it, and chooses nothing', async ({ page }) => {
  await decorate(page);
  await page.setViewportSize(UPRIGHT);
  await nudge(page).getByRole('button', { name: 'Play like this' }).tap();
  const last = page.locator('#tray').getByRole('button', { name: 'Fireworks' });
  await expect(last).not.toBeInViewport({ ratio: 1 });
  await swipe(page, await middle(page, 'Dragon'), [60, (await middle(page, 'Dragon'))[1]], 12);
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(chosen(page)).toHaveCount(0);
  await last.tap();
  await expect(chosen(page)).toHaveCount(1);
});

test('the photo and its buttons fit, and nothing is behind the notch', async ({ page }) => {
  await decorate(page);
  await page.addStyleTag({ content: ':root { --notch-l: 59px !important; --notch-r: 59px !important; --notch-b: 21px !important }' });
  for (const id of ['#corner', '#list', '#tray']) {
    const { x, y, width, height } = (await page.locator(id).boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(56); expect(x + width).toBeLessThanOrEqual(844 - 56); expect(y + height).toBeLessThanOrEqual(340 - 21); // the list is a little crooked
  }
  const put = async (name: string, x: number, y: number) => { await page.locator('#tray').getByRole('button', { name, exact: true }).tap(); await page.touchscreen.tap(x, y); await page.waitForTimeout(400); };
  await put('Red lantern', 330, 90); await put('Red lantern', 480, 90);
  await put('Table', 380, 225); await put('Fireworks', 420, 40);
  await put('Dragon', 460, 235); await put('Goat lantern', 400, 90); await put('Orange tree', 320, 235);
  await page.getByRole('button', { name: 'Take the photo' }).tap();
  for (const name of ['Back to town', 'Keep decorating']) await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#shot')).toBeInViewport({ ratio: 1 });
});

test('a slow phone gives up one effect at a time, and a quick or a sleeping one keeps them all', () => {
  const { frames, times, pause } = CONFIG.touch.pace, gone: string[] = [];
  let now = 0;
  const pace = new Pace(['ao', 'sharpness', 'bloom'].map((name) => () => { gone.push(name); })), run = (count: number, ms: number) => { for (let i = 0; i < count; i++) pace.frame(now += ms); };
  run(frames * 10, 1000 / 30); // some phones save power by drawing 30 frames a second
  expect(gone).toEqual([]);
  for (let i = 0; i < 10; i++) { run(frames * times - 1, 50); run(1, pause + 1); } // never slow for long enough
  expect(gone).toEqual([]);
  run(frames * times, 50);
  expect(gone).toEqual(['ao']);
  run(frames * times * 5, 50);
  expect(gone).toEqual(['ao', 'sharpness', 'bloom']);
});
