import { expect, feldbuch, gehe, test } from './hilfe.ts';

/** Überlässt die Seite Regler und Auswahlfelder dem Browser, sehen sie in jedem anders aus, in WebKit bis zur Unlesbarkeit. */
test('Regler und Auswahlfelder tragen überall das Aussehen der Seite', async ({ page }) => {
  test.setTimeout(120_000);
  await feldbuch(page);
  for (const ziel of [
    'archiv',
    'archiv/smartphone',
    'baum',
    'karte',
    'werkstatt/flaschenzug',
    'werkstatt/materialvergleich',
    'werkstatt/prozessor',
  ]) {
    await gehe(page, ziel);
    if (ziel === 'baum') await page.getByRole('button', { name: 'Filter' }).first().click();
    const felder = page.locator('main select, main input[type="range"]');
    // Der Regler am Ausstellungsstück kommt erst mit dem fertigen Modell
    await expect(felder.first(), ziel).toBeAttached({ timeout: 30_000 });
    const fremd = await felder.evaluateAll((l) =>
      l.filter((e) => getComputedStyle(e).appearance !== 'none').map((e) => e.outerHTML.slice(0, 90)),
    );
    expect(fremd, ziel).toEqual([]);
  }
});
