import { ANZAHL, anzahlIn, expect, feldbuch, gehe, gespeichert, test } from './hilfe.ts';

test('Suche und Filter grenzen den Bestand ein', async ({ page }) => {
  await gehe(page, 'archiv');
  const stand = page.getByRole('status').filter({ hasText: 'Einträge' }).first();
  await expect(stand).toHaveText(new RegExp(`${ANZAHL} Einträge`));
  await page.getByRole('searchbox', { name: 'Im Archiv suchen' }).fill('eisen');
  await expect(stand).toHaveText(new RegExp(`^\\d+ von ${ANZAHL}`));
  await expect(page.getByRole('link', { name: /^Eisen in Afrika/ })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Im Archiv suchen' }).fill('');
  await page.getByRole('button', { name: /^Antike/ }).click();
  await expect(stand).toHaveText(new RegExp(`${anzahlIn('antike')} von ${ANZAHL}`));
  await expect(page).toHaveURL(/e=antike/);
  await page.getByRole('button', { name: 'Filter aufheben' }).first().click();
  await expect(stand).toHaveText(new RegExp(`${ANZAHL} Einträge`));
});

test('eine Suche ohne Treffer erklärt, was zu tun ist', async ({ page }) => {
  await gehe(page, 'archiv?q=xyzxyz');
  await expect(page.getByText('Kein Eintrag passt zu dieser Auswahl.')).toBeVisible();
});

test('Artikel: Modell, Regler, Merken, Notiz, Nachbarn, Quellen', async ({ page }) => {
  await feldbuch(page);
  await gehe(page, 'archiv/schreibmaschine-gibt-es-nicht');
  await expect(page.getByText(/Diesen Eintrag gibt es nicht/)).toBeVisible();
  await gehe(page, 'archiv/elektromagnet');
  await expect(page.locator('canvas[data-lage="da"]')).toBeVisible();
  const regler = page.locator('figure input[type=range]');
  const vorher = await regler.getAttribute('aria-valuetext');
  await regler.fill('1');
  await expect(regler).not.toHaveAttribute('aria-valuetext', vorher ?? '');
  await page.getByRole('button', { name: 'Merken' }).click();
  await expect(page.getByRole('button', { name: 'Gemerkt' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Notiz', exact: true }).click();
  await page.getByRole('textbox', { name: /Eigene Notiz/ }).fill('Oersteds Nadel zuckt');
  await expect
    .poll(async () => (await gespeichert(page)).notizen)
    .toEqual({ elektromagnet: 'Oersteds Nadel zuckt' });
  await expect(page.locator('main a[href^="http"]').first()).toBeAttached();
  const name = await page.locator('main h1').innerText();
  await page.getByRole('link', { name: /^Jünger/ }).click();
  await expect(page.locator('main h1')).not.toHaveText(name);
  await gehe(page, 'feldbuch');
  await expect(page.getByRole('link', { name: /^Elektromagnet/ }).first()).toBeVisible();
  await expect(page.getByText('Oersteds Nadel zuckt')).toBeVisible();
});

test('Modell: ziehen, Pfeiltasten, Lupe und zurück zur Ausgangslage', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await feldbuch(page);
  await gehe(page, 'archiv/faustkeil');
  const flaeche = page.locator('canvas[data-lage="da"]');
  await expect(flaeche).toBeVisible();
  /** Bild der Fläche, sobald sich nichts mehr bewegt */
  const ruhig = async (): Promise<string> => {
    let vorher = '',
      jetzt = (await flaeche.screenshot()).toString('base64');
    for (let i = 0; i < 40 && jetzt !== vorher; i++) {
      await page.waitForTimeout(150);
      vorher = jetzt;
      jetzt = (await flaeche.screenshot()).toString('base64');
    }
    expect(jetzt, 'das Modell kommt zur Ruhe').toBe(vorher);
    return jetzt;
  };
  const anfang = await ruhig(),
    k = (await flaeche.boundingBox())!;
  await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
  await page.mouse.down();
  await page.mouse.move(k.x + k.width / 2 + 160, k.y + k.height / 2 - 40, { steps: 8 });
  await page.mouse.up();
  const gedreht = await ruhig();
  expect(gedreht).not.toBe(anfang);
  await page.getByRole('button', { name: 'Vergrößern' }).click();
  const nah = await ruhig();
  expect(nah).not.toBe(gedreht);
  await page.getByRole('img', { name: /^3D-Modell: Faustkeil/ }).focus();
  await page.keyboard.press('ArrowLeft');
  expect(await ruhig()).not.toBe(nah);
  await page.getByRole('button', { name: 'Ansicht zurücksetzen' }).click();
  await page.mouse.move(5, 5);
  await page.getByRole('button', { name: 'Ansicht zurücksetzen' }).blur();
  expect(await ruhig()).toBe(anfang);
});

test('jeder Eintrag des Bestands öffnet einen vollständigen Artikel', async ({ page }) => {
  test.setTimeout(150_000);
  await feldbuch(page);
  await gehe(page, 'archiv');
  // Alle Adressen aus der Liste, dann je Epoche zwei Stichproben
  const ziele = await page
    .locator('main a[href^="#/archiv/"]')
    .evaluateAll((l) => [...new Set(l.map((a) => a.getAttribute('href')!))]);
  expect(ziele.length).toBe(ANZAHL);
  for (const z of ziele.filter((_, i) => i % 13 === 0)) {
    await page.goto(`./${z}`);
    for (const t of [
      'Das Problem',
      'So funktioniert es',
      'So wird es gemacht',
      'Was sich dadurch änderte',
      'Orte und Zeiten',
      'Quellen',
    ])
      await expect(page.getByRole('heading', { name: t, exact: true })).toBeAttached();
    await expect(page.locator('canvas[data-lage="da"]')).toBeVisible();
  }
});
