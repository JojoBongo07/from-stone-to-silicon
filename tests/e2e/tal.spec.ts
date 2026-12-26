import { readFileSync } from 'node:fs';
import { expect, feldbuch, gehe, test } from './hilfe.ts';
import type { Page } from '@playwright/test';

test.beforeEach(({ page }) => feldbuch(page));

async function beginne(page: Page): Promise<void> {
  await gehe(page, 'tal');
  await page.getByRole('button', { name: 'Hier beginnen' }).click();
  await expect(page.getByRole('button', { name: 'Eine Generation weiter' })).toBeVisible();
}
/** Eine Generation weiter; Ereignisse werden mit der ersten freien Antwort entschieden */
async function generation(page: Page): Promise<void> {
  const weiter = page.getByRole('button', { name: 'Eine Generation weiter' });
  if (!(await weiter.isEnabled().catch(() => false)) || (await page.getByRole('button', { name: 'Erst entscheiden' }).count())) {
    const wahl = page.locator('[data-ereignis] button:enabled').first();
    if (await wahl.count()) await wahl.click();
  }
  await weiter.click({ timeout: 5000 });
}

test('Hände umverteilen ändert die Vorausschau', async ({ page }) => {
  await beginne(page);
  await expect(page.getByText('Alle verteilt')).toBeVisible();
  await page.getByRole('button', { name: 'Versuchen: eine Hand weniger' }).click();
  await expect(page.getByText('Eine Hand ist frei')).toBeVisible();
  await page.getByRole('button', { name: 'Sammeln: eine Hand mehr' }).click();
  await expect(page.getByLabel('Sammeln: 5 Hände').or(page.getByText('Sammeln: 5 Hände')).first()).toBeAttached();
  await expect(page.getByText('Alle verteilt')).toBeVisible();
});

test('Spielstand überlebt Neuladen, Sichern, Löschen und Einlesen', async ({ page }) => {
  await beginne(page);
  await generation(page);
  const url = page.url();
  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(page.getByRole('button', { name: 'Eine Generation weiter' }).or(page.getByRole('button', { name: 'Erst entscheiden' })).first()).toBeVisible();
  await page.getByRole('button', { name: 'Spielstand' }).first().click();
  const [datei] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Spielstand sichern' }).click()]);
  const pfad = await datei.path();
  expect(JSON.parse(readFileSync(pfad, 'utf8'))).toBeTruthy();
  await gehe(page, 'tal');
  await page.getByRole('button', { name: /^Spielstand löschen/ }).first().click();
  await page.getByRole('button', { name: 'Löschen', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Spielstand löschen/ })).toHaveCount(0);
  await page.locator('input[type=file]').setInputFiles(pfad);
  await expect(page.getByText('Spielstand eingelesen.')).toBeVisible();
});

test('eine fremde Datei wird freundlich abgelehnt', async ({ page }) => {
  await gehe(page, 'tal');
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hallo":1}') });
  await expect(page.getByText('Diese Datei enthält keinen Spielstand aus dem Tal.')).toBeVisible();
});
