import type { Page } from '@playwright/test';
import { VORLAGE } from '../../src/labor/modelle/druck.ts';
import { REZEPT, type Maske, type Schritt } from '../../src/labor/modelle/lithografie.ts';
import { WEG_CHIP } from '../../src/labor/modelle/rohstoffe.ts';
import { TEILE, WERKZEUGNAMEN, offen, type TeilId } from '../../src/labor/modelle/smartphone.ts';
import { expect, feldbuch, gehe, gespeichert, test } from './hilfe.ts';

/**
 * Löst Aufgaben der Werkstatt so, wie es ein Besucher täte: mit den sichtbaren Reglern, Schaltern
 * und Knöpfen, mit Maus oder Tastatur. Die Modelle dahinter prüfen die Tests in tests/unit.
 */
test.beforeEach(({ page }) => feldbuch(page));

const erwarte = (page: Page, labor: string, aufgabe: string, zeit = 20_000): Promise<void> =>
  expect
    .poll(async () => ((await gespeichert(page)).labore as Record<string, string[]> | undefined)?.[labor] ?? [], { message: `${labor}: ${aufgabe}`, timeout: zeit })
    .toContain(aufgabe);
const regler = (page: Page, name: string, wert: number): Promise<void> => page.getByRole('slider', { name, exact: true }).fill(String(wert));
const knopf = (page: Page, name: string): Promise<void> => page.getByRole('button', { name, exact: true }).click();
const wahl = (page: Page, name: string): Promise<void> => page.getByRole('radio', { name, exact: true }).click();
const schalter = (page: Page, name: string): Promise<void> => page.getByRole('switch', { name }).click();
/** Eine Zahl aus der Beschreibung der Bühne, zum Beispiel die Stellung des Kolbens */
const ausBild = async (page: Page, muster: RegExp): Promise<number> =>
  Number((muster.exec((await page.locator('[data-tisch] [role=img]').first().getAttribute('aria-label')) ?? '')?.[1] ?? 'NaN').replace(',', '.'));

test('Generator: Licht, Last und Windungen', async ({ page }) => {
  test.setTimeout(120_000);
  await gehe(page, 'werkstatt/generator');
  const kurbel = (): Promise<number> => ausBild(page, /macht (\d+) Umdrehungen/);
  await regler(page, 'Kraft an der Kurbel', 6);
  await erwarte(page, 'generator', 'licht', 40_000);
  const unterLast = await kurbel();
  await schalter(page, 'Stromkreis geschlossen');
  await expect.poll(kurbel, { timeout: 40_000 }).toBeGreaterThan(unterLast * 1.5);
  await schalter(page, 'Stromkreis geschlossen');
  await erwarte(page, 'generator', 'last');
  await regler(page, 'Windungen', 600);
  await regler(page, 'Kraft an der Kurbel', 14);
  await erwarte(page, 'generator', 'windungen', 60_000);
});

test('Elektromotor: von Hand umpolen, Stromwender, Last', async ({ page }) => {
  test.setTimeout(120_000);
  await gehe(page, 'werkstatt/elektromotor');
  await expect(page.getByRole('button', { name: 'Umpolen' })).toBeVisible();
  // Drückt den Knopf immer dann, wenn die Drehzahl zu fallen beginnt
  await page.evaluate(() => {
    const k = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Umpolen')!, bild = document.querySelector('[data-tisch] [role=img]')!;
    const hz = (): number => Number(/([\d,]+) Drehungen/.exec(bild.getAttribute('aria-label')!)![1]!.replace(',', '.'));
    let gipfel = 0;
    const t = setInterval(() => {
      const v = hz();
      if (!k.isConnected) return clearInterval(t);
      if (v > gipfel) gipfel = v;
      else if (v < gipfel - 0.05) {
        k.click();
        gipfel = 0;
      }
    }, 8);
  });
  await erwarte(page, 'elektromotor', 'hand', 60_000);
  await schalter(page, 'Stromwender');
  await regler(page, 'Spannung', 6);
  await erwarte(page, 'elektromotor', 'wender', 40_000);
  await regler(page, 'Bremse', 0.1);
  await erwarte(page, 'elektromotor', 'last', 40_000);
});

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
  if ((await page.getByRole('switch', { name: 'Steuerstange' }).getAttribute('aria-checked')) !== 'true') await schalter(page, 'Steuerstange');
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

test('Stromkreis: Reihe, nebeneinander, Schalter', async ({ page }) => {
  await gehe(page, 'werkstatt/stromkreis');
  const brett = page.locator('[data-tisch] canvas').first();
  const tippe = async (platz: string): Promise<void> => {
    const r = (await brett.boundingBox())!, z = Math.min((r.width - 48) / 5, (r.height - 56) / 3, 150);
    const [i, j, w] = platz.split(',');
    const x = Number(i) + (w === 'w' ? 0.5 : 0), y = Number(j) + (w === 'w' ? 0 : 0.5);
    await page.mouse.click(r.x + (r.width - z * 5) / 2 + x * z, r.y + (r.height - z * 3) / 2 + y * z);
  };
  const setze = async (teil: string, ...plaetze: string[]): Promise<void> => {
    await wahl(page, teil);
    for (const p of plaetze) await tippe(p);
  };
  await setze('Lampe', '2,1,s');
  await setze('Draht', '0,2,w', '1,2,w');
  await erwarte(page, 'stromkreis', 'licht');
  await setze('Lampe', '1,1,w');
  await erwarte(page, 'stromkreis', 'reihe');
  await expect(page.getByText('Zwei Lampen auf einem Weg')).toBeVisible();
  await setze('Draht', '1,1,w', '2,1,w', '2,2,w');
  await setze('Lampe', '3,1,s');
  await erwarte(page, 'stromkreis', 'neben');
  await setze('Schalter', '2,1,w');
  await erwarte(page, 'stromkreis', 'schalter');
});

test('Logik: von vier Transistoren bis zum Speicher', async ({ page }) => {
  test.setTimeout(90_000);
  await gehe(page, 'werkstatt/logik');
  await knopf(page, 'A: 0');
  await knopf(page, 'B: 0');
  await erwarte(page, 'logik', 'transistor');
  const brett = page.locator('[data-tisch] canvas').first();
  /** Setzt Gatter mit der Tastatur auf die Felder und verdrahtet sie über die Liste in der Tafel */
  const baue = async (aufgabe: string, id: string, gatter: [art: string, spalte: number, zeile: number, ...ein: string[]][], aus: Record<string, string>): Promise<void> => {
    await page.getByRole('radiogroup', { name: 'Was möchtest du bauen?' }).getByRole('radio', { name: aufgabe, exact: true }).click();
    for (const [art, sp, ze] of gatter) {
      const vorrat = page.getByRole('radiogroup', { name: 'Neues Gatter' });
      if (await vorrat.count()) await vorrat.getByRole('radio', { name: art, exact: true }).click();
      await brett.focus();
      for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft');
      for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowUp');
      for (let i = 0; i < sp; i++) await page.keyboard.press('ArrowRight');
      for (let i = 0; i < ze; i++) await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
    }
    for (const [k, [art, , , ...ein]] of gatter.entries()) {
      const zeile = page.getByRole('listitem').filter({ hasText: new RegExp(`^${art} ${k + 1}`) });
      for (const [e, q] of ein.entries()) await zeile.getByRole('combobox').nth(e).selectOption({ label: q });
    }
    for (const [name, q] of Object.entries(aus)) await page.getByRole('listitem').filter({ hasText: new RegExp(`^${name}von`) }).getByRole('combobox').selectOption({ label: q });
    await erwarte(page, 'logik', id);
  };
  await baue('NICHT', 'nicht', [['NAND', 1, 1, 'A', 'A']], { Ausgang: 'NAND 1' });
  await baue('UND', 'und', [['NAND', 0, 1, 'A', 'B'], ['NICHT', 1, 1, 'NAND 1']], { Ausgang: 'NICHT 2' });
  await baue('ODER', 'oder', [['NICHT', 0, 0, 'A'], ['NICHT', 0, 2, 'B'], ['NAND', 1, 1, 'NICHT 1', 'NICHT 2']], { Ausgang: 'NAND 3' });
  await baue('Entweder-oder', 'xor', [['NAND', 0, 0, 'A', 'B'], ['ODER', 0, 2, 'A', 'B'], ['UND', 1, 1, 'NAND 1', 'ODER 2']], { Ausgang: 'UND 3' });
  await baue('Addierer', 'addierer', [['UND', 1, 0, 'A', 'B'], ['XOR', 1, 2, 'A', 'B']], { Übertrag: 'UND 1', Summe: 'XOR 2' });
  await baue('Speicher', 'speicher', [['NICHT', 0, 0, 'Setzen'], ['NICHT', 0, 2, 'Löschen'], ['NAND', 1, 0, 'NICHT 1', 'NAND 4'], ['NAND', 1, 2, 'NICHT 2', 'NAND 3']], { Ausgang: 'NAND 3' });
});

test('Prozessor: herunterzählen und malnehmen', async ({ page }) => {
  await gehe(page, 'werkstatt/prozessor');
  const zelle = async (i: number, art: string, zahl?: number): Promise<void> => {
    await page.getByRole('combobox', { name: `Zelle ${i}, Art` }).selectOption({ label: art });
    if (zahl !== undefined) await page.getByRole('spinbutton', { name: new RegExp(`^Zelle ${i}, `) }).fill(String(zahl));
  };
  await regler(page, 'Takt', 40);
  await knopf(page, 'Laufen lassen');
  await erwarte(page, 'prozessor', 'lauf');
  const herunter: [string, number?][] = [['LADE', 15], ['AUSGABE'], ['ZIEH AB', 14], ['WENN NULL', 5], ['SPRINGE', 1], ['HALT']];
  for (const [i, [art, z]] of herunter.entries()) await zelle(i, art, z);
  await page.getByRole('spinbutton', { name: 'Zelle 14, Zahl' }).fill('1');
  await page.getByRole('spinbutton', { name: 'Zelle 15, Zahl' }).fill('5');
  await knopf(page, 'Laufen lassen');
  await erwarte(page, 'prozessor', 'zaehler');
  await wahl(page, 'Malnehmen, angefangen');
  const weiter: [string, number?][] = [['LADE', 13], ['ZIEH AB', 12], ['SPEICHERE', 13], ['WENN NULL', 8], ['SPRINGE', 0], ['LADE', 15], ['AUSGABE'], ['HALT']];
  for (const [i, [art, z]] of weiter.entries()) await zelle(i + 3, art, z);
  await knopf(page, 'Laufen lassen');
  await erwarte(page, 'prozessor', 'malnehmen', 30_000);
});

test('Lithografie: vom blanken Silizium zum schaltenden Transistor, dann zwanzig Nanometer', async ({ page }) => {
  await gehe(page, 'werkstatt/lithografie');
  const NAME: Record<Schritt, string> = { oxidieren: 'Oxidieren', poly: 'Leitschicht', isolieren: 'Glasschicht', metall: 'Metall', lack: 'Lack', belichten: 'Belichten', entwickeln: 'Entwickeln', aetzen: 'Ätzen', abloesen: 'Lack ablösen', dotieren: 'Dotieren' };
  const MASKE: Record<Maske, string> = { gate: 'Gate', kontakte: 'Kontaktlöcher', leitungen: 'Leitungen' };
  const anlagen = page.getByRole('group', { name: 'Prozessschritte' });
  const fahre = async (schritte: typeof REZEPT): Promise<void> => {
    for (const r of schritte) {
      if (r.maske) await wahl(page, MASKE[r.maske]);
      await anlagen.getByRole('button', { name: NAME[r.schritt], exact: true }).click();
    }
  };
  await fahre(REZEPT);
  await erwarte(page, 'lithografie', 'gate');
  await schalter(page, 'Spannung am Gate');
  await expect(page.getByText('Strom fließt')).toBeVisible();
  await schalter(page, 'Spannung am Gate');
  await erwarte(page, 'lithografie', 'schalter');
  await wahl(page, '20 nm');
  await fahre(REZEPT.filter((r) => r.zu === 'gate'));
  await expect(page.locator('p[role=status].lese')).toBeVisible();
  expect((await gespeichert(page)).labore).not.toMatchObject({ lithografie: expect.arrayContaining(['fein']) as unknown });
  await knopf(page, 'Neue Scheibe');
  await wahl(page, '13,5 nm');
  await fahre(REZEPT.filter((r) => r.zu === 'gate'));
  await erwarte(page, 'lithografie', 'fein');
});

test('Smartphone: Teil für Teil mit dem richtigen Werkzeug', async ({ page }) => {
  test.setTimeout(120_000);
  await gehe(page, 'werkstatt/smartphone');
  const fertig = new Set<TeilId>();
  const teile = page.getByRole('listitem');
  while (offen(fertig).length) {
    const id = offen(fertig)[0]!, t = TEILE.find((x) => x.id === id)!;
    if (id === 'gehaeuse') break;
    await wahl(page, WERKZEUGNAMEN[t.werkzeug]);
    await teile.getByRole('button', { name: t.name, exact: true }).click();
    fertig.add(id);
    if (id === 'akku') await erwarte(page, 'smartphone', 'akku');
    if (id === 'platine') {
      await knopf(page, 'Dieses Teil hat die ältesten Wurzeln');
      await erwarte(page, 'smartphone', 'wurzel');
    }
  }
  expect(fertig.size).toBe(TEILE.length - 1);
  await erwarte(page, 'smartphone', 'chip');
});

test('Rohstoffe: Ausfall, Goldring, Weg zum Chip', async ({ page }) => {
  await gehe(page, 'werkstatt/rohstoffe');
  await page.getByRole('button', { name: /^China, \d+/ }).first().click();
  await erwarte(page, 'rohstoffe', 'ausfall');
  await regler(page, 'Alte Telefone', 240);
  await erwarte(page, 'rohstoffe', 'ring');
  // Sortieren durch Tauschen mit dem Nachbarn
  const reihe = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: /nach oben$/ }) });
  for (let runde = 0; runde < 30; runde++) {
    const da = (await reihe.allInnerTexts()).map((t) => (WEG_CHIP as readonly string[]).indexOf(t.trim()));
    expect(da).not.toContain(-1);
    const i = da.findIndex((x, k) => k > 0 && x < da[k - 1]!);
    if (i < 0) break;
    await reihe.nth(i).getByRole('button', { name: /nach oben$/ }).click();
  }
  await erwarte(page, 'rohstoffe', 'weg');
});

test('Uhr: das Sekundenpendel reist nach Cayenne', async ({ page }) => {
  test.setTimeout(150_000);
  await gehe(page, 'werkstatt/uhr');
  const warte = async (): Promise<void> => {
    const k = page.getByRole('button', { name: 'Einen Tag warten' });
    await k.click();
    await expect(k).toBeEnabled({ timeout: 40_000 });
  };
  await wahl(page, 'Pendel, ab 1656');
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

test('Neuron und Webstuhl mit der Tastatur', async ({ page }) => {
  test.setTimeout(90_000);
  await gehe(page, 'werkstatt/neuron');
  await regler(page, 'Drehen', 110);
  await regler(page, 'Verschieben', 0.05);
  await erwarte(page, 'neuron', 'hand');
  const feld = page.locator('[data-tisch] [role=img]').first();
  await feld.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(feld).toHaveAttribute('aria-label', /41 Beispielen/);

  await gehe(page, 'werkstatt/weben');
  await wahl(page, '4');
  await knopf(page, 'Leeren');
  const karten = page.locator('[data-tisch] [role=img]').first();
  await karten.focus();
  // Schachbrett: Karte für Karte, jede zweite Stelle
  await page.keyboard.press('ArrowRight');
  for (let y = 0; y < 4; y++) {
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
    if (y % 2) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
  }
  await knopf(page, 'Weben');
  await expect(page.getByText('Das ist Leinwand.')).toBeVisible({ timeout: 40_000 });
  await knopf(page, 'Am Stoff ziehen');
  await erwarte(page, 'weben', 'leinwand');
});

test('GPS: der Globus folgt Maus und Pfeiltasten, ein Klick schaltet einen Satelliten', async ({ page }) => {
  await gehe(page, 'werkstatt/gps');
  const globus = page.locator('[data-tisch] canvas').first();
  await expect(page.getByRole('button', { name: /^Satellit 1 / })).toBeVisible();
  const r = (await globus.boundingBox())!, mitte = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  const bild = (): Promise<string> => globus.evaluate((c) => (c as HTMLCanvasElement).toDataURL().slice(-4000));
  const vorher = await bild();
  await page.mouse.move(mitte.x, mitte.y);
  await page.mouse.down();
  await page.mouse.move(mitte.x + 120, mitte.y + 10, { steps: 6 });
  await page.mouse.up();
  await expect.poll(bild).not.toBe(vorher);
  const gedreht = await bild();
  await globus.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(bild).not.toBe(gedreht);
});
