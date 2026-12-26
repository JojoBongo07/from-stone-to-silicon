import { REZEPT, type Maske, type Schritt } from '../../src/labor/modelle/lithografie.ts';
import { WEG_CHIP } from '../../src/labor/modelle/rohstoffe.ts';
import { TEILE, WERKZEUGNAMEN, offen, type TeilId } from '../../src/labor/modelle/smartphone.ts';
import { expect, feldbuch, gehe, gespeichert, test } from './hilfe.ts';
import {
  ausBild,
  befund,
  bisFertig,
  buehne,
  erwarte,
  geloest,
  knopf,
  regler,
  schalter,
  stelle,
  wahl,
} from './labor.ts';

/** Spielproben: Strom, Zeichen und Rechnen */
test.beforeEach(({ page }) => feldbuch(page));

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
    const k = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Umpolen')!,
      bild = document.querySelector('[data-tisch] [role=img]')!;
    const hz = (): number =>
      Number(/([\d,]+) Drehungen/.exec(bild.getAttribute('aria-label')!)![1]!.replace(',', '.'));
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

test('Stromkreis: Reihe, nebeneinander, Schalter', async ({ page }) => {
  await gehe(page, 'werkstatt/stromkreis');
  const brett = page.locator('[data-tisch] canvas').first();
  const tippe = async (platz: string): Promise<void> => {
    const r = (await brett.boundingBox())!,
      z = Math.min((r.width - 48) / 5, (r.height - 56) / 3, 150);
    const [i, j, w] = platz.split(',');
    const x = Number(i) + (w === 'w' ? 0.5 : 0),
      y = Number(j) + (w === 'w' ? 0 : 0.5);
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
  const baue = async (
    aufgabe: string,
    id: string,
    gatter: [art: string, spalte: number, zeile: number, ...ein: string[]][],
    aus: Record<string, string>,
  ): Promise<void> => {
    await page
      .getByRole('radiogroup', { name: 'Was möchtest du bauen?' })
      .getByRole('radio', { name: aufgabe, exact: true })
      .click();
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
    for (const [name, q] of Object.entries(aus))
      await page
        .getByRole('listitem')
        .filter({ hasText: new RegExp(`^${name}von`) })
        .getByRole('combobox')
        .selectOption({ label: q });
    await erwarte(page, 'logik', id);
  };
  await baue('NICHT', 'nicht', [['NAND', 1, 1, 'A', 'A']], { Ausgang: 'NAND 1' });
  await baue(
    'UND',
    'und',
    [
      ['NAND', 0, 1, 'A', 'B'],
      ['NICHT', 1, 1, 'NAND 1'],
    ],
    { Ausgang: 'NICHT 2' },
  );
  await baue(
    'ODER',
    'oder',
    [
      ['NICHT', 0, 0, 'A'],
      ['NICHT', 0, 2, 'B'],
      ['NAND', 1, 1, 'NICHT 1', 'NICHT 2'],
    ],
    { Ausgang: 'NAND 3' },
  );
  await baue(
    'Entweder-oder',
    'xor',
    [
      ['NAND', 0, 0, 'A', 'B'],
      ['ODER', 0, 2, 'A', 'B'],
      ['UND', 1, 1, 'NAND 1', 'ODER 2'],
    ],
    { Ausgang: 'UND 3' },
  );
  await baue(
    'Addierer',
    'addierer',
    [
      ['UND', 1, 0, 'A', 'B'],
      ['XOR', 1, 2, 'A', 'B'],
    ],
    { Übertrag: 'UND 1', Summe: 'XOR 2' },
  );
  await baue(
    'Speicher',
    'speicher',
    [
      ['NICHT', 0, 0, 'Setzen'],
      ['NICHT', 0, 2, 'Löschen'],
      ['NAND', 1, 0, 'NICHT 1', 'NAND 4'],
      ['NAND', 1, 2, 'NICHT 2', 'NAND 3'],
    ],
    { Ausgang: 'NAND 3' },
  );
});

test('Prozessor: herunterzählen und malnehmen', async ({ page }) => {
  await gehe(page, 'werkstatt/prozessor');
  const zelle = async (i: number, art: string, zahl?: number): Promise<void> => {
    await page.getByRole('combobox', { name: `Zelle ${i}, Art` }).selectOption({ label: art });
    if (zahl !== undefined)
      await page.getByRole('spinbutton', { name: new RegExp(`^Zelle ${i}, `) }).fill(String(zahl));
  };
  await regler(page, 'Takt', 40);
  await knopf(page, 'Laufen lassen');
  await erwarte(page, 'prozessor', 'lauf');
  const herunter: [string, number?][] = [
    ['LADE', 15],
    ['AUSGABE'],
    ['ZIEH AB', 14],
    ['WENN NULL', 5],
    ['SPRINGE', 1],
    ['HALT'],
  ];
  for (const [i, [art, z]] of herunter.entries()) await zelle(i, art, z);
  await page.getByRole('spinbutton', { name: 'Zelle 14, Zahl' }).fill('1');
  await page.getByRole('spinbutton', { name: 'Zelle 15, Zahl' }).fill('5');
  await knopf(page, 'Laufen lassen');
  await erwarte(page, 'prozessor', 'zaehler');
  await wahl(page, 'Malnehmen, angefangen');
  const weiter: [string, number?][] = [
    ['LADE', 13],
    ['ZIEH AB', 12],
    ['SPEICHERE', 13],
    ['WENN NULL', 8],
    ['SPRINGE', 0],
    ['LADE', 15],
    ['AUSGABE'],
    ['HALT'],
  ];
  for (const [i, [art, z]] of weiter.entries()) await zelle(i + 3, art, z);
  await knopf(page, 'Laufen lassen');
  await erwarte(page, 'prozessor', 'malnehmen', 30_000);
});

test('Lithografie: vom blanken Silizium zum schaltenden Transistor, dann zwanzig Nanometer', async ({
  page,
}) => {
  await gehe(page, 'werkstatt/lithografie');
  const NAME: Record<Schritt, string> = {
    oxidieren: 'Oxidieren',
    poly: 'Leitschicht',
    isolieren: 'Glasschicht',
    metall: 'Metall',
    lack: 'Lack',
    belichten: 'Belichten',
    entwickeln: 'Entwickeln',
    aetzen: 'Ätzen',
    abloesen: 'Lack ablösen',
    dotieren: 'Dotieren',
  };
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
  expect((await gespeichert(page)).labore).not.toMatchObject({
    lithografie: expect.arrayContaining(['fein']) as unknown,
  });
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
    const id = offen(fertig)[0]!,
      t = TEILE.find((x) => x.id === id)!;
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
  await page
    .getByRole('button', { name: /^China, \d+/ })
    .first()
    .click();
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
    await reihe
      .nth(i)
      .getByRole('button', { name: /nach oben$/ })
      .click();
  }
  await erwarte(page, 'rohstoffe', 'weg');
});

test('GPS: der Globus folgt Maus und Pfeiltasten, ein Klick schaltet einen Satelliten', async ({ page }) => {
  await gehe(page, 'werkstatt/gps');
  const globus = page.locator('[data-tisch] canvas').first();
  await expect(page.getByRole('button', { name: /^Satellit 1 / })).toBeVisible();
  const r = (await globus.boundingBox())!,
    mitte = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  const bild = (): Promise<string> =>
    globus.evaluate((c) => (c as HTMLCanvasElement).toDataURL().slice(-4000));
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

test('GPS: zwei Kreise, drei Kreise, Schlucht', async ({ page }) => {
  test.setTimeout(120_000);
  await gehe(page, 'werkstatt/gps');
  const sat = (n: number): Promise<void> =>
    page.getByRole('button', { name: new RegExp(`^Satellit ${n} `) }).click();
  await sat(1);
  await sat(3);
  for (const v of [-1, -2, -1, 0]) await regler(page, 'Empfängeruhr', v);
  await erwarte(page, 'gps', 'zwei');
  await sat(5);
  // Die Uhr in kleinen Schritten verstellen, bis sich alle Kreise in einem Punkt treffen
  suche: for (const s of [1, -1])
    for (let v = 0; Math.abs(v) <= 6; v += s * 0.08) {
      await regler(page, 'Empfängeruhr', Number(v.toFixed(2)) || 0);
      if ((await befund(page)).startsWith('Alle Kreise')) break suche;
    }
  await erwarte(page, 'gps', 'finden');
  // Wie genau drei genügen, hängt davon ab, wie weit sie am Himmel auseinanderstehen: Dreiergruppen durchgehen
  const alle = page.getByRole('button', { name: /^Satellit \d/ }),
    n = await alle.count();
  const nurDiese = async (gruppe: number[]): Promise<void> => {
    for (let i = 0; i < n; i++)
      if (((await alle.nth(i).getAttribute('aria-pressed')) === 'true') !== gruppe.includes(i))
        await alle.nth(i).click();
  };
  gruppen: for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      for (let c = b + 1; c < n; c++) {
        await nurDiese([a, b, c]);
        await page.waitForTimeout(350);
        if ((await geloest(page, 'gps')).includes('guete')) break gruppen;
      }
  await erwarte(page, 'gps', 'guete', 2000);
  await schalter(page, 'Zwischen hohen Häusern');
  for (let i = 0; i < (await alle.count()); i++)
    if ((await alle.nth(i).getAttribute('aria-pressed')) !== 'true') await alle.nth(i).click();
  await erwarte(page, 'gps', 'schlucht');
});

test('Pakete: vier Wege, zwei Ausfälle, feste Leitung, beste Größe', async ({ page }) => {
  test.setTimeout(150_000);
  await gehe(page, 'werkstatt/pakete');
  await regler(page, 'Paketgröße', 5);
  await knopf(page, 'Senden');
  await erwarte(page, 'pakete', 'wege', 40_000);
  await expect(page.getByRole('button', { name: 'Senden', exact: true })).toBeEnabled({ timeout: 40_000 });
  await knopf(page, 'Senden');
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: /^SRI–Utah/ }).click();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /^RAND–BBN/ }).click();
  await erwarte(page, 'pakete', 'ausfall', 60_000);
  await page.getByRole('button', { name: /^SRI–Utah/ }).click();
  await page.getByRole('button', { name: /^RAND–BBN/ }).click();
  await regler(page, 'Rauschen', 4);
  for (const g of [2, 12, 24, 5, 4, 6, 3]) {
    await regler(page, 'Paketgröße', g);
    await bisFertig(page, 'Vierzig Sendungen messen');
    if ((await geloest(page, 'pakete')).includes('groesse')) break;
  }
  await erwarte(page, 'pakete', 'groesse');
  await regler(page, 'Rauschen', 0);
  await wahl(page, 'Feste Leitung');
  await knopf(page, 'Anrufen');
  await page.waitForTimeout(6000);
  // Eine der Leitungen, über die gerade gesprochen wird
  for (const l of await page.getByRole('button', { name: /^[A-Z][A-Za-z]+–[A-Za-z]+ heil/ }).all()) {
    if ((await geloest(page, 'pakete')).includes('gespraech')) break;
    await l.click();
  }
  await erwarte(page, 'pakete', 'gespraech');
});

test('Telegraf: morsen, lesen, Relais, Atlantikkabel', async ({ page }) => {
  test.setTimeout(150_000);
  await gehe(page, 'werkstatt/telegraf');
  const taste = page.getByRole('button', { name: 'Taste halten' });
  await taste.focus();
  for (const ms of [420, 110, 110]) {
    await page.keyboard.down(' ');
    await page.waitForTimeout(ms);
    await page.keyboard.up(' ');
    await page.waitForTimeout(1050);
  }
  await erwarte(page, 'telegraf', 'taste');
  await regler(page, 'Entfernung', 600);
  await stelle(page, 'Regen', true);
  await regler(page, 'Zellen je Station', 60);
  await regler(page, 'Relais unterwegs', 1);
  await knopf(page, 'Strich');
  await erwarte(page, 'telegraf', 'weit');
  await knopf(page, 'Wort empfangen');
  const feld = page.getByLabel('Was steht auf dem Streifen?');
  await expect(feld).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(9000);
  for (const w of [
    'GOLD',
    'POST',
    'ZUG',
    'EIS',
    'UHR',
    'RAD',
    'OFEN',
    'GLAS',
    'STAHL',
    'DRAHT',
    'NEBEL',
    'HAFEN',
  ]) {
    await feld.fill(w);
    await knopf(page, 'Prüfen');
    if ((await geloest(page, 'telegraf')).includes('lesen') || (await befund(page)).includes('richtig'))
      break;
  }
  await erwarte(page, 'telegraf', 'lesen');
  await wahl(page, 'Durchs Meer');
  const tempo = (w: number): Promise<void> =>
    regler(page, 'Tempo', Math.round((200 * Math.log(w / 0.5)) / Math.log(120)) / 2);
  await wahl(page, 'Lichtfleck am Spiegel');
  await tempo(6);
  await bisFertig(page, 'Senden');
  await erwarte(page, 'telegraf', 'spiegel');
  await knopf(page, 'Halbes Kabel');
  await tempo(22);
  await bisFertig(page, 'Senden');
  await erwarte(page, 'telegraf', 'quadrat');
});

test('Neuron: von Hand, lernend, am Kreuz gescheitert, mit Zwischenneuronen', async ({ page }) => {
  test.setTimeout(150_000);
  await gehe(page, 'werkstatt/neuron');
  await regler(page, 'Drehen', 110);
  await regler(page, 'Verschieben', 0.05);
  await erwarte(page, 'neuron', 'hand');
  const lerne = async (aufgabe: string, versuche: number): Promise<void> => {
    for (let i = 0; i < versuche; i++) {
      await knopf(page, 'Vergessen');
      await knopf(page, 'Lernen');
      await page.waitForTimeout(400);
      await expect(page.getByRole('button', { name: 'Lernen', exact: true })).toBeVisible({
        timeout: 40_000,
      });
      if ((await geloest(page, 'neuron')).includes(aufgabe)) return;
    }
    await erwarte(page, 'neuron', aufgabe);
  };
  await lerne('regel', 3);
  await wahl(page, 'Über Kreuz');
  await lerne('kreuz', 1);
  await regler(page, 'Zwischenneuronen', 3);
  await lerne('schicht', 8);
  await wahl(page, 'Ring');
  await lerne('sparsam', 12);
  // Eigenes Beispiel mit der Tastatur
  await wahl(page, 'Zwei Haufen');
  await buehne(page).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(buehne(page)).toHaveAttribute('aria-label', /41 Beispielen/);
});

test('Sprachmodell: Salat, Schleife, Abschrift, neuer Satz', async ({ page }) => {
  test.setTimeout(120_000);
  await gehe(page, 'werkstatt/sprachmodell');
  const bis = async (aufgabe: string, hoechstens = 6): Promise<void> => {
    for (let i = 0; i < hoechstens; i++) {
      await bisFertig(page, 'Zwanzig Wörter');
      if ((await geloest(page, 'sprachmodell')).includes(aufgabe)) return;
    }
    await erwarte(page, 'sprachmodell', aufgabe);
  };
  await regler(page, 'Gedächtnis', 0);
  await bis('salat');
  await knopf(page, 'Die Menschen');
  await regler(page, 'Gedächtnis', 1);
  await regler(page, 'Wagemut', 0);
  await bis('schleife');
  await knopf(page, 'Das Rad');
  await regler(page, 'Gedächtnis', 4);
  await regler(page, 'Wagemut', 1);
  await bis('abschrift');
  await knopf(page, 'Um 1900');
  await regler(page, 'Gedächtnis', 2);
  await bis('satz');
});
