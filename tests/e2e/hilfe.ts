import { readFileSync } from 'node:fs';
import { expect, test as basis, type Page } from '@playwright/test';

/** Jeder Test schlägt fehl, wenn die Seite einen Fehler wirft oder in die Konsole schreibt. */
export const test = basis.extend<{ sauber: string[] }>({
  sauber: [
    async ({ page }, nutze) => {
      const fehler: string[] = [];
      page.on('pageerror', (e) => fehler.push(`Ausnahme: ${e.message}`));
      page.on('console', (m) => m.type() === 'error' && fehler.push(`Konsole: ${m.text()}`));
      await nutze(fehler);
      expect(fehler, 'keine Fehler auf der Seite').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** Der Bestand, wie ihn `npm run content` gebaut hat; die Tests zählen nicht von Hand mit */
const bestand = (JSON.parse(readFileSync(new URL('../../src/generated/de/core.json', import.meta.url), 'utf8')) as { tech: { id: string; epoche: string }[] }).tech;
export const ANZAHL = bestand.length;
export const anzahlIn = (epoche: string): number => bestand.filter((t) => t.epoche === epoche).length;

export const ANSICHTEN = [
  '', 'reise', 'reise/schlag', 'reise/silizium', 'baum', 'baum/dampfmaschine', 'archiv', 'archiv/rad', 'archiv?m=schubladen',
  'werkstatt', 'werkstatt/flaschenzug', 'tal', 'karte', 'feldbuch', 'quellen', 'ueber', 'gibtsnicht',
] as const;
export const EPOCHEN = ['schlag', 'feuer', 'gefuege', 'saat', 'erz', 'eisen', 'antike', 'wege', 'druck', 'mass', 'dampf', 'strom', 'band', 'rechnen', 'orbit', 'netz', 'silizium'] as const;

/** Öffnet eine Ansicht und wartet, bis ihre Überschrift steht */
export async function gehe(page: Page, ziel: string): Promise<void> {
  await page.goto(`./#/${ziel}`);
  await expect(page.locator('main h1').first()).toBeAttached();
  await expect(page.locator('#start')).toHaveCount(0);
}
export const SCHLUESSEL = 'stein-silizium:feldbuch';
/** Legt vor dem Start ein Feldbuch an; sparsame 3D-Güte hält die Tests ohne Grafikkarte schnell */
export async function feldbuch(page: Page, daten: Record<string, unknown> = {}): Promise<void> {
  await page.addInitScript(
    ([k, d]) => {
      if (!localStorage.getItem(k as string)) localStorage.setItem(k as string, d as string);
    },
    [SCHLUESSEL, JSON.stringify({ version: 1, einstellungen: { qualitaet: 'niedrig' }, ...daten })],
  );
}
export const gespeichert = (page: Page, schluessel = SCHLUESSEL): Promise<Record<string, unknown>> => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as Record<string, unknown>, schluessel);
/** Seite darf nie breiter sein als das Fenster */
export async function keinUeberlauf(page: Page): Promise<void> {
  const zuviel = await page.evaluate(() => {
    const b = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= b + 1) return [];
    // Was in einem beschnittenen oder rollbaren Kasten steckt, verbreitert die Seite nicht
    const beschnitten = (e: Element): boolean => {
      for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true;
      return false;
    };
    const schuld = [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > b + 1 && !beschnitten(e));
    return [`Seite ${document.documentElement.scrollWidth} > ${b}`, ...schuld.slice(-4).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)}`)];
  });
  expect(zuviel, 'kein seitlicher Überlauf').toEqual([]);
}
