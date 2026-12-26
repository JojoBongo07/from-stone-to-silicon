import type { Locator, Page } from '@playwright/test';
import { expect, gespeichert } from './hilfe.ts';

/**
 * Handgriffe für die Werkstatt. Die Tests lösen Aufgaben so, wie es ein Besucher täte: mit den
 * sichtbaren Reglern, Schaltern und Knöpfen, mit Maus oder Tastatur. Die Modelle dahinter prüfen
 * die Tests in tests/unit.
 */
export const geloest = async (page: Page, labor: string): Promise<string[]> =>
  ((await gespeichert(page)).labore as Record<string, string[]> | undefined)?.[labor] ?? [];
export const erwarte = (page: Page, labor: string, aufgabe: string, zeit = 20_000): Promise<void> =>
  expect
    .poll(() => geloest(page, labor), { message: `${labor}: ${aufgabe}`, timeout: zeit })
    .toContain(aufgabe);
export const regler = (page: Page, name: string, wert: number): Promise<void> =>
  page.getByRole('slider', { name, exact: true }).fill(String(wert));
export const knopf = (page: Page, name: string): Promise<void> =>
  page.getByRole('button', { name, exact: true }).click();
export const wahl = (page: Page, name: string): Promise<void> =>
  page.getByRole('radio', { name, exact: true }).click();
export const schalter = (page: Page, name: string): Promise<void> =>
  page.getByRole('switch', { name }).click();
/** Stellt einen Schalter auf an oder aus, egal wie er gerade steht */
export async function stelle(page: Page, name: string, an: boolean): Promise<void> {
  const s = page.getByRole('switch', { name });
  if ((await s.getAttribute('aria-checked')) !== String(an)) await s.click();
}
export const befund = async (page: Page): Promise<string> =>
  (await page.locator('p[role=status].lese').innerText()).replace(/\s+/g, ' ');
export const buehne = (page: Page): Locator => page.locator('[data-tisch] [role=img]').first();
export const beschreibung = async (page: Page): Promise<string> =>
  (await buehne(page).getAttribute('aria-label')) ?? '';
/** Eine Zahl aus der Beschreibung der Bühne, zum Beispiel die Stellung des Kolbens */
export const ausBild = async (page: Page, muster: RegExp): Promise<number> =>
  Number((muster.exec(await beschreibung(page))?.[1] ?? 'NaN').replace(',', '.'));
/** Drückt einen Knopf und wartet, bis er wieder bereit ist */
export async function bisFertig(page: Page, name: string, zeit = 40_000): Promise<void> {
  const k = page.getByRole('button', { name, exact: true });
  await k.click();
  await page.waitForTimeout(150);
  await expect(k).toBeEnabled({ timeout: zeit });
}
/** Liest einen Messwert neben der Bühne als Zahl */
export async function messwert(page: Page, name: string): Promise<number> {
  const text = await page
    .locator('dl > div', { has: page.locator('dt', { hasText: name }) })
    .first()
    .locator('dd')
    .innerText();
  return Number(
    (/-?[\d.]+(?:,\d+)?/.exec(text.replace(/[\u202f\u00a0 ]/g, ''))?.[0] ?? 'NaN').replace(',', '.'),
  );
}
