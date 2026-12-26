import { expect, feldbuch, gehe, gespeichert, test } from './hilfe.ts';

test.beforeEach(({ page }) => feldbuch(page));

test('Pfeiltasten wechseln die Station, der Besuch wird vermerkt', async ({ page }) => {
  await gehe(page, 'reise/erz');
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#\/reise\/eisen/);
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/#\/reise\/erz/);
  await expect.poll(async () => (await gespeichert(page)).stationen as string[]).toContain('erz');
});

test('Tafel: Weltkarte der gleichen Zeit und Vergleich', async ({ page }) => {
  await gehe(page, 'reise/wege');
  await page.getByRole('radio', { name: 'Zur gleichen Zeit' }).click();
  await expect(
    page
      .getByRole('img', { name: /Weltkarte der gleichzeitigen Funde/ })
      .or(page.getByLabel('Weltkarte der gleichzeitigen Funde'))
      .first(),
  ).toBeVisible();
  const v = page.getByRole('radio', { name: 'Vergleich' });
  if (await v.count()) {
    await v.click();
    await expect(v).toBeChecked();
  }
});

test('ein Fundstück öffnet seine Karte und führt zum Artikel', async ({ page }) => {
  await gehe(page, 'reise/eisen');
  await page.getByRole('button', { name: /^Stahl/ }).click();
  await page.getByRole('link', { name: 'Eintrag lesen' }).first().click();
  await expect(page).toHaveURL(/#\/archiv\/stahl/);
});

test('Zeitleiste: gestaucht und maßstäblich', async ({ page }) => {
  await gehe(page, 'reise/dampf');
  await page.getByRole('radio', { name: 'Maßstäblich' }).click();
  await expect(page.getByText(/Maßstäblich passen alle Stationen ab/)).toBeVisible();
  await page.getByRole('radio', { name: 'Gestaucht' }).click();
  await page
    .getByRole('navigation', { name: 'Zeitleiste' })
    .getByRole('link', { name: /^Straßen, Räder, Reiche/ })
    .click();
  await expect(page).toHaveURL(/#\/reise\/antike/);
});

test('Ziehen dreht den Schauplatz, eine Marke öffnet ihre Karte, das Mausrad reist weiter', async ({
  page,
}) => {
  await gehe(page, 'reise/erz');
  const marke = page.locator('main button[data-da="1"]').first();
  await expect(marke).toBeVisible();
  const x = (): Promise<number> => marke.evaluate((e) => parseFloat((e as HTMLElement).style.translate));
  // Erst nach der Kamerafahrt; ein leises Schwanken bleibt
  await expect
    .poll(async () => {
      const a = await x();
      await page.waitForTimeout(400);
      return Math.abs(a - (await x()));
    })
    .toBeLessThan(4);
  const vorher = await x();
  await page.mouse.move(300, 640);
  await page.mouse.down();
  await page.mouse.move(520, 640, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await x()) - vorher)).toBeGreaterThan(25);
  await expect(page).toHaveURL(/#\/reise\/erz/);
  const name = await marke.innerText();
  await marke.click();
  const karte = page.getByRole('complementary', { name });
  await expect(karte.getByRole('link', { name: 'Eintrag lesen' })).toBeVisible();
  await karte.getByRole('button', { name: 'Schließen' }).click();
  await expect(karte).toHaveCount(0);
  await page.mouse.move(300, 640);
  await page.mouse.wheel(0, 240);
  await expect(page).toHaveURL(/#\/reise\/eisen/);
});
