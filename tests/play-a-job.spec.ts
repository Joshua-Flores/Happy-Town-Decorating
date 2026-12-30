import { expect, test } from '@playwright/test';
import { goIn } from './visit';

test('plays a whole job: decorate, reach 100, take the photo', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await goIn(page);

  const says = page.getByRole('status');
  const wish = (text: string) => page.getByRole('listitem').filter({ hasText: text });
  await page.getByRole('button', { name: 'Start decorating' }).click();
  await expect(wish('Lots of red lanterns')).toContainText('2 of 4');
  await expect(wish('Add your own ideas')).toContainText('1 of 4');
  await expect(says).toHaveText('I made you a list. Can you make it feel like a party?');
  await expect(page.getByRole('button', { name: 'Take the photo' })).toBeHidden();

  const place = async (name: string, x: number, y: number, line: string) => {
    await page.getByRole('button', { name, exact: true }).click();
    await page.mouse.click(x, y);
    await expect(says).toHaveText(line);
  };
  await place('Red lantern', 560, 180, 'Ooh, red! Red is for good luck.');
  await place('Red lantern', 760, 170, 'Ooh, red! Red is for good luck.');
  await expect(wish('Lots of red lanterns')).toHaveClass('on');
  await place('Table', 560, 520, 'My feet say thank you.');
  await place('Fireworks', 640, 160, 'BOOM! Did you see that one?');
  await place('Dragon', 800, 480, 'A dragon! Now it is a real party.');
  await place('Goat lantern', 420, 190, '2027 is the Year of the Goat. Hello, goat!');
  await expect(wish('Add your own ideas')).toContainText('3 of 4');
  // Fold the list away: finishing the job opens it again, because the photo button is on it.
  await page.getByRole('button', { name: "Aunt Mei's list" }).click();
  await expect(page.getByRole('button', { name: 'Take the photo' })).toBeHidden();
  await place('Firecrackers', 900, 190, 'It is perfect! Quick, take a photo!');

  await page.getByRole('button', { name: 'Take the photo' }).click();
  const photo = page.getByAltText('You and Aunt Mei waving on the street you decorated');
  await expect(photo).toBeVisible();
  await expect(page.getByText('You earned $120. Now you have $120.')).toBeVisible();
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

  // A second photo of the same party is not paid again.
  await page.getByRole('button', { name: 'Take the photo' }).click();
  await expect(page.getByText('You already got paid for this party.')).toBeVisible();
  await page.getByRole('button', { name: 'Keep decorating' }).click();

  // Back in town, she knows the job is done, and nothing you made is lost.
  await page.getByRole('button', { name: 'Back to town' }).click();
  await expect(page.locator('.money')).toHaveText('You have $120');
  await page.getByRole('button', { name: 'Talk to Aunt Mei' }).click();
  await expect(says).toHaveText('Everyone loves the party! Do you want to change anything?');
  await page.getByRole('button', { name: 'Yes, let’s go in!' }).click();
  await expect(wish('Lots of red lanterns')).toHaveClass('on');

  // A new party puts everything away, and pays again.
  await page.getByRole('button', { name: 'Back to town' }).click();
  await page.getByRole('button', { name: 'Talk to Aunt Mei' }).click();
  await page.getByRole('button', { name: 'Let’s have a new party!' }).click();
  await page.getByRole('button', { name: 'Yes, start over!' }).click();
  await expect(wish('Lots of red lanterns')).toContainText('2 of 4');
  await expect(wish('Add your own ideas')).toContainText('1 of 4');
  await place('Red lantern', 560, 180, 'Ooh, red! Red is for good luck.');
  await place('Red lantern', 760, 170, 'Ooh, red! Red is for good luck.');
  await place('Table', 560, 520, 'My feet say thank you.');
  await place('Fireworks', 640, 160, 'BOOM! Did you see that one?');
  await place('Dragon', 800, 480, 'A dragon! Now it is a real party.');
  await place('Goat lantern', 420, 190, '2027 is the Year of the Goat. Hello, goat!');
  await place('Firecrackers', 900, 190, 'It is perfect! Quick, take a photo!');
  await page.getByRole('button', { name: 'Take the photo' }).click();
  await expect(page.getByText('You earned $120. Now you have $240.')).toBeVisible();
  expect(problems).toEqual([]);
});
