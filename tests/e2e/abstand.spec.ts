import {
  ANSICHTEN,
  EPOCHEN,
  feldbuch,
  gehe,
  keinTextAbgeschnitten,
  keinUeberlauf,
  langeNamen,
  test,
} from './hilfe.ts';

/** WCAG 1.4.12: Wer Zeilen-, Buchstaben- und Wortabstand vergrößert, darf keinen Text verlieren. */
const ABSTAND = `*, *::before, *::after {
  line-height: 1.5 !important;
  letter-spacing: 0.12em !important;
  word-spacing: 0.16em !important;
}
p { margin-bottom: 2em !important; }`;

for (const breite of [1280, 390])
  test(`Vergrößerte Abstände schneiden keinen Text ab, ${breite} Pixel breit`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: breite, height: 844 });
    await feldbuch(page);
    for (const ziel of ANSICHTEN) {
      await gehe(page, ziel);
      await page.addStyleTag({ content: ABSTAND });
      await page.waitForTimeout(600);
      await keinUeberlauf(page);
      await keinTextAbgeschnitten(page, ziel);
    }
  });

/** Nicht jeder Browser bringt ein deutsches Trennwörterbuch mit. Titel haben deshalb eigene Trennstellen. */
for (const [breite, schrift] of [
  [1280, 'normal'],
  [390, 'normal'],
  [320, 'sehrgross'],
] as const)
  test(`Ohne Trennwörterbuch des Browsers bleibt jeder lange Titel in seiner Spalte, ${breite} Pixel breit, Schrift ${schrift}`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: breite, height: 844 });
    await feldbuch(page, { einstellungen: { schrift } });
    // Hier geht es nur um Text; ohne 3D wechselt die Ansicht schneller
    await page.addInitScript(() => {
      const alt = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        art: string,
        ...r: unknown[]
      ) {
        return art.startsWith('webgl') ? null : (alt as (...a: unknown[]) => unknown).call(this, art, ...r);
      } as typeof alt;
    });
    await gehe(page, 'ueber');
    await page.addStyleTag({ content: '*, *::before, *::after { hyphens: manual !important; }' });
    for (const ziel of [
      ...EPOCHEN.map((e) => `reise/${e}`),
      ...langeNamen(14).flatMap((id) => [`archiv/${id}`, `baum/${id}`, `karte/${id}`]),
      // Elf Buchstaben ohne eigene Trennstelle
      'karte/wassermuehle',
    ]) {
      await gehe(page, ziel);
      await keinUeberlauf(page);
      await keinTextAbgeschnitten(page, ziel);
    }
  });
