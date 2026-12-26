import { ANSICHTEN, EPOCHEN, expect, feldbuch, gehe, keinUeberlauf, test } from './hilfe.ts';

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
    if (e !== 'silizium') await page.getByRole('link', { name: /^Weiter/ }).first().click();
  }
  expect(titel.size).toBe(17);
});

test('kein seitlicher Überlauf von 320 bis 1920 Bildpunkten, auch bei sehr großer Schrift', async ({ page }, info) => {
  test.skip(info.project.name !== 'rechner', 'Größen werden hier selbst gesetzt');
  test.setTimeout(240_000);
  await feldbuch(page, { einstellungen: { qualitaet: 'niedrig', schrift: 'sehrgross' } });
  for (const [width, height] of [[320, 640], [768, 1024], [1024, 768], [1920, 1080]] as const) {
    await page.setViewportSize({ width, height });
    for (const a of ANSICHTEN) {
      await gehe(page, a);
      await page.waitForTimeout(250);
      await test.step(`${width} Bildpunkte, ${a || 'Start'}`, () => keinUeberlauf(page));
    }
  }
});
