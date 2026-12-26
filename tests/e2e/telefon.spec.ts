import { expect, feldbuch, gehe, keinUeberlauf, test } from './hilfe.ts';

test.beforeEach(({ page }) => feldbuch(page));

test('untere Leiste führt durch die Bereiche', async ({ page }) => {
  await gehe(page, '');
  const leiste = page.getByRole('navigation', { name: 'Hauptnavigation' });
  for (const [name, ziel] of [['Baum', 'baum'], ['Archiv', 'archiv'], ['Werkstatt', 'werkstatt'], ['Das Tal', 'tal'], ['Reise', 'reise']] as const) {
    await leiste.getByRole('link', { name }).tap();
    await expect(page).toHaveURL(new RegExp(`#/${ziel}`));
    await expect(page.locator('main h1').first()).toBeAttached();
  }
});

test('Artikel: Titel auf dem ersten Bildschirm, Hinweis zum Modell aufklappbar', async ({ page }) => {
  await gehe(page, 'archiv/crispr');
  await expect(page.locator('canvas[data-lage="da"]')).toBeVisible();
  await expect(page.locator('main h1')).toBeInViewport();
  await page.getByRole('button', { name: /Was das Modell zeigt/ }).tap();
  await expect(page.getByText(/Die Buchstabenfolge ist ausgedacht/)).toBeVisible();
});

test('Reise: weiter mit dem Finger', async ({ page }) => {
  await gehe(page, 'reise/erz');
  await page.getByRole('link', { name: /^Weiter/ }).first().tap();
  await expect(page).toHaveURL(/#\/reise\/eisen/);
  await keinUeberlauf(page);
});

test('das Tal lässt sich mit dem Finger spielen', async ({ page }) => {
  await gehe(page, 'tal');
  await page.getByRole('button', { name: 'Hier beginnen' }).tap();
  await expect(page.getByRole('button', { name: 'Eine Generation weiter' })).toBeVisible();
  await keinUeberlauf(page);
});
