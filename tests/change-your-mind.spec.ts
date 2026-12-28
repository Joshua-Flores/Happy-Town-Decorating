import { expect, test } from '@playwright/test';

test('canceling puts things back, and right-click does nothing else', async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on('request', (r) => { if (/^http/.test(r.url()) && !r.url().startsWith(baseURL!)) outside.push(r.url()); });
  await page.goto('/');
  const meter = page.getByRole('img', { name: /percent happy/ }), happy = (n: number) => expect(meter).toHaveAccessibleName(`Auntie Mei is ${n} percent happy`);
  const holding = page.getByText('then click to'), stall = [345, 460] as const;
  await happy(31);

  const cancels = [() => page.keyboard.press('Escape'), () => page.mouse.click(...stall, { button: 'right' })];
  if (process.platform === 'darwin') cancels.push(async () => { await page.keyboard.down('Control'); await page.mouse.click(...stall); await page.keyboard.up('Control'); });
  for (const cancel of cancels) {
    await page.mouse.click(...stall); // pick up the ramen stand
    await expect(holding).toBeVisible();
    await happy(14);
    await cancel();
    await expect(holding).toBeHidden();
    await happy(31);
  }

  // Right-clicking with something from the tray lets go of it, and leaves the stand under the pointer alone.
  await page.getByRole('button', { name: 'Red lantern' }).click();
  await page.mouse.click(...stall, { button: 'right' });
  await expect(holding).toBeHidden();
  await happy(31);

  // Swapping to something else puts the stand back too.
  await page.mouse.click(...stall);
  await happy(14);
  await page.getByRole('button', { name: 'Dragon' }).click();
  await happy(31);

  expect(outside).toEqual([]);
});
