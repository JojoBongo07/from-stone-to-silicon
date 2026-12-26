import { test as roh } from '@playwright/test';
import { SCHLUESSEL, expect, feldbuch, gehe, test } from './hilfe.ts';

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
  // Statt der Szene steht ihr Standbild da
  const bild = page.locator('main img[alt^="Dreidimensionaler Schauplatz"]');
  await expect(bild).toBeVisible();
  expect(await bild.evaluate((b) => (b as HTMLImageElement).naturalWidth)).toBeGreaterThan(900);
  await gehe(page, 'archiv/rad');
  await expect(page.getByRole('heading', { name: 'Das Problem' })).toBeVisible();
  await gehe(page, 'werkstatt/flaschenzug');
  await expect(page.getByRole('heading', { name: 'Aufgaben' })).toBeVisible();
  await gehe(page, 'tal');
  await page.getByRole('button', { name: 'Hier beginnen' }).click();
  await expect(page.getByRole('button', { name: 'Eine Generation weiter' })).toBeVisible();
});

test('verstümmelte und erfundene Adressen führen nie zu einem Absturz', async ({ page }) => {
  await feldbuch(page);
  const titel = page.locator('main h1').first();
  // Unbekanntes in den Parametern zählt nicht, die Ansicht steht trotzdem da
  for (const [ziel, name] of [
    ['baum?pfad=gibtsnicht', 'Technologiebaum'],
    ['baum?pfad=heilen&s=abc', 'Technologiebaum'],
    ['baum?pfad=heilen&s=1.5', 'Technologiebaum'],
    ['baum?pfad=heilen&s=-99', 'Technologiebaum'],
    ['baum?von=gibtsnicht&bis=constructor', 'Technologiebaum'],
    ['baum/constructor', 'Technologiebaum'],
    ['karte?j=abc', 'Weltkarte'],
    ['karte?j=99999999', 'Weltkarte'],
    ['karte/constructor?ansicht=unfug', 'Weltkarte'],
    ['archiv?k=unfug&e=constructor&r=.&a=..&m=x', 'Archiv'],
    ['quellen?art=constructor', 'Quellen'],
    ['reise/constructor', 'Erste Schläge'],
    // Unbekannte Kennungen im Pfad der Adresse melden sich als nicht gefunden
    ['archiv/constructor', 'Seite nicht gefunden'],
    ['archiv/%E0%A4%A', 'Seite nicht gefunden'],
    ['werkstatt/constructor', 'Seite nicht gefunden'],
    ['tal/constructor', 'Dieses Tal gibt es nicht mehr'],
    ['constructor', 'Seite nicht gefunden'],
  ] as const) {
    await page.goto('./#/ueber');
    await expect(titel).toHaveText('Über das Projekt');
    await page.goto(`./#/${ziel}`);
    await expect(titel, ziel).toHaveText(name);
    await expect(page.getByText('Hier ist etwas gebrochen'), ziel).toHaveCount(0);
  }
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

roh('fehlt das Programmstück einer Ansicht, hilft der angebotene Knopf', async ({ page }) => {
  let kaputt = true;
  await page.route(/assets\/Karte-.*\.js/, (r) => (kaputt ? r.abort() : r.continue()));
  await page.goto('./#/archiv');
  await expect(page.locator('main h1')).toHaveText('Archiv');
  await page.evaluate(() => (location.hash = '#/karte'));
  await expect(page.getByRole('heading', { name: 'Hier ist etwas gebrochen' })).toBeVisible();
  // Die übrige Anwendung bleibt benutzbar, auch ohne diese Ansicht
  await page.getByRole('link', { name: 'Zur Startseite' }).click();
  await expect(page.locator('main h1')).toContainText('Vom Stein');
  await page.evaluate(() => (location.hash = '#/karte'));
  await expect(page.getByRole('heading', { name: 'Hier ist etwas gebrochen' })).toBeVisible();
  kaputt = false;
  await page.getByRole('button', { name: 'Erneut versuchen' }).click();
  await expect(page.locator('main h1')).toHaveText('Weltkarte');
});
