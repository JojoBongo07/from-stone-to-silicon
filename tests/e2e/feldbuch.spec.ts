import { readFileSync } from 'node:fs';
import { ANZAHL, expect, feldbuch, gehe, gespeichert, test } from './hilfe.ts';

test('Feldbuch sichern, leeren und wieder einlesen', async ({ page }) => {
  await feldbuch(page, { gelesen: { rad: 1 }, gemerkt: ['seide'], notizen: { rad: 'Achse!' } });
  await gehe(page, 'feldbuch');
  await expect(page.getByText(new RegExp(`^1 von ${ANZAHL} Einträgen gelesen`))).toBeVisible();
  const [datei] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Als Datei sichern' }).click(),
  ]);
  const pfad = await datei.path();
  expect(readFileSync(pfad, 'utf8')).toContain('Achse!');
  await page.getByRole('button', { name: 'Feldbuch leeren' }).click();
  await page.getByRole('button', { name: 'Alles löschen' }).click();
  await expect.poll(async () => (await gespeichert(page)).gemerkt).toEqual([]);
  await page.locator('input[type=file]').setInputFiles(pfad);
  await page.getByRole('button', { name: 'Mit meinem Feldbuch vereinen' }).click();
  await expect.poll(async () => (await gespeichert(page)).gemerkt).toEqual(['seide']);
  await expect(page.getByText('Achse!')).toBeVisible();
});

test('Einstellungen wirken sofort und bleiben', async ({ page }) => {
  await gehe(page, '');
  const px = (): Promise<number> =>
    page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  const normal = await px();
  await page.getByRole('button', { name: 'Menü' }).click();
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('radio', { name: 'Sehr groß' }).click();
  await page.getByRole('switch', { name: 'Bewegung verringern' }).click();
  expect(await px()).toBeGreaterThan(normal * 1.15);
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('main h1')).toBeVisible();
  expect(await px()).toBeGreaterThan(normal * 1.15);
});
