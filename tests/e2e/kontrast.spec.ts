import type { Page } from '@playwright/test';
import { expect, feldbuch, gehe, test } from './hilfe.ts';

/**
 * Kontrastmodus des Betriebssystems: Der Browser ersetzt dann alle Farben. Geprüft wird, was dabei leicht
 * verloren geht: ob eine Auswahl noch zu sehen ist und ob jede Schrift auf ihrem Grund lesbar bleibt.
 */
const maengel = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    // Der Browser rechnet jede Schreibweise einer Farbe selbst in Rot, Grün, Blau um
    const rgba = (farbe: string): number[] => {
      c.clearRect(0, 0, 1, 1);
      c.fillStyle = farbe;
      c.fillRect(0, 0, 1, 1);
      return [...c.getImageData(0, 0, 1, 1).data];
    };
    const hell = ([r, g, b]: number[]): number => {
      const [x, y, z] = [r!, g!, b!].map((v) =>
        v / 255 <= 0.04045 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * x! + 0.7152 * y! + 0.0722 * z!;
    };
    const kontrast = (a: number[], b: number[]): number => {
      const [x, y] = [hell(a), hell(b)].sort((p, q) => q - p);
      return (x! + 0.05) / (y! + 0.05);
    };
    // Der Grund hinter einem Element; die Auswahlfarbe des Systems ist oft durchscheinend und wird gemischt
    const grund = (e: Element | null): number[] => {
      if (!e) return rgba('Canvas');
      const f = rgba(getComputedStyle(e).backgroundColor),
        a = f[3]! / 255;
      if (a === 1) return f;
      const unten = grund(e.parentElement);
      return a ? [0, 1, 2].map((i) => f[i]! * a + unten[i]! * (1 - a)) : unten;
    };
    const raus = new Set<string>();
    const lauf = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = lauf.nextNode(); n; n = lauf.nextNode()) {
      const e = n.parentElement!,
        text = n.textContent!.trim();
      if (!text || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (e.closest(':disabled, .sr, .nur-vorlesen, svg, option, script, .sprungmarke')) continue;
      const k = kontrast(rgba(getComputedStyle(e).color), grund(e));
      if (k < 4.5) raus.add(`${e.tagName} „${text.slice(0, 30)}“ nur ${k.toFixed(1)} zu 1`);
    }
    for (const an of document.querySelectorAll(
      '[aria-checked="true"], [aria-pressed="true"], [aria-selected="true"]',
    )) {
      const aus = [...(an.parentElement?.children ?? [])].find((x) =>
        ['checked', 'pressed', 'selected'].some((a) => x.getAttribute(`aria-${a}`) === 'false'),
      );
      if (aus && an.getAttribute('role') !== 'switch' && String(grund(an)) === String(grund(aus)))
        raus.add(
          `Auswahl „${an.textContent.trim() || an.getAttribute('aria-label')}“ sieht aus wie „${aus.textContent.trim()}“`,
        );
    }
    return [...raus].slice(0, 8);
  });

for (const [name, colorScheme] of [
  ['dunkel', 'dark'],
  ['hell', 'light'],
] as const)
  test(`Kontrastmodus ${name}: Auswahl und Schrift bleiben zu erkennen`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ forcedColors: 'active', colorScheme, reducedMotion: 'reduce' });
    await feldbuch(page, { gelesen: { rad: 1 } });
    for (const ziel of [
      '',
      'reise/druck',
      'baum/rad',
      'archiv',
      'archiv/papier',
      'werkstatt',
      'werkstatt/stromkreis',
      'tal',
      'karte',
      'feldbuch',
      'quellen',
      'ueber',
    ]) {
      await gehe(page, ziel);
      await expect.poll(() => maengel(page), { message: ziel || 'Start', timeout: 8000 }).toEqual([]);
    }
  });
