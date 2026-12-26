import { expect, feldbuch, gehe, gespeichert, test } from './hilfe.ts';

test('Eintrag wählen, Vorläufer zeigen, zum Artikel gehen', async ({ page }) => {
  await gehe(page, 'baum');
  const feld = page.getByRole('combobox', { name: 'Eintrag im Baum suchen' });
  await feld.fill('smartph');
  await page
    .getByRole('option', { name: /Smartphone/ })
    .first()
    .click();
  await expect(page).toHaveURL(/#\/baum\/smartphone/);
  const tafel = page.getByRole('region', { name: 'Smartphone' });
  await tafel.getByRole('button', { name: /\d+ Vorläufer/ }).click();
  await expect(page).toHaveURL(/zug=/);
  await tafel.getByRole('link', { name: 'Eintrag lesen' }).click();
  await expect(page).toHaveURL(/#\/archiv\/smartphone/);
});

test('mit den Pfeiltasten von Eintrag zu Eintrag', async ({ page }) => {
  await gehe(page, 'baum/rad');
  const baum = page.getByRole('application');
  await baum.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page).not.toHaveURL(/#\/baum\/rad$/);
  const url = page.url();
  await page.keyboard.press('ArrowLeft');
  await expect(page).not.toHaveURL(url);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/archiv\//);
});

test('ein Pfad lässt sich bis zum Ende gehen und steht danach im Feldbuch', async ({ page }) => {
  await feldbuch(page);
  await gehe(page, 'baum');
  await page.getByRole('button', { name: 'Pfade' }).click();
  await page.getByRole('link', { name: /^Vom Faden zum Algorithmus/ }).click();
  await expect(page).toHaveURL(/pfad=faden-zum-algorithmus/);
  const vor = page.getByRole('button', { name: 'Nächster Schritt' });
  for (let i = 0; i < 30 && (await vor.isEnabled()); i++) await vor.click();
  await expect.poll(async () => (await gespeichert(page)).pfade).toEqual(['faden-zum-algorithmus']);
});

test('Verbindung zwischen zwei Einträgen', async ({ page }) => {
  await gehe(page, 'baum?von=feuernutzung&bis=gps');
  await expect(page.getByText(/Eine durchgehende Linie über \d+ Schritte|Keine direkte Linie/)).toBeVisible();
  await page.getByRole('button', { name: 'Richtung tauschen' }).click();
  await expect(page).toHaveURL(/von=gps&bis=feuernutzung/);
});

test('Filter dämpft und meldet die Zahl der Treffer', async ({ page }) => {
  await gehe(page, 'baum?k=medizin');
  await expect(page.getByRole('status').filter({ hasText: /\d+ Einträge hervorgehoben/ })).toBeVisible();
  await page.getByRole('button', { name: 'Filter aufheben' }).click();
  await expect(page).not.toHaveURL(/k=medizin/);
});

test('Ziehen und Mausrad bewegen den Baum', async ({ page }) => {
  await gehe(page, 'baum');
  const c = page.locator('main canvas').first(),
    bild = (): Promise<string> => c.evaluate((e) => (e as HTMLCanvasElement).toDataURL().slice(-4000));
  await page.waitForTimeout(500);
  const a = await bild();
  await page.mouse.move(640, 420);
  await page.mouse.wheel(0, -600);
  await page.waitForTimeout(500);
  const b = await bild();
  expect(b).not.toBe(a);
  await page.mouse.down();
  await page.mouse.move(420, 360, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  expect(await bild()).not.toBe(b);
});

test('eine angeklickte Verbindung nennt beide Enden, ihre Art und die Begründung', async ({ page }) => {
  await gehe(page, 'baum');
  const c = page.locator('main canvas').first(),
    dialog = page.getByRole('dialog', { name: /Nachgewiesen|Technisch|Parallel|Plausibel/i });
  await page.mouse.move(700, 430);
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -300);
  await page.waitForTimeout(400);
  // Zwischen den Spalten laufen nur Linien: absuchen, bis der Zeiger eine findet
  suche: for (let y = 200; y < 700; y += 26)
    for (let x = 200; x < 1100; x += 34) {
      await page.mouse.move(x, y);
      if ((await c.evaluate((e) => (e as HTMLElement).style.cursor)) !== 'pointer') continue;
      const url = page.url();
      await page.mouse.click(x, y);
      if (await dialog.isVisible()) break suche;
      if (page.url() !== url) await gehe(page, 'baum');
    }
  await expect(dialog).toBeVisible();
  const enden = dialog.getByRole('button');
  await expect(enden).toHaveCount(3);
  expect((await dialog.locator('p.lese').innerText()).length).toBeGreaterThan(15);
  await enden.first().click();
  await expect(page).toHaveURL(/#\/baum\/[a-z0-9-]+/);
});
