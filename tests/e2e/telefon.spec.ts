import { expect, feldbuch, gehe, keinUeberlauf, test } from './hilfe.ts';

test.beforeEach(({ page }) => feldbuch(page));

test('untere Leiste führt durch die Bereiche', async ({ page }) => {
  await gehe(page, '');
  const leiste = page.getByRole('navigation', { name: 'Hauptnavigation' });
  for (const [name, ziel] of [
    ['Baum', 'baum'],
    ['Archiv', 'archiv'],
    ['Werkstatt', 'werkstatt'],
    ['Das Tal', 'tal'],
    ['Reise', 'reise'],
  ] as const) {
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
  await page
    .getByRole('link', { name: /^Weiter/ })
    .first()
    .tap();
  await expect(page).toHaveURL(/#\/reise\/eisen/);
  await keinUeberlauf(page);
});

test('das Tal lässt sich mit dem Finger spielen', async ({ page }) => {
  await gehe(page, 'tal');
  await page.getByRole('button', { name: 'Hier beginnen' }).tap();
  await expect(page.getByRole('button', { name: 'Eine Generation weiter' })).toBeVisible();
  await keinUeberlauf(page);
});

test('Baum: zwei Finger zoomen, ein Finger schiebt', async ({ page }) => {
  await gehe(page, 'baum');
  const c = page.locator('main canvas').first(),
    cdp = await page.context().newCDPSession(page);
  const bild = (): Promise<string> => c.evaluate((e) => (e as HTMLCanvasElement).toDataURL().slice(-6000));
  const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', p: [number, number][]): Promise<unknown> =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
  await page.waitForTimeout(600);
  const a = await bild();
  await finger('touchStart', [
    [180, 420],
    [230, 420],
  ]);
  for (let i = 1; i <= 8; i++)
    await finger('touchMove', [
      [180 - i * 12, 420],
      [230 + i * 12, 420],
    ]);
  await finger('touchEnd', []);
  await page.waitForTimeout(500);
  const b = await bild();
  expect(b, 'Spreizen vergrößert').not.toBe(a);
  await finger('touchStart', [[200, 480]]);
  for (let i = 1; i <= 8; i++) await finger('touchMove', [[200 - i * 14, 480 - i * 10]]);
  await finger('touchEnd', []);
  await page.waitForTimeout(700);
  expect(await bild(), 'Wischen verschiebt').not.toBe(b);
  await expect(page).toHaveURL(/#\/baum$/);
});

test('Reise: waagerechtes Wischen dreht den Schauplatz', async ({ page }) => {
  await gehe(page, 'reise/erz');
  const marke = page.locator('main button[data-da="1"]').first(),
    cdp = await page.context().newCDPSession(page);
  await expect(marke).toBeVisible();
  const lage = (): Promise<string> => marke.evaluate((e) => (e as HTMLElement).style.translate);
  await expect
    .poll(async () => {
      const a = await lage();
      await page.waitForTimeout(300);
      return a === (await lage());
    })
    .toBe(true);
  const vorher = await lage(),
    flaeche = (await page.locator('main canvas').first().boundingBox())!,
    y = flaeche.y + flaeche.height * 0.8;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y }] });
  for (let i = 1; i <= 8; i++)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 120 + i * 18, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(lage).not.toBe(vorher);
  await expect(page).toHaveURL(/#\/reise\/erz/);
});

test('kein Experiment wird breiter als das Gerät, die Leiste unten bleibt im Bild', async ({ page }) => {
  test.setTimeout(180_000);
  await gehe(page, 'werkstatt');
  const ziele = await page
    .locator('main a[href^="#/werkstatt/"]')
    .evaluateAll((l) => [...new Set(l.map((a) => a.getAttribute('href')!))]);
  expect(ziele.length).toBeGreaterThanOrEqual(33);
  for (const z of ziele) {
    await page.goto(`./${z}`);
    await expect(page.locator('[data-tisch] > *').first(), z).toBeVisible();
    await test.step(z, () => keinUeberlauf(page));
    await expect(
      page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link', { name: 'Das Tal' }),
      z,
    ).toBeInViewport();
  }
});

test('Eingabefelder sind so groß, dass Safari beim Antippen nicht hineinzoomt', async ({ page }) => {
  for (const ziel of [
    'archiv',
    'baum',
    'karte',
    'quellen',
    'werkstatt/prozessor',
    'werkstatt/sprachmodell',
  ]) {
    await gehe(page, ziel);
    const felder = page.locator('main :is(input:not([type="range"], [type="checkbox"]), select, textarea)');
    await expect(felder.first()).toBeAttached();
    const klein = await felder.evaluateAll((l) =>
      l.filter((f) => parseFloat(getComputedStyle(f).fontSize) < 16).map((f) => f.outerHTML.slice(0, 80)),
    );
    expect(klein, ziel).toEqual([]);
  }
});
