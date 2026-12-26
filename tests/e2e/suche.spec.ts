import { expect, gehe, test } from './hilfe.ts';

test('globale Suche: Tastenkürzel, Pfeiltasten, Eingabe, Escape', async ({ page }) => {
  await gehe(page, '');
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Suche' }),
    feld = dialog.getByRole('combobox');
  await expect(feld).toBeFocused();
  await feld.fill('dampf');
  await expect(dialog.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(dialog.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.keyboard.press('/');
  await expect(feld).toBeFocused();
  await feld.fill('dampfmaschine');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/archiv\/dampfmaschine/);
  await expect(page.locator('main h1')).toHaveText('Dampfmaschine');
});

test('findet Personen, Orte und Umschreibungen ohne Umlaute', async ({ page }) => {
  await gehe(page, '');
  for (const [frage, treffer] of [
    ['Gutenberg', /Buchdruck/],
    ['Lovelace', /Analytische Maschine/],
    ['muehle', /mühle/i],
    ['handy', /Smartphone|Mobil/],
  ] as const) {
    await page.keyboard.press('Control+k');
    await page.getByRole('dialog', { name: 'Suche' }).getByRole('combobox').fill(frage);
    await expect(page.getByRole('option', { name: treffer }).first(), frage).toBeVisible();
    await page.keyboard.press('Escape');
  }
});

test('die Zurück-Taste nimmt offene Fenster mit', async ({ page }) => {
  await gehe(page, 'archiv/rad');
  await gehe(page, 'archiv/papier');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog', { name: 'Suche' })).toBeVisible();
  await page.goBack();
  await expect(page.locator('main h1')).toHaveText('Rad und Wagen');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  // Danach lässt sich die Seite wieder bedienen und die Suche erneut öffnen
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog', { name: 'Suche' }).getByRole('combobox')).toBeFocused();
});
