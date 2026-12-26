import { readFileSync } from 'node:fs';
import { entscheide, leererPlan, neu, passeAn, runde } from '../../src/tal/maschine.ts';
import { rateBau, rateFokus, ratePlan, rateWahl } from '../../src/tal/rat.ts';
import type { Plan, Zustand } from '../../src/tal/typen.ts';
import { expect, feldbuch, gehe, keinUeberlauf, test } from './hilfe.ts';
import type { Locator, Page } from '@playwright/test';

test.beforeEach(({ page }) => feldbuch(page));

async function beginne(page: Page): Promise<void> {
  await gehe(page, 'tal');
  await page.getByRole('button', { name: 'Hier beginnen' }).click();
  await expect(page.getByRole('button', { name: 'Eine Generation weiter' })).toBeVisible();
}
const ereignis = (page: Page): Locator => page.locator('section[aria-labelledby="ereignis"]');
/** Eine Generation weiter; Ereignisse werden mit der ersten freien Antwort entschieden */
async function generation(page: Page): Promise<void> {
  const weiter = page.getByRole('button', { name: 'Eine Generation weiter' });
  if (
    !(await weiter.isEnabled().catch(() => false)) ||
    (await page.getByRole('button', { name: 'Erst entscheiden' }).count())
  ) {
    const wahl = ereignis(page).locator('ul button:enabled').first();
    if (await wahl.count()) await wahl.click();
  }
  await weiter.click({ timeout: 5000 });
}

test('Hände umverteilen ändert die Vorausschau', async ({ page }) => {
  await beginne(page);
  await expect(page.getByText('Alle verteilt')).toBeVisible();
  await page.getByRole('button', { name: 'Versuchen: eine Hand weniger' }).click();
  await expect(page.getByText('Eine Hand ist frei')).toBeVisible();
  await page.getByRole('button', { name: 'Sammeln: eine Hand mehr' }).click();
  await expect(
    page.getByLabel('Sammeln: 5 Hände').or(page.getByText('Sammeln: 5 Hände')).first(),
  ).toBeAttached();
  await expect(page.getByText('Alle verteilt')).toBeVisible();
});

test('Spielstand überlebt Neuladen, Sichern, Löschen und Einlesen', async ({ page }) => {
  await beginne(page);
  await generation(page);
  const url = page.url();
  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(
    page
      .getByRole('button', { name: 'Eine Generation weiter' })
      .or(page.getByRole('button', { name: 'Erst entscheiden' }))
      .first(),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Spielstand' }).first().click();
  const [datei] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Spielstand sichern' }).click(),
  ]);
  const pfad = await datei.path();
  expect(JSON.parse(readFileSync(pfad, 'utf8'))).toBeTruthy();
  await gehe(page, 'tal');
  await page
    .getByRole('button', { name: /^Spielstand löschen/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Löschen', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Spielstand löschen/ })).toHaveCount(0);
  await page.locator('input[type=file]').setInputFiles(pfad);
  await expect(page.getByText('Spielstand eingelesen.')).toBeVisible();
});

test('eine fremde Datei wird freundlich abgelehnt', async ({ page }) => {
  await gehe(page, 'tal');
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hallo":1}') });
  await expect(page.getByText('Diese Datei enthält keinen Spielstand aus dem Tal.')).toBeVisible();
});

/** Auf dem Telefon liegt die Arbeit in einem eigenen Blatt, am Rechner steht sie immer links */
async function blatt(page: Page, name: RegExp): Promise<void> {
  const r = page.getByRole('radio', { name });
  if (await r.count()) await r.first().click();
}

/** Beantwortet ein offenes Ereignis mit der ersten freien Antwort und liest, was daraus folgt */
async function entscheideEreignis(page: Page): Promise<boolean> {
  const wahl = ereignis(page).locator('ul button:enabled');
  if (!(await wahl.count())) return false;
  await wahl.first().click();
  const gelesen = ereignis(page).getByRole('button', { name: 'Weiter', exact: true });
  await expect(gelesen).toBeVisible();
  await gelesen.click();
  return true;
}

test('eine Partie: Rat, Ideen, Bauten und Ereignisse über viele Generationen', async ({ page }) => {
  test.setTimeout(150_000);
  await beginne(page);
  const zahl = async (): Promise<number> =>
    Number((await page.locator('[data-kopf] h1 + p').innerText()).replace(/\D/g, ''));
  let ereignisse = 0,
    verfolgt = 0;
  const wahl = ereignis(page).locator('ul button:enabled'),
    weiter = page.getByRole('button', { name: 'Eine Generation weiter' });
  while ((await zahl()) < 26) {
    // Erst wenn das Spiel wieder bereit ist: Ereignisse erscheinen einen Augenblick nach der neuen Generation
    await expect(wahl.first().or(weiter.and(page.locator(':enabled')))).toBeVisible();
    if (await entscheideEreignis(page)) {
      ereignisse++;
      continue;
    }
    await blatt(page, /^Ideen/);
    const idee = page.getByRole('button', { name: /: Verfolgen$/ }).first();
    if ((await idee.count()) && (await idee.isEnabled())) {
      await idee.click();
      verfolgt++;
    }
    const bau = page
      .getByRole('button', { name: /: Bauen$/ })
      .and(page.locator(':enabled'))
      .first();
    if (await bau.count()) await bau.click();
    await blatt(page, /^Arbeit/);
    await page.getByRole('button', { name: 'Rat der Alten' }).click();
    const vorher = await zahl();
    await weiter.click();
    await expect.poll(zahl).toBe(vorher + 1);
  }
  expect(verfolgt, 'verfolgte Ideen').toBeGreaterThan(3);
  expect(ereignisse, 'Ereignisse').toBeGreaterThan(0);
  const { z } = await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.startsWith('stein-silizium:tal:'))!;
    return JSON.parse(localStorage.getItem(k)!) as {
      z: { menschen: number; wissen: Record<string, unknown> };
    };
  });
  expect(z.menschen).toBeGreaterThan(30);
  expect(Object.keys(z.wissen).length).toBeGreaterThan(8);
  // Ein offenes Ereignis liegt auf dem Telefon über den Reitern
  await expect(wahl.first().or(weiter.and(page.locator(':enabled')))).toBeVisible();
  await entscheideEreignis(page);
  for (const b of [/^Können/, /^Land/, /^Chronik/]) {
    await blatt(page, b);
    await keinUeberlauf(page);
  }
  // In der Chronik führt kein Knopf mehr zu ihr
  await expect(page.getByRole('button', { name: 'Alles in der Chronik' })).toHaveCount(0);
});

test('Zeitraffer: mehrere Generationen am Stück, bis etwas geschieht oder du anhältst', async ({ page }) => {
  await beginne(page);
  // Ohne Versuche und Erkundung geschieht lange nichts
  await page.getByRole('button', { name: 'Weiter, bis etwas geschieht' }).click();
  const halt = page.getByRole('button', { name: 'Anhalten' });
  const weiter = page
    .getByRole('button', { name: 'Eine Generation weiter' })
    .or(page.getByRole('button', { name: 'Erst entscheiden' }));
  await expect(halt.or(weiter).first()).toBeVisible();
  if (await halt.count()) await halt.click().catch(() => undefined);
  await expect(weiter.first()).toBeVisible({ timeout: 15_000 });
  expect(Number((await page.locator('[data-kopf] h1 + p').innerText()).replace(/\D/g, ''))).toBeGreaterThan(
    1,
  );
});

test('die Werte im Kopf erklären sich auf Antippen', async ({ page }) => {
  await beginne(page);
  await page.getByRole('button', { name: 'Zusammenhalt' }).click();
  await expect(page.getByText(/^Zusammenhalt: \d+ von 100\. Sinkt er unter 20/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText(/^Zusammenhalt: \d+ von 100/)).toBeHidden();
});

/** Spielt ohne Oberfläche bis zur letzten Runde, bevor `halt` zutrifft */
function kurzVor(halt: (z: Zustand) => boolean, plan: (z: Zustand) => Plan, saat = 7): Zustand {
  let z = neu('aue', saat),
    davor = z;
  for (let i = 0; i < 600 && !halt(z); i++) {
    if (z.ereignis) z = entscheide(z, rateWahl(z));
    else {
      const b = rateBau(z);
      davor = {
        ...z,
        fokus: rateFokus(z),
        baustelle: z.baustelle ?? (b ? { id: b, stand: 0 } : null),
        plan: passeAn(z, plan(z)),
      };
      z = runde(davor);
    }
  }
  expect(halt(z), 'Partie erreicht das Ziel').toBe(true);
  return davor;
}
async function einlesen(page: Page, z: Zustand): Promise<void> {
  await gehe(page, 'tal');
  await page.locator('input[type=file]').setInputFiles({
    name: 'tal.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ art: 'tal', version: 1, id: 'aue-probe', zeit: 1, z, hinweise: [] }),
    ),
  });
  await expect(page.getByRole('button', { name: 'Eine Generation weiter' })).toBeVisible();
}

test('der erste Chip: Der Rückblick öffnet sich und vergleicht mit der Geschichte', async ({ page }) => {
  await einlesen(
    page,
    kurzVor((z) => z.bauten.includes('reinraum'), ratePlan),
  );
  await page.getByRole('button', { name: 'Eine Generation weiter' }).click();
  const d = page.getByRole('dialog');
  await expect(d).toBeVisible({ timeout: 15_000 });
  await expect(d.getByRole('list', { name: 'Euer Tal' })).toBeVisible();
  await d.getByRole('button', { name: 'Zurück ins Tal' }).click();
  await expect(d).toBeHidden();
});

test('ein Tal ohne Nahrung erlischt, und das Spiel sagt es', async ({ page }) => {
  await einlesen(
    page,
    kurzVor(
      (z) => !!z.zuEnde,
      () => ({ ...leererPlan(), versuchen: 12 }),
    ),
  );
  await expect(page.getByText(/^Nahrung für \d+/)).toBeVisible();
  await page.getByRole('button', { name: 'Eine Generation weiter' }).click();
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Ein anderes Tal' })).toBeVisible();
});

for (const [breite, hoehe] of [
  [390, 844],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1280, 800],
] as const)
  test(`Ereignis bei ${breite} × ${hoehe}: Der Fokus bleibt sichtbar, eingeklappt ist alles frei`, async ({
    page,
  }, info) => {
    test.skip(info.project.name === 'telefon', 'setzt die Größe selbst');
    await page.setViewportSize({ width: breite, height: hoehe });
    await einlesen(
      page,
      kurzVor((z) => !!z.ereignis, ratePlan),
    );
    await page.getByRole('button', { name: 'Eine Generation weiter' }).click();
    const karte = ereignis(page);
    await expect(karte.getByRole('heading')).toBeFocused();

    /** Bedienelemente, deren Mitte die Karte verdeckt; mit `nur` allein das mit dem Fokus */
    const verdeckt = (nur: boolean): Promise<string[]> =>
      page.evaluate((nur) => {
        const k = document.querySelector('section[aria-labelledby="ereignis"]')!;
        /** Was aus seinem Rollkasten hinausgerollt ist, liegt unter nichts */
        const imBild = (e: Element, x: number, y: number): boolean => {
          for (let p = e.parentElement; p; p = p.parentElement) {
            const r = p.getBoundingClientRect();
            if (getComputedStyle(p).overflowY !== 'visible' && (y < r.top || y > r.bottom)) return false;
          }
          return !k.contains(e) && k.contains(document.elementFromPoint(x, y));
        };
        return [...document.querySelectorAll(nur ? ':focus' : 'main button, main a, main [role="radio"]')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return imBild(e, r.x + r.width / 2, r.y + r.height / 2);
          })
          .map((e) => e.getAttribute('aria-label') ?? e.textContent);
      }, nur);
    let draussen = 0;
    for (let i = 0; i < 18; i++) {
      await page.keyboard.press('Tab');
      await expect.poll(() => verdeckt(true)).toEqual([]);
      if (!(await karte.evaluate((k) => k.contains(document.activeElement)))) draussen++;
    }
    expect(draussen, 'Ziele hinter der Karte').toBeGreaterThan(5);

    const zu = karte.getByRole('button', { name: 'Ereignis einklappen' });
    if (await zu.count()) await zu.click();
    expect(await verdeckt(false)).toEqual([]);
    await karte.getByRole('button', { name: 'Ereignis aufklappen' }).click();
    expect(await entscheideEreignis(page)).toBe(true);
    await expect(karte).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Eine Generation weiter' })).toBeEnabled();
  });
