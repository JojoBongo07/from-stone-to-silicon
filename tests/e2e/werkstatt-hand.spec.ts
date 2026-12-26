import { VORLAGE } from '../../src/labor/modelle/druck.ts';
import { expect, feldbuch, gehe, test } from './hilfe.ts';
import type { Page } from '@playwright/test';
import {
  ausBild,
  befund,
  beschreibung,
  bisFertig,
  buehne,
  erwarte,
  geloest,
  knopf,
  messwert,
  regler,
  schalter,
  stelle,
  wahl,
} from './labor.ts';

/** Spielproben: Hand, Stoff und Kraft */
test.beforeEach(({ page }) => feldbuch(page));

test('Dampfmaschine: Hähne von Hand, Steuerstange, Watts Kondensator', async ({ page }) => {
  test.setTimeout(240_000);
  await gehe(page, 'werkstatt/dampfmaschine');
  const kolben = (): Promise<number> => ausBild(page, /Kolben bei (\d+) Prozent/);
  for (let i = 0; i < 3; i++) {
    await knopf(page, 'Dampf öffnen');
    await expect.poll(kolben, { timeout: 40_000 }).toBeGreaterThan(95);
    await knopf(page, 'Dampf schließen');
    await knopf(page, 'Kaltwasser öffnen');
    await expect.poll(kolben, { timeout: 40_000 }).toBeLessThan(5);
    await knopf(page, 'Kaltwasser schließen');
  }
  await erwarte(page, 'dampfmaschine', 'hand');
  await schalter(page, 'Steuerstange');
  await erwarte(page, 'dampfmaschine', 'steuerung', 100_000);
  await wahl(page, 'Watt 1776');
  if ((await page.getByRole('switch', { name: 'Steuerstange' }).getAttribute('aria-checked')) !== 'true')
    await schalter(page, 'Steuerstange');
  await erwarte(page, 'dampfmaschine', 'watt', 80_000);
});

test('Druckpresse: Wort setzen, Fehler finden, Auflage', async ({ page }) => {
  test.setTimeout(120_000);
  await gehe(page, 'werkstatt/druckpresse');
  const drucke = async (): Promise<void> => {
    await knopf(page, 'In die Presse legen');
    await knopf(page, 'Einfärben');
    await expect(page.getByRole('button', { name: 'Einfärben' })).toBeEnabled({ timeout: 30_000 });
    await regler(page, 'Zug am Bengel', 1.3);
    await regler(page, 'Zug am Bengel', 1.2);
    await knopf(page, 'Einfärben');
    await expect(page.getByRole('button', { name: 'Drucken' })).toBeEnabled({ timeout: 30_000 });
    await knopf(page, 'Drucken');
  };
  for (const c of 'buchdruck') await knopf(page, `Letter ${c}`);
  await drucke();
  await erwarte(page, 'druckpresse', 'satz', 40_000);
  await wahl(page, 'Fehler suchen');
  await knopf(page, 'Zurück zum Satz');
  // Die falsche Letter finden, wie man es auch mit dem Auge täte: Zeile für Zeile mit der Vorlage
  let gefunden = 0;
  for (const [i, z] of VORLAGE.entries())
    for (const [k, soll] of [...z].entries()) {
      const l = page.getByRole('button', { name: new RegExp(`^Zeile ${i + 1}, ${k + 1}\\. Letter `) });
      const ist = (await l.getAttribute('aria-label'))!.replace(/^.*Letter /, '');
      if (ist === soll || (soll === ' ' && ist === 'Zwischenraum')) continue;
      gefunden++;
      await l.click();
      await knopf(page, `Letter ${soll}`);
    }
  expect(gefunden).toBe(1);
  await drucke();
  await erwarte(page, 'druckpresse', 'korrektur', 40_000);
  await regler(page, 'Auflage', 60);
  await erwarte(page, 'druckpresse', 'auflage');
});

test('Uhr: Antrieb, Masse, und das Sekundenpendel reist nach Cayenne', async ({ page }) => {
  test.setTimeout(150_000);
  await gehe(page, 'werkstatt/uhr');
  const warte = async (): Promise<void> => {
    const k = page.getByRole('button', { name: 'Einen Tag warten' });
    await k.click();
    await expect(k).toBeEnabled({ timeout: 40_000 });
  };
  await regler(page, 'Antriebsgewicht', 10);
  await warte();
  await erwarte(page, 'uhr', 'waag');
  await wahl(page, 'Pendel, ab 1656');
  await regler(page, 'Antriebsgewicht', 9);
  await regler(page, 'Linse am Pendel', 8);
  await warte();
  await erwarte(page, 'uhr', 'masse');
  // Mehr Antrieb heißt weiterer Ausschlag, und der verlängert den Takt ein wenig: zurück auf Anfang
  await regler(page, 'Antriebsgewicht', 3);
  await regler(page, 'Linse am Pendel', 2);
  await regler(page, 'Pendellänge', 993.8);
  await warte();
  await erwarte(page, 'uhr', 'sekunde');
  await wahl(page, 'Cayenne');
  await warte();
  await regler(page, 'Pendellänge', 990.8);
  await warte();
  await erwarte(page, 'uhr', 'cayenne');
});

test('Steinaxt: der Stiel verdreifacht die Wucht, der Schliff hält fünfzig Schläge', async ({ page }) => {
  test.setTimeout(150_000);
  await gehe(page, 'werkstatt/steinaxt');
  await regler(page, 'Stiel', 60);
  await regler(page, 'Schneidenwinkel', 66);
  await wahl(page, '20 cm');
  await knopf(page, 'Weiterschlagen');
  await erwarte(page, 'steinaxt', 'stiel', 60_000);
  await erwarte(page, 'steinaxt', 'schneide', 80_000);
});

/** Locht n Karten zu n Stellen allein mit der Tastatur */
async function lochen(page: Page, n: number, loch: (x: number, y: number) => boolean): Promise<void> {
  await wahl(page, String(n));
  await knopf(page, 'Leeren');
  await buehne(page).focus();
  // Der erste Pfeil setzt die Marke auf die erste Stelle
  await page.keyboard.press('ArrowRight');
  for (let i = 0; i < n; i++) await page.keyboard.press('ArrowUp');
  for (let y = 0; y < n; y++) {
    for (let i = 0; i < n; i++) await page.keyboard.press('ArrowLeft');
    for (let x = 0; x < n; x++) {
      if (loch(x, y)) await page.keyboard.press('Enter');
      await page.keyboard.press('ArrowRight');
    }
    await page.keyboard.press('ArrowDown');
  }
}

test('Webstuhl: Leinwand, allein mit der Tastatur gelocht', async ({ page }) => {
  test.setTimeout(90_000);
  await gehe(page, 'werkstatt/weben');
  await lochen(page, 4, (x, y) => (x + y) % 2 === 0);
  await knopf(page, 'Weben');
  await expect(page.getByText('Das ist Leinwand.')).toBeVisible({ timeout: 40_000 });
  await knopf(page, 'Am Stoff ziehen');
  await erwarte(page, 'weben', 'leinwand');
});

test('Webstuhl: Köper, Atlas und ein Bild, ohne Bewegung', async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gehe(page, 'werkstatt/weben');
  await lochen(page, 4, (x, y) => (x + 4 - y) % 4 < 2);
  await knopf(page, 'Weben');
  await knopf(page, 'Am Stoff ziehen');
  await erwarte(page, 'weben', 'koeper');
  await lochen(page, 5, (x, y) => x !== (2 * y) % 5);
  await knopf(page, 'Weben');
  await knopf(page, 'Am Stoff ziehen');
  await erwarte(page, 'weben', 'atlas');
  await wahl(page, '16');
  await knopf(page, 'Vogel');
  await knopf(page, 'Weben');
  await knopf(page, 'Am Stoff ziehen');
  // Ungebunden fällt das Bild auseinander
  await expect.poll(() => befund(page)).toMatch(/^Zerfallen/);
  await knopf(page, 'Lange Fäden abbinden');
  await knopf(page, 'Weben');
  await knopf(page, 'Am Stoff ziehen');
  await erwarte(page, 'weben', 'bild');
});

test('Steinschlagen: vom ersten Abschlag bis zum Faustkeil', async ({ page }) => {
  test.setTimeout(240_000);
  await gehe(page, 'werkstatt/steinschlagen');
  const schlagen = page.getByRole('button', { name: 'Schlagen', exact: true });
  await expect(schlagen).toBeEnabled({ timeout: 40_000 });
  // Halbe Kraft reicht für jede brauchbare Kante und zerbricht auch einen dünnen Stein nicht
  await regler(page, 'Kraft', 50);
  // Solange der Regler den Fokus hält, gehören ihm die Pfeiltasten
  await page.getByRole('slider', { name: 'Kraft' }).blur();
  // Rundum arbeiten, nach je drei Abschlägen wenden, sehr scharfe und stumpfe Stellen auslassen.
  // Erst wenn der Stein wieder ruht, gelten die Tasten dem nächsten Treffpunkt
  const stein = page.locator('[aria-busy]');
  let schlaege = 0;
  for (
    const ende = Date.now() + 180_000;
    Date.now() < ende && (await geloest(page, 'steinschlagen')).length < 4;
  ) {
    for (let k = 0; k < 3; k++) await page.keyboard.press('ArrowRight');
    const winkel = await messwert(page, 'Kantenwinkel');
    if (winkel > 88 || winkel < 40) continue;
    await page.keyboard.press(' ');
    await expect(page.getByText(new RegExp(`^${++schlaege} Schl`))).toBeVisible();
    await expect(stein).toHaveAttribute('aria-busy', 'false');
    if (schlaege % 3 === 0) await page.keyboard.press('w');
  }
  for (const a of ['abschlag', 'wenden', 'schneide', 'faustkeil'])
    await erwarte(page, 'steinschlagen', a, 2000);
});

test('Flaschenzug: Block heben, Stränge und Reibung vergleichen', async ({ page }) => {
  test.setTimeout(120_000);
  await gehe(page, 'werkstatt/flaschenzug');
  const seil = page.getByRole('slider', { name: 'Seil einholen' });
  await expect(seil).toBeVisible({ timeout: 40_000 });
  const heben = async (): Promise<void> => {
    const max = Number(await seil.getAttribute('max'));
    for (const t of [0.3, 0.6, 0.9, 1]) {
      await seil.fill(String(Number((Math.round(t * 120) * (max / 120)).toFixed(2))));
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(1200);
  };
  const straenge = async (n: number): Promise<void> => {
    await regler(page, 'Tragende Stränge', n);
    await page.waitForTimeout(400);
  };
  await heben();
  await straenge(4);
  await heben();
  await erwarte(page, 'flaschenzug', 'tausch');
  await straenge(6);
  await heben();
  await stelle(page, 'Reibung in den Rollen', false);
  await page.waitForTimeout(400);
  await heben();
  await erwarte(page, 'flaschenzug', 'reibung');
  await wahl(page, 'Stein 240 kg');
  await page.waitForTimeout(400);
  await heben();
  await erwarte(page, 'flaschenzug', 'block');
});

test('Verbrennungsmotor: vier Takte, beste Zündung, Klopfen', async ({ page }) => {
  test.setTimeout(90_000);
  await gehe(page, 'werkstatt/verbrennungsmotor');
  for (const g of [40, 220, 400, 600]) await regler(page, 'Kurbel', g);
  await erwarte(page, 'verbrennungsmotor', 'takte');
  for (let z = -10; z >= -40 && !(await geloest(page, 'verbrennungsmotor')).includes('zuendung'); z -= 3) {
    await regler(page, 'Zündung', z);
    await page.waitForTimeout(350);
  }
  await erwarte(page, 'verbrennungsmotor', 'zuendung', 2000);
  let e = 8;
  while (!(await befund(page)).startsWith('Es klopft') && e < 13)
    await regler(page, 'Verdichtung', (e += 0.5));
  expect(await befund(page)).toMatch(/^Es klopft/);
  for (let z = -20; z <= 10 && !(await befund(page)).startsWith('Ruhe'); z += 2)
    await regler(page, 'Zündung', z);
  await erwarte(page, 'verbrennungsmotor', 'klopfen');
});

/** Je Lauf ein eigener Test: Eine Schmelze dauert auch im Zeitraffer eine Weile */
const SCHMELZEN: [aufgabe: string, erz: string, luft: number, hoehe: number, bis: number][] = [
  ['kupfer', 'Malachit', 60, 1.3, 5],
  ['luppe', 'Eisenerz', 60, 1.3, 5],
  ['guss', 'Eisenerz', 85, 3, 5],
  ['wind', 'Eisenerz', 100, 1.3, 52],
];
for (const [aufgabe, erz, luft, hoehe, bis] of SCHMELZEN)
  test(`Ofen: ${aufgabe}`, async ({ page }) => {
    test.setTimeout(200_000);
    await gehe(page, 'werkstatt/ofen');
    await expect(page.getByRole('button', { name: 'Anzünden', exact: true })).toBeEnabled({
      timeout: 40_000,
    });
    await wahl(page, erz);
    await regler(page, 'Höhe des Schachts', hoehe);
    await regler(page, 'Gebläse', luft);
    await knopf(page, 'Anzünden');
    const nach = page.getByRole('button', { name: 'Kohle nachlegen', exact: true });
    await expect
      .poll(
        async () => {
          if ((await messwert(page, 'Kohle im Schacht')) < 72 && (await nach.isEnabled())) await nach.click();
          return messwert(page, 'Erz noch unverändert');
        },
        { timeout: 170_000, intervals: [400] },
      )
      .toBeLessThan(bis);
    await knopf(page, 'Aufbrechen');
    await erwarte(page, 'ofen', aufgabe);
  });

test('Bewässerung: Jahresplan, Gefälle, Salz', async ({ page }) => {
  test.setTimeout(150_000);
  await gehe(page, 'werkstatt/bewaesserung');
  const schieber = page.getByRole('checkbox');
  await expect(schieber).toHaveCount(42, { timeout: 40_000 });
  const plan = 'x...xxxx..x.xx.x..xxxx..xx.xxxxxxxxxx.xx.x';
  for (let i = 0; i < 42; i++)
    if ((await schieber.nth(i).getAttribute('aria-checked')) !== String(plan[i] === 'x'))
      await schieber.nth(i).click();
  await regler(page, 'Gefälle des Kanals', 30);
  await bisFertig(page, 'Ein Jahr');
  await erwarte(page, 'bewaesserung', 'plan');
  await regler(page, 'Gefälle des Kanals', 45);
  await bisFertig(page, 'Ein Jahr');
  expect(await befund(page)).toContain('gebrochen');
  await regler(page, 'Gefälle des Kanals', 35);
  await bisFertig(page, 'Ein Jahr');
  await erwarte(page, 'bewaesserung', 'gefaelle');
  await stelle(page, 'Entwässerungsgräben', true);
  await bisFertig(page, 'Dreißig Jahre');
  await erwarte(page, 'bewaesserung', 'salz');
});

test('Feuer: Funken, feuchtes Holz, Reiben, Nest, Scheite', async ({ page }) => {
  test.setTimeout(340_000);
  await gehe(page, 'werkstatt/feuer');
  const schlagen = page.getByRole('button', { name: 'Schlagen', exact: true });
  await expect(schlagen).toBeVisible({ timeout: 40_000 });
  await wahl(page, 'Pyrit');
  for (let i = 0; i < 70 && !(await geloest(page, 'feuer')).includes('funke'); i++) {
    if (await schlagen.count()) await schlagen.click();
    await page.waitForTimeout(480);
  }
  await erwarte(page, 'feuer', 'funke');
  await wahl(page, 'Reiben');
  // Feuchtes Holz bleibt bei hundert Grad hängen
  await wahl(page, 'Weich, feucht');
  await regler(page, 'Druck', 50);
  await regler(page, 'Tempo', 1.2);
  await knopf(page, 'Bohren');
  await erwarte(page, 'feuer', 'nass', 60_000);
  await wahl(page, 'Weich, trocken');
  await regler(page, 'Druck', 45);
  await regler(page, 'Tempo', 1);
  await knopf(page, 'Bohren');
  await page.waitForTimeout(8000);
  await regler(page, 'Druck', 60);
  await regler(page, 'Tempo', 1.6);
  const nest = page.getByRole('button', { name: 'Ins Nest legen', exact: true });
  await expect(nest).toBeVisible({ timeout: 90_000 });
  await erwarte(page, 'feuer', 'bohren');
  await nest.click();
  await regler(page, 'Pusten', 2);
  const stelleFrei = page.getByRole('button', { name: 'Zur Feuerstelle', exact: true });
  await expect(stelleFrei).toBeVisible({ timeout: 90_000 });
  await erwarte(page, 'feuer', 'flamme');
  await wahl(page, 'Nachlegen');
  for (const a of ['Reisig', 'Reisig', 'Äste', 'Äste', 'Scheit', 'Scheit']) await knopf(page, a);
  await knopf(page, 'Nest darunterschieben');
  await erwarte(page, 'feuer', 'scheit', 90_000);
});

test('Bogen: Hand, Schleuder, weit, flach, schwerer Pfeil', async ({ page }) => {
  test.setTimeout(150_000);
  await gehe(page, 'werkstatt/bogen');
  const los = page.getByRole('button', { name: /^(Werfen|Schießen)$/ });
  const wurf = async (): Promise<string> => {
    await los.click();
    await page.waitForTimeout(200);
    await expect(los).toBeEnabled({ timeout: 20_000 });
    await page.waitForTimeout(150);
    return befund(page);
  };
  const treffen = async (aufgabe: string, winkel: number[]): Promise<void> => {
    for (const w of winkel) {
      await regler(page, 'Winkel', w);
      await wurf();
      if ((await geloest(page, 'bogen')).includes(aufgabe)) return;
    }
    await erwarte(page, 'bogen', aufgabe);
  };
  await treffen('hand', [16, 19, 22, 25, 28, 31]);
  await wahl(page, 'Schleuder');
  await wurf();
  await erwarte(page, 'bogen', 'hebel');
  await wahl(page, 'Bogen');
  await knopf(page, 'Pfeil, 25 g');
  await regler(page, 'Entfernung der Scheibe', 30);
  await treffen('flach', [3, 3.5, 4, 4.5, 5]);
  await regler(page, 'Entfernung der Scheibe', 80);
  await treffen('weit', [10, 11, 12, 13, 14, 15]);
  for (const g of [30, 40, 50, 60, 70]) {
    if ((await geloest(page, 'bogen')).includes('pfeil')) break;
    await regler(page, 'Gewicht', g);
    await wurf();
  }
  await erwarte(page, 'bogen', 'pfeil');
});

test('Seil: lose, beste Drehung, halbe Drehung, frei, Seil', async ({ page }) => {
  test.setTimeout(150_000);
  await gehe(page, 'werkstatt/seil');
  const zug = page.getByRole('button', { name: /^Ziehen, bis/ });
  await expect(zug).toBeEnabled({ timeout: 40_000 });
  const ziehe = async (): Promise<void> => {
    await zug.click();
    await page.waitForTimeout(300);
    await expect(page.locator('p[role=status].lese')).not.toContainText('zieht …', { timeout: 30_000 });
    await page.waitForTimeout(600);
  };
  const kurbel = async (v: number): Promise<void> => {
    await regler(page, 'Kurbel', v);
    await page.waitForTimeout(1200);
  };
  await ziehe();
  await erwarte(page, 'seil', 'lose');
  for (const v of [1.2, 1.5, 1.85, 2.1]) {
    if ((await geloest(page, 'seil')).includes('beste')) break;
    await kurbel(v);
    await ziehe();
  }
  await erwarte(page, 'seil', 'beste');
  await kurbel(2);
  await stelle(page, 'Ende frei', true);
  await erwarte(page, 'seil', 'auf');
  await stelle(page, 'Ende frei', false);
  await wahl(page, 'Flachs');
  await kurbel(0.5);
  await ziehe();
  await erwarte(page, 'seil', 'halbe');
  await wahl(page, 'Baumwolle');
  await wahl(page, 'Drei');
  await stelle(page, 'Ende frei', true);
  await kurbel(3.5);
  await page.waitForTimeout(3000);
  await ziehe();
  await erwarte(page, 'seil', 'seil');
});

const KREUZEN: Record<string, { name: string; hoch: number; weg: number }> = {
  kauf: { name: 'Kauffahrer', hoch: 60, weg: 71 },
  latein: { name: 'Lateiner', hoch: 57, weg: 71 },
};
test('Segeln: schnellster Kurs, von Hand, Nilschiff, gegen den Wind in den Hafen', async ({ page }) => {
  test.setTimeout(240_000);
  await gehe(page, 'werkstatt/segeln');
  const kurs = (v: number): Promise<void> => regler(page, 'Kurs', v);
  const start = async (): Promise<void> => {
    const k = page.getByRole('button', { name: /^(Zum Start|Noch einmal)$/ }).first();
    if (await k.isEnabled()) await k.click();
  };
  await kurs(96);
  await erwarte(page, 'segeln', 'schnell');
  await start();
  await stelle(page, 'Segel selbst stellen', true);
  for (const w of [40, 50, 30, 60]) {
    if ((await geloest(page, 'segeln')).includes('hand')) break;
    await start();
    await regler(page, 'Segel', w);
    await kurs(-95);
    await page.waitForTimeout(2500);
  }
  await erwarte(page, 'segeln', 'hand');
  await stelle(page, 'Segel selbst stellen', false);
  await wahl(page, 'Nilschiff');
  await start();
  // Im Zickzack gegenan: Der Hafen kommt nicht näher
  for (let i = 0; i < 8 && !(await geloest(page, 'segeln')).includes('drift'); i++) {
    await kurs(i % 2 ? -63 : 63);
    await page.waitForTimeout(2600);
  }
  await erwarte(page, 'segeln', 'drift');
  const kreuze = async ({ name, hoch, weg }: { name: string; hoch: number; weg: number }): Promise<void> => {
    await wahl(page, name);
    await start();
    let seite = 1;
    await kurs(hoch);
    for (const ende = Date.now() + 75_000; Date.now() < ende;) {
      await page.waitForTimeout(100);
      if ((await befund(page)).startsWith('Im Hafen')) return;
      const t = await beschreibung(page),
        peil = /Richtung (\d+)° nach (rechts|links)/.exec(t);
      const p = peil ? Number(peil[1]) * (peil[2] === 'rechts' ? 1 : -1) : 0;
      const ufer = Number(
        (seite > 0 ? /rechts ([\d,]+) See/ : /Ufer links (\d+,\d)/).exec(t)?.[1]?.replace(',', '.') ?? 9,
      );
      if ((Math.abs(p) >= weg - 1 && Math.sign(p) !== seite) || ufer < 0.45) {
        seite = -seite;
        await kurs(hoch * seite);
        await page.waitForTimeout(600);
      }
    }
  };
  await kreuze(KREUZEN.kauf!);
  await erwarte(page, 'segeln', 'hafen');
  await kreuze(KREUZEN.latein!);
  await erwarte(page, 'segeln', 'vergleich');
});

test('Rakete: Newtons Kugel, eine Stufe, Sputnik, Wostok', async ({ page }) => {
  test.setTimeout(240_000);
  await gehe(page, 'werkstatt/rakete');
  await regler(page, 'Abschusstempo', 7.7);
  await knopf(page, 'Feuern');
  await erwarte(page, 'rakete', 'kugel', 60_000);
  await wahl(page, 'Rakete');
  const flug = async (stufen: string, last: string | null, aufgabe: string): Promise<void> => {
    await wahl(page, stufen);
    if (last) await page.getByRole('radio', { name: last }).click();
    await stelle(page, 'Automatisch steuern', true);
    await page.getByRole('button', { name: /^(Starten|Neu starten)$/ }).click();
    await erwarte(page, 'rakete', aufgabe, 90_000);
  };
  await flug('Eine Stufe', null, 'raum');
  await flug('Zwei', null, 'sputnik');
  await flug('Drei', 'Gagarins Kapsel', 'wostok');
});

test('Flügel: tragen, Abriss, zwei Luftpakete, Brett, langsam', async ({ page }) => {
  test.setTimeout(120_000);
  await gehe(page, 'werkstatt/fluegel');
  await regler(page, 'Tempo gegen die Luft', 48);
  for (const w of [4, 6, 8, 10]) {
    await regler(page, 'Anstellwinkel', w);
    await page.waitForTimeout(700);
    if ((await geloest(page, 'fluegel')).includes('tragen')) break;
  }
  await erwarte(page, 'fluegel', 'tragen');
  await knopf(page, 'Zwei Luftpakete starten');
  await erwarte(page, 'fluegel', 'wettlauf', 40_000);
  await regler(page, 'Wölbung', 0);
  await regler(page, 'Tempo gegen die Luft', 70);
  await regler(page, 'Anstellwinkel', 8);
  await erwarte(page, 'fluegel', 'brett');
  await regler(page, 'Anstellwinkel', 22);
  await erwarte(page, 'fluegel', 'abriss');
  await wahl(page, 'Gleiter 1894');
  suche: for (let v = 38; v >= 33; v--)
    for (const w of [12, 13, 14]) {
      await regler(page, 'Tempo gegen die Luft', v);
      await regler(page, 'Anstellwinkel', w);
      await page.waitForTimeout(450);
      if ((await geloest(page, 'fluegel')).includes('langsam')) break suche;
    }
  await erwarte(page, 'fluegel', 'langsam');
});

test('Linsen: Brille, Fernrohr aufrecht, Jupitermonde, Stäbchen', async ({ page }) => {
  await gehe(page, 'werkstatt/linsen');
  await wahl(page, 'Okular hohl');
  await regler(page, 'Brennweite des Okulars', 50);
  await regler(page, 'Abstand der Linsen', 55);
  await regler(page, 'Brennweite des Objektivs', 60);
  await erwarte(page, 'linsen', 'aufrecht');
  await wahl(page, 'Jupiter');
  await wahl(page, 'Okular gewölbt');
  await regler(page, 'Brennweite des Objektivs', 200);
  await regler(page, 'Brennweite des Okulars', 100);
  await regler(page, 'Öffnung des Objektivs', 20);
  await regler(page, 'Abstand der Linsen', 210);
  await erwarte(page, 'linsen', 'monde');
  await wahl(page, 'Brille');
  await regler(page, 'Alter', 60);
  await regler(page, 'Brillenglas', 2.5);
  await erwarte(page, 'linsen', 'lesen');
  await wahl(page, 'Mikroskop');
  await wahl(page, 'Zahnbelag');
  await wahl(page, 'Eine Glasperle');
  await regler(page, 'Brennweite der Perle', 1);
  await regler(page, 'Abstand zur Probe', 20);
  await regler(page, 'Feintrieb', 0);
  await erwarte(page, 'linsen', 'staebchen');
});

test('Schrift: kurz, gleich, knüpfen, schieben, lesen', async ({ page }) => {
  await page.addInitScript(() => {
    // Die Zeichnung ist ein Canvas: mitschreiben, was als Text daraufsteht
    const w = window as unknown as { __t: string[] };
    w.__t = [];
    const f = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t: string, ...r: [number, number, number?]) {
      w.__t.push(String(t));
      return f.call(this, t, ...r);
    };
  });
  await gehe(page, 'werkstatt/schrift');
  await knopf(page, 'Ägypten');
  await regler(page, 'Zahl', 1000);
  await erwarte(page, 'schrift', 'kurz');
  await knopf(page, 'Keilschrift');
  await regler(page, 'Zahl', 60);
  await erwarte(page, 'schrift', 'gleich');
  await knopf(page, 'mal 60');
  await erwarte(page, 'schrift', 'schieben');
  await knopf(page, 'Quipu');
  await regler(page, 'Zahl', 304);
  await erwarte(page, 'schrift', 'knuepfen');
  await wahl(page, 'Lesen');
  for (const y of ['Maya', 'Quipu', 'Stäbchen']) {
    await knopf(page, y);
    await page.evaluate(() => ((window as unknown as { __t: string[] }).__t.length = 0));
    await page.getByLabel('Welche Zahl ist das?').fill('5');
    await knopf(page, 'Prüfen');
    await knopf(page, 'Stellen zeigen');
    await page.waitForTimeout(250);
    const teile = await page.evaluate(() => [
      ...new Set((window as unknown as { __t: string[] }).__t.filter((q) => q.includes('×'))),
    ]);
    const n = teile.reduce((summe, q) => {
      const [z, w] = q
        .replace(/[^\d×]/g, '')
        .split('×')
        .map(Number);
      return summe + z! * w!;
    }, 0);
    await page.getByLabel('Welche Zahl ist das?').fill(String(n));
    await page.keyboard.press('Enter');
  }
  await erwarte(page, 'schrift', 'lesen');
});

test('Impfung: Welle, Schwelle, Masern, Ring', async ({ page }) => {
  test.setTimeout(240_000);
  await gehe(page, 'werkstatt/impfung');
  const bis = async (aufgabe: string, hoechstens = 6): Promise<void> => {
    for (let i = 0; i < hoechstens; i++) {
      await bisFertig(page, 'Ausbruch', 90_000);
      if ((await geloest(page, 'impfung')).includes(aufgabe)) return;
    }
    await erwarte(page, 'impfung', aufgabe);
  };
  await bis('welle', 1);
  await regler(page, 'Vorher geimpft', 84);
  await bis('schwelle');
  await regler(page, 'Vorher geimpft', 0);
  await stelle(page, 'Rund um jeden Fall impfen', true);
  await bis('ring');
  await stelle(page, 'Rund um jeden Fall impfen', false);
  await wahl(page, 'Masern');
  await regler(page, 'Vorher geimpft', 96);
  await bis('masern');
});

test('Materialvergleich: ritzen, biegen, schmelzen, Aufträge', async ({ page }) => {
  test.setTimeout(120_000);
  await gehe(page, 'werkstatt/materialvergleich');
  const nimm = (stoff: string, als: string): Promise<void> =>
    page.getByRole('radio', { name: `${stoff} als ${als} Stoff wählen` }).click();
  await nimm('Fensterglas', 'zweiten');
  for (const stoff of ['Feuerstein', 'Gehärteter Stahl', 'Obsidian']) {
    await nimm(stoff, 'ersten');
    await bisFertig(page, 'Spitze ziehen');
  }
  await erwarte(page, 'materialvergleich', 'ritzen');
  await wahl(page, 'Biegen');
  await nimm('Knochen', 'ersten');
  await nimm('Aluminium', 'zweiten');
  for (const w of [40, 55, 66, 78, 88, 97]) {
    await page.getByRole('slider').first().fill(String(w));
    await page.waitForTimeout(150);
  }
  await erwarte(page, 'materialvergleich', 'biegen');
  await wahl(page, 'Erhitzen');
  await nimm('Bronze', 'ersten');
  await nimm('Kupfer', 'zweiten');
  await page.getByRole('slider').first().fill('1030');
  await erwarte(page, 'materialvergleich', 'schmelzen');
  for (const [was, stoff] of [
    ['nadel', 'knochen'],
    ['bogen', 'holz'],
    ['skalpell', 'obsidian'],
    ['topf', 'kupfer'],
    ['fluegel', 'aluminium'],
  ] as const)
    await page.locator(`#auftrag-${was}`).selectOption(stoff);
  await erwarte(page, 'materialvergleich', 'auftrag');
});
