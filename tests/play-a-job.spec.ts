import { expect, test } from '@playwright/test';

test('plays a whole job: decorate, reach 100, take the photo', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.goto('/');

  const meter = page.getByRole('img', { name: /percent happy/ }), says = page.getByRole('status');
  const wish = (text: string) => page.getByRole('listitem').filter({ hasText: text });
  await expect(meter).toHaveAccessibleName('Auntie Mei is 31 percent happy');
  await expect(says).toHaveText('I made you a list. Can you make it feel like a party?');
  await expect(page.getByRole('button', { name: 'Take the photo' })).toBeHidden();

  const place = async (name: string, x: number, y: number, happy: number, line: string) => {
    await page.getByRole('button', { name, exact: true }).click();
    await page.mouse.click(x, y);
    await expect(meter).toHaveAccessibleName(`Auntie Mei is ${happy} percent happy`);
    await expect(says).toHaveText(line);
  };
  await place('Red lantern', 560, 180, 34, 'Ooh, red! Red is for good luck.');
  await place('Red lantern', 760, 170, 42, 'Ooh, red! Red is for good luck.');
  await expect(wish('Lots of red lanterns')).toHaveClass('on');
  await place('Table', 560, 520, 59, 'My feet say thank you.');
  await place('Fireworks', 640, 160, 76, 'BOOM! Did you see that one?');
  await place('Dragon', 800, 480, 84, 'A dragon! Now it is a real party.');
  await place('Goat lantern', 420, 190, 92, '2027 is the Year of the Goat. Hello, goat!');
  await place('Firecrackers', 900, 190, 100, 'It is perfect! Quick, take a photo!');

  await page.getByRole('button', { name: 'Take the photo' }).click();
  const photo = page.getByAltText('You and Auntie Mei waving on the street you decorated');
  await expect(photo).toBeVisible();
  await expect(page.getByText('You earned $120')).toBeVisible();
  // The photo has a real picture in it, not a blank frame.
  const colors = await photo.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const c = document.createElement('canvas'); c.width = 64; c.height = 36;
    const x = c.getContext('2d')!; x.drawImage(img, 0, 0, 64, 36);
    const d = x.getImageData(0, 0, 64, 36).data, seen = new Set<number>();
    for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4 << 8) | (d[i + 1] >> 4 << 4) | (d[i + 2] >> 4));
    return seen.size;
  });
  expect(colors).toBeGreaterThan(60);

  await page.getByRole('button', { name: 'Keep decorating' }).click();
  await expect(photo).toBeHidden();
  expect(problems).toEqual([]);
});
