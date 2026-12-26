import { expect, feldbuch, gehe, gespeichert, test } from './hilfe.ts';

test.beforeEach(({ page }) => feldbuch(page));

test('jedes Experiment öffnet sich ohne Fehler, mit Aufgaben und Erklärung', async ({ page }) => {
  test.setTimeout(180_000);
  await gehe(page, 'werkstatt');
  const ziele = await page
    .locator('main a[href^="#/werkstatt/"]')
    .evaluateAll((l) => [...new Set(l.map((a) => a.getAttribute('href')!))]);
  expect(ziele.length).toBeGreaterThanOrEqual(33);
  for (const z of ziele) {
    await page.goto(`./${z}`);
    for (const t of ['Aufgaben', 'Was dahintersteckt', 'Vereinfachtes Modell'])
      await expect(page.getByRole('heading', { name: t, exact: true }), `${z}: ${t}`).toBeAttached();
    await expect(page.locator('[data-tisch] > *').first(), z).toBeVisible();
  }
});

test('Flaschenzug nur mit der Tastatur: Aufgabe gelöst, gespeichert, nach dem Neuladen noch da', async ({
  page,
}) => {
  await gehe(page, 'werkstatt/flaschenzug');
  await page.getByRole('radio', { name: /Stein/ }).click();
  const straenge = page.getByRole('slider', { name: 'Tragende Stränge' }),
    seil = page.getByRole('slider', { name: 'Seil einholen' });
  await straenge.focus();
  await page.keyboard.press('End');
  await seil.focus();
  await page.keyboard.press('End');
  await expect
    .poll(
      async () =>
        ((await gespeichert(page)).labore as Record<string, string[]> | undefined)?.flaschenzug?.length ?? 0,
    )
    .toBeGreaterThan(0);
  await page.reload();
  await gehe(page, 'werkstatt');
  await expect(page.getByRole('link', { name: /^Flaschenzug.*[1-3] von 3 Aufgaben gelöst/ })).toBeVisible();
});
