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
const bestand = (
  JSON.parse(readFileSync(new URL('../../src/generated/de/core.json', import.meta.url), 'utf8')) as {
    tech: { id: string; name: string; epoche: string }[];
  }
).tech;
export const ANZAHL = bestand.length;
/** Einträge, deren Name ein Wort mit mindestens so vielen Buchstaben enthält */
export const langeNamen = (ab: number): string[] =>
  bestand.filter((t) => t.name.split(/[^\p{L}]+/u).some((w) => w.length >= ab)).map((t) => t.id);
export const anzahlIn = (epoche: string): number => bestand.filter((t) => t.epoche === epoche).length;

export const ANSICHTEN = [
  '',
  'reise',
  'reise/schlag',
  'reise/silizium',
  'baum',
  'baum/dampfmaschine',
  'archiv',
  'archiv/rad',
  'archiv?m=schubladen',
  'werkstatt',
  'werkstatt/flaschenzug',
  'tal',
  'karte',
  'feldbuch',
  'quellen',
  'ueber',
  'gibtsnicht',
] as const;
export const EPOCHEN = [
  'schlag',
  'feuer',
  'gefuege',
  'saat',
  'erz',
  'eisen',
  'antike',
  'wege',
  'druck',
  'mass',
  'dampf',
  'strom',
  'band',
  'rechnen',
  'orbit',
  'netz',
  'silizium',
] as const;

/** Öffnet eine Ansicht und wartet, bis ihre Überschrift steht, nicht mehr die der vorigen */
export async function gehe(page: Page, ziel: string): Promise<void> {
  const ansicht = ziel.split(/[/?]/)[0] || 'start';
  await page.goto(`./#/${ziel}`);
  await expect(page.locator('main')).toHaveAttribute(
    'data-ansicht',
    ansicht === 'gibtsnicht' ? 'unbekannt' : ansicht,
  );
  // Solange die neue Ansicht lädt, steht die alte noch versteckt im Dokument
  await expect(page.locator('main h1').first()).toBeVisible();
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
export const gespeichert = (page: Page, schluessel = SCHLUESSEL): Promise<Record<string, unknown>> =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as Record<string, unknown>, schluessel);
/** Seite darf nie breiter sein als das Fenster */
export async function keinUeberlauf(page: Page): Promise<void> {
  const zuviel = await page.evaluate(() => {
    const b = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= b + 1) return [];
    // Was in einem beschnittenen oder rollbaren Kasten steckt, verbreitert die Seite nicht
    const beschnitten = (e: Element): boolean => {
      for (let p = e.parentElement; p && p !== document.body; p = p.parentElement)
        if (getComputedStyle(p).overflowX !== 'visible') return true;
      return false;
    };
    const schuld = [...document.querySelectorAll('body *')].filter(
      (e) => e.getBoundingClientRect().right > b + 1 && !beschnitten(e),
    );
    return [
      `Seite ${document.documentElement.scrollWidth} > ${b}`,
      ...schuld
        .slice(-4)
        .map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)}`),
    ];
  });
  expect(zuviel, 'kein seitlicher Überlauf').toEqual([]);
}

/**
 * Kein Text läuft über den Rand seines Kastens hinaus. `keinUeberlauf` sieht das nicht, weil ein Rollkasten
 * den Überstand still verschluckt. Ausgenommen sind Kästen, die seitlich rollen sollen (Tabellen, Auswahlleisten),
 * gekürzte Zeilen mit Auslassungspunkten und die Schilder, die der 3D-Szene folgen.
 */
export async function keinTextAbgeschnitten(page: Page, ziel: string): Promise<void> {
  const suche = (): Promise<string[]> =>
    page.evaluate(() => {
      const raus: string[] = [],
        lauf = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = lauf.nextNode(); n; n = lauf.nextNode()) {
        const e = n.parentElement!,
          text = n.textContent!.trim();
        if (
          !text ||
          e.closest('[data-da], [data-schild], .nur-vorlesen, .sr, option, svg, script, [aria-hidden="true"]')
        )
          continue;
        let k: HTMLElement | null = e;
        while (k && k !== document.body && getComputedStyle(k).overflowX === 'visible') k = k.parentElement;
        const kasten = k && k !== document.body ? k : null,
          bereich = document.createRange();
        bereich.selectNodeContents(n);
        const t = bereich.getBoundingClientRect(),
          r = kasten?.getBoundingClientRect() ?? { left: 0, right: window.innerWidth };
        if (!t.width) continue;
        if (kasten) {
          const stil = getComputedStyle(kasten),
            rollt = /auto|scroll/.test(stil.overflowX) && kasten.scrollWidth > kasten.clientWidth;
          if (
            kasten.clientWidth < 3 ||
            stil.textOverflow === 'ellipsis' ||
            (rollt && (kasten.clientHeight < 90 || kasten.querySelector('table')))
          )
            continue;
        }
        if (t.right > r.right + 1.5 || t.left < r.left - 1.5)
          raus.push(
            `${e.tagName} „${text.slice(0, 40)}“ ${Math.round(t.left)}–${Math.round(t.right)} in ${Math.round(r.left)}–${Math.round(r.right)}`,
          );
      }
      return [...new Set(raus)].slice(0, 5);
    });
  // Direkt nach einem Größenwechsel rechnet der Browser noch um
  await expect.poll(suche, { message: `${ziel}: Text ragt aus seinem Kasten`, timeout: 6000 }).toEqual([]);
}
