import { expect, feldbuch, gehe, keinUeberlauf, test } from './hilfe.ts';

test.beforeEach(({ page }) => feldbuch(page));

test('Karte: durch die Zeit ziehen, abspielen, Arten und Bereiche wählen', async ({ page }) => {
  await gehe(page, 'karte');
  const zeit = page.getByRole('slider', { name: 'Zeit' }),
    jahr = (): Promise<string | null> => zeit.getAttribute('aria-valuetext');
  await expect(zeit).toBeVisible();
  await zeit.fill('0');
  await expect.poll(jahr).toMatch(/^vor .* Jahren, /);
  const liste = page.getByText(/Orte? aus dieser Zeit$/);
  await expect(liste.first()).toBeVisible();
  // Tastatur: Der Zeiger läuft vorwärts
  const alt = Number(await zeit.inputValue());
  await zeit.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  expect(Number(await zeit.inputValue())).toBeGreaterThan(alt);
  // Die Marke steht dort, wohin der Zeiger zeigt, auch nahe den Enden
  const kern = page.locator('div:has(> input[type="range"])'),
    k = (await kern.boundingBox())!;
  for (const f of [0.04, 0.5, 0.96]) {
    const x = k.x + k.width * f;
    await page.mouse.click(x, k.y + k.height / 2);
    await expect
      .poll(async () => {
        const m = (await kern.locator('> i').boundingBox())!;
        return Math.abs(m.x + m.width / 2 - x);
      })
      .toBeLessThan(1.5);
  }
  // Abspielen und anhalten; danach steht das Jahr in der Adresse
  await page.getByRole('button', { name: 'Zeit abspielen' }).click();
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Anhalten' }).click();
  await expect(page).toHaveURL(/[?&]j=-?\d+/);
  // Wer alle Arten ausschaltet, bekommt wieder alle
  const arten = page.getByRole('group', { name: 'Arten von Ereignissen' }).getByRole('button');
  await expect(arten).toHaveCount(5);
  for (let i = 0; i < 4; i++) await arten.nth(i).click();
  await expect(arten.nth(0)).toHaveAttribute('aria-pressed', 'false');
  await arten.nth(4).click();
  await expect(arten.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('combobox', { name: 'Bereich' }).selectOption('medizin');
  await keinUeberlauf(page);
});

test('Karte: den Weg des Papiers verfolgen und die Regionen vergleichen', async ({ page }) => {
  await gehe(page, 'karte');
  await page.getByRole('link', { name: 'Papier', exact: true }).click();
  await expect(page).toHaveURL(/#\/karte\/papier/);
  await expect(page.getByRole('heading', { name: 'Papier', level: 1 })).toBeVisible();
  await expect(page.getByText(/^\d+ Orte$/).first()).toBeVisible();
  await page.getByRole('link', { name: 'Zurück zu allen Orten' }).click();
  await expect(page.getByRole('heading', { name: 'Weltkarte', level: 1 })).toBeVisible();
  await page.getByRole('radio', { name: 'Regionen im Vergleich' }).click();
  await expect(page).toHaveURL(/ansicht=regionen/);
  await expect(page.getByLabel('Zeitstreifen der Weltregionen')).toBeVisible();
  await keinUeberlauf(page);
});

test('Quellen: suchen, nach Art filtern, nach Jahr ordnen, zum Eintrag gehen', async ({ page }) => {
  await gehe(page, 'quellen');
  const treffer = page
      .getByRole('status')
      .filter({ hasText: /Quelle/ })
      .first(),
    n = async (): Promise<number> => Number((await treffer.innerText()).replace(/\D/g, ''));
  await expect.poll(n).toBeGreaterThan(700);
  const alle = await n();
  await page.getByRole('searchbox').fill('Lomekwi');
  await expect.poll(n).toBeLessThan(10);
  expect(await n()).toBeGreaterThan(0);
  await page.getByRole('searchbox').fill('gibtesnichtxyz');
  await page.getByRole('button', { name: /zurücksetzen|Alle zeigen/i }).click();
  await expect.poll(n).toBe(alle);
  await page
    .getByRole('group', { name: 'Art der Quelle' })
    .getByRole('button', { name: /^Buch|^Bücher/ })
    .click();
  await expect.poll(n).toBeLessThan(alle);
  await expect(page).toHaveURL(/art=buch/);
  await page.getByRole('radio', { name: 'Neueste zuerst' }).click();
  await expect(page).toHaveURL(/folge=jahr/);
  const jahre = (await page.locator('section > h2.zahl').allInnerTexts()).map(Number).filter((x) => x > 0);
  expect(jahre).toEqual([...jahre].sort((a, b) => b - a));
  // Jeder Beleg führt zurück zu dem, was er belegt
  await page.locator('section li a[href^="#/archiv/"]').first().click();
  await expect(page).toHaveURL(/#\/archiv\//);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
