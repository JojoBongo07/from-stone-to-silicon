import { test as roh } from '@playwright/test';
import { SCHLUESSEL, expect, gehe, test } from './hilfe.ts';

test('beschädigte Speicherstände halten den Start nicht auf', async ({ page }) => {
  await page.addInitScript((k) => {
    localStorage.setItem(k, '{"version":1,"gelesen":[1,2],"einstellungen":"x"');
    localStorage.setItem('stein-silizium:tal', '{"kaputt":true}');
  }, SCHLUESSEL);
  await gehe(page, 'feldbuch');
  await expect(page.locator('main h1')).toHaveText('Feldbuch');
  await gehe(page, 'tal');
  await expect(page.getByRole('button', { name: 'Hier beginnen' })).toBeVisible();
});

test('ohne WebGL bleiben Texte, Karten und Fundstücke benutzbar', async ({ page }) => {
  await page.addInitScript(() => {
    const alt = HTMLCanvasElement.prototype.getContext as (
      this: HTMLCanvasElement,
      art: string,
      o?: unknown,
    ) => unknown;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, art: string, o?: unknown) {
      return art.startsWith('webgl') ? null : alt.call(this, art, o);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await gehe(page, 'reise/eisen');
  await expect(page.getByText(/Dein Browser zeigt gerade keine 3D-Grafik/)).toBeVisible();
  await gehe(page, 'archiv/rad');
  await expect(page.getByRole('heading', { name: 'Das Problem' })).toBeVisible();
  await gehe(page, 'werkstatt/flaschenzug');
  await expect(page.getByRole('heading', { name: 'Aufgaben' })).toBeVisible();
  await gehe(page, 'tal');
  await page.getByRole('button', { name: 'Hier beginnen' }).click();
  await expect(page.getByRole('button', { name: 'Eine Generation weiter' })).toBeVisible();
});

// Hier sind Netzfehler in der Konsole erwartet, darum ohne die strenge Prüfung
roh('fällt beim Nachladen das Netz aus, lässt sich die Seite neu versuchen', async ({ page }) => {
  let kaputt = true;
  await page.route(/assets\/artikel-.*\.js/, (r) => (kaputt ? r.abort() : r.continue()));
  await page.goto('./#/archiv/rad');
  const nochmal = page.getByRole('button', { name: /noch einmal|erneut|neu laden/i }).first();
  await expect(nochmal).toBeVisible();
  kaputt = false;
  await nochmal.click();
  await expect(page.getByRole('heading', { name: 'Das Problem' })).toBeVisible();
});
