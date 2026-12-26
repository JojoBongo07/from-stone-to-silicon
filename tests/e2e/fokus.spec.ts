import { expect, feldbuch, gehe, test } from './hilfe.ts';

/**
 * Wer mit der Tastatur unterwegs ist, muss sehen, wo er steht. Schnittkanten (`clip-path`), Rollkästen und
 * übereinanderliegende Flächen können einen Fokusrahmen verschlucken, obwohl er im Stylesheet steht.
 * Deshalb wird hier das Bild verglichen: einmal mit, einmal ohne Fokus.
 */
const SEITEN = [
  '',
  'archiv',
  'archiv/rad',
  'feldbuch',
  'werkstatt',
  'werkstatt/rohstoffe',
  'werkstatt/weben',
  'tal',
  'karte',
  'baum/rad',
] as const;

for (const ziel of SEITEN)
  test(`Fokusrahmen sind zu sehen: „${ziel || 'Start'}“`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await feldbuch(page);
    await gehe(page, ziel);
    await page.waitForTimeout(800);
    const gesehen = new Set<string>(),
      blind: string[] = [],
      { width, height } = page.viewportSize()!;
    for (let i = 0; i < 45; i++) {
      await page.keyboard.press('Tab');
      const e = await page.evaluate(() => {
        const a = document.activeElement as HTMLElement | null;
        if (!a || a === document.body) return null;
        const nr = (a.dataset.nr ??= String(document.querySelectorAll('[data-nr]').length)),
          r = a.getBoundingClientRect();
        return {
          nr,
          name: `${a.tagName.toLowerCase()} ${(a.getAttribute('aria-label') ?? a.textContent ?? '').trim().slice(0, 60)}`,
          x: r.x,
          y: r.y,
          b: r.width,
          h: r.height,
        };
      });
      if (!e) continue;
      if (gesehen.has(e.nr)) break;
      gesehen.add(e.nr);
      // Das Rahmenfeld eines Auswahlknopfs liegt oft um seine Beschriftung, daher reichlich Rand
      const x = Math.max(0, e.x - 14),
        y = Math.max(0, e.y - 14),
        clip = { x, y, width: Math.min(width - x, e.b + 28), height: Math.min(height - y, e.h + 28) };
      if (clip.width < 4 || clip.height < 4) continue;
      const mit = await page.screenshot({ clip });
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      const ohne = await page.screenshot({ clip });
      await page.evaluate(
        (nr) => document.querySelector<HTMLElement>(`[data-nr="${nr}"]`)?.focus({ preventScroll: true }),
        e.nr,
      );
      if (mit.equals(ohne)) blind.push(e.name);
    }
    expect(gesehen.size, 'die Seite hat Ziele für die Tastatur').toBeGreaterThan(8);
    expect(blind, 'Ziele ohne sichtbaren Rahmen').toEqual([]);
  });
