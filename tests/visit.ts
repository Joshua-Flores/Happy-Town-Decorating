import type { Page } from '@playwright/test';

/** Makes a character, and stands outside Lantern Street. */
export async function visitGate(page: Page): Promise<void> {
  await page.goto('/?start=lantern-street');
  await page.getByRole('button', { name: "That's me!" }).click();
  await page.getByRole('button', { name: 'Start exploring' }).click();
}

/** Talks to Aunt Mei and goes in, up to the button that starts decorating. */
export async function goIn(page: Page): Promise<void> {
  await visitGate(page);
  await page.getByRole('button', { name: 'Talk to Aunt Mei' }).click();
  await page.getByRole('button', { name: 'Do you want help decorating?' }).click();
  await page.getByRole('button', { name: 'Let’s go in!' }).click();
}
