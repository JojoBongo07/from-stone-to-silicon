import {
  ANSICHTEN,
  EPOCHEN,
  expect,
  feldbuch,
  gehe,
  keinTextAbgeschnitten,
  keinUeberlauf,
  test,
} from './hilfe.ts';

for (const a of ANSICHTEN)
  test(`Ansicht „${a || 'Start'}“ steht`, async ({ page }) => {
    await feldbuch(page);
    await gehe(page, a);
    await expect(page.locator('main h1')).toHaveCount(1);
    await page.waitForTimeout(500);
    await keinUeberlauf(page);
    await expect(page).toHaveTitle(/From Stone to Silicon/);
  });

test('alle siebzehn Stationen der Reise lassen sich nacheinander öffnen', async ({ page }) => {
  test.setTimeout(240_000);
  await feldbuch(page);
  await gehe(page, 'reise/schlag');
  const titel = new Set<string>();
  for (const e of EPOCHEN) {
    await expect(page).toHaveURL(new RegExp(`#/reise/${e}`));
    await page.waitForFunction(() => document.querySelector('main canvas'));
    titel.add((await page.locator('main h1').innerText()).trim());
    if (e !== 'silizium')
      await page
        .getByRole('link', { name: /^Weiter/ })
        .first()
        .click();
  }
  expect(titel.size).toBe(17);
});

test('nichts läuft über den Rand, von 320 bis 1920 Bildpunkten und mit sehr großer Schrift', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'rechner', 'Größen werden hier selbst gesetzt');
  test.setTimeout(300_000);
  await feldbuch(page, { einstellungen: { qualitaet: 'niedrig', schrift: 'sehrgross' } });
  for (const [width, height] of [
    [320, 640],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const a of ANSICHTEN) {
      await gehe(page, a);
      await page.waitForTimeout(250);
      await test.step(`${width} × ${height}, ${a || 'Start'}`, async () => {
        await keinUeberlauf(page);
        await keinTextAbgeschnitten(page, `${width} × ${height}, ${a || 'Start'}`);
      });
    }
  }
});

test('jedes Experiment passt auf ein Tablet hochkant und auf ein quer gehaltenes Telefon', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'rechner', 'Größen werden hier selbst gesetzt');
  test.setTimeout(300_000);
  await feldbuch(page);
  await gehe(page, 'werkstatt');
  const ziele = await page
    .locator('main a[href^="#/werkstatt/"]')
    .evaluateAll((l) => [...new Set(l.map((a) => a.getAttribute('href')!))]);
  expect(ziele.length).toBeGreaterThanOrEqual(33);
  for (const [width, height] of [
    [768, 1024],
    [667, 375],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const z of ziele)
      await test.step(`${width} × ${height}, ${z}`, async () => {
        await page.goto(`./${z}`);
        await expect(page.locator('[data-tisch] > *').first(), z).toBeVisible();
        await keinUeberlauf(page);
        await keinTextAbgeschnitten(page, `${width} × ${height}, ${z}`);
        // Hochkant liegt der Tisch über dem Text, quer daneben; beide bekommen einen spürbaren Teil des Bildes
        const tisch = (await page.locator('[data-tisch]').boundingBox())!,
          titel = (await page.locator('main h1').boundingBox())!;
        if (width > height) expect(titel.x, z).toBeGreaterThan(tisch.x + tisch.width);
        else expect(titel.y, z).toBeGreaterThan(tisch.y + tisch.height);
        expect(tisch.height, z).toBeGreaterThan(height * 0.33);
      });
  }
});

test('Telefon quer: Navigation im Kopf, Text neben der Bühne, eine Runde im Tal', async ({ page }, info) => {
  test.skip(info.project.name !== 'rechner', 'Größen werden hier selbst gesetzt');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 740, height: 360 });
  await feldbuch(page);
  await gehe(page, 'reise/antike');
  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
  expect((await nav.boundingBox())!.y).toBeLessThan(10);
  // Die Reise: Der Text beginnt oben und reicht bis zum unteren Rand
  const text = page.getByText('Mittagshitze in Südgallien', { exact: false });
  await expect(text).toBeInViewport({ ratio: 0.3 });
  await page.getByRole('radio', { name: 'Zur gleichen Zeit' }).click();
  await expect(page.getByRole('radio', { name: 'Zur gleichen Zeit' })).toBeChecked();
  // Der Baum: Die Tafel lässt mehr als die Hälfte frei, der gewählte Eintrag liegt darin
  await nav.getByRole('link', { name: 'Baum' }).click();
  await gehe(page, 'baum/rad');
  const tafel = (await page.getByRole('heading', { name: 'Rad und Wagen' }).boundingBox())!;
  expect(tafel.x).toBeGreaterThan(740 * 0.5);
  // Das Tal: Arbeit verteilen und eine Generation weiter, ohne dass etwas verdeckt ist
  await nav.getByRole('link', { name: 'Das Tal' }).click();
  await page.getByRole('button', { name: 'Hier beginnen' }).click();
  await expect(page.getByRole('radio', { name: 'Arbeit' })).toBeChecked();
  await page.getByRole('radio', { name: 'Land' }).click();
  await page.getByRole('radio', { name: 'Arbeit' }).click();
  await page.getByRole('button', { name: 'Eine Generation weiter' }).click();
  await expect(page.locator('[data-kopf] h1 + p')).toHaveText(/2/);
  await keinTextAbgeschnitten(page, 'Tal quer');
});
