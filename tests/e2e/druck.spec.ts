import type { Page } from '@playwright/test';
import { expect, feldbuch, gehe, test } from './hilfe.ts';

/** Seitenzahl eines gedruckten Blattes; Chromium schreibt je Seite ein eigenes Objekt */
const seiten = async (page: Page): Promise<number> =>
  ((await page.pdf({ format: 'A4' })).toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;

/**
 * Druckfassung: Unterricht braucht Papier. Ohne eigene Regeln stand der Sprunglink über jeder Seite, das 3D-Bild
 * fehlte, und alles unterhalb des Bildschirmrands war weg.
 */
test('Artikel, Schauplatz und Experiment kommen vollständig aufs Papier', async ({ page }) => {
  test.setTimeout(150_000);
  await feldbuch(page);
  // Fundstücke sind zwar Knöpfe, bringen aber Bild und Text mit
  const zuviel = (): Promise<string[]> =>
    page.evaluate(() =>
      [...document.querySelectorAll('nav, header a, button, input, a[href="#inhalt"], [data-schild]')]
        .filter(
          (e) => e.checkVisibility() && !e.matches('header a[href="#/"], [aria-checked="true"], :has(img)'),
        )
        .map((e) => `${e.tagName} ${e.textContent!.trim().slice(0, 30)}`),
    );
  for (const [ziel, letztes, mindestens] of [
    ['archiv/papier', 'Quellen', 4],
    ['reise/druck', 'Der Tag der Menschheit', 2],
    ['werkstatt/dampfmaschine', 'Quellen', 2],
  ] as const) {
    await gehe(page, ziel);
    const h2 = page.getByRole('heading', { name: letztes, level: 2 });
    await expect(h2).toBeAttached();
    await expect(page.locator('main canvas').first()).toBeVisible();
    await expect(page.getByText(/wird aufgebaut|wird geladen/)).toHaveCount(0);
    expect(await seiten(page), ziel).toBeGreaterThanOrEqual(mindestens);

    // Was der Browser vor dem Drucken meldet, löst die Kopie des 3D-Bildes aus
    await page.emulateMedia({ media: 'print' });
    const kopie = page.locator('.druckbild');
    await expect(async () => {
      await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
      await expect(kopie).toBeVisible({ timeout: 500 });
    }, 'Kopie, sobald das 3D-Bild steht').toPass({ timeout: 45_000 });
    // Ein leeres Bild hätte überall denselben Wert
    const farben = await kopie.evaluate((k: HTMLCanvasElement) => {
      const d = k.getContext('2d')!.getImageData(0, 0, k.width, k.height).data;
      const satz = new Set<number>();
      for (let i = 0; i < d.length; i += 4 * 97) satz.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!);
      return satz.size;
    });
    expect(farben, `${ziel}: 3D-Bild`).toBeGreaterThan(50);
    expect(await zuviel(), `${ziel}: keine Bedienung auf dem Papier`).toEqual([]);
    await expect(h2).toBeVisible();
    // Nichts darüber schneidet ab: Der letzte Abschnitt liegt innerhalb des Dokuments
    expect(
      await h2.evaluate((e) => {
        for (let p = e.parentElement; p; p = p.parentElement)
          if (getComputedStyle(p).overflowY !== 'visible' && p.scrollHeight > p.clientHeight + 1)
            return p.className;
        return '';
      }),
      `${ziel}: nichts abgeschnitten`,
    ).toBe('');

    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(kopie).toHaveCount(0);
    await page.emulateMedia({ media: null });
  }
});
