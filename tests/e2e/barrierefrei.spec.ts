import AxeBuilder from '@axe-core/playwright';
import { ANSICHTEN, expect, feldbuch, gehe, test } from './hilfe.ts';

for (const a of ANSICHTEN)
  test(`barrierefrei: „${a || 'Start'}“`, async ({ page }) => {
    await feldbuch(page);
    await gehe(page, a);
    // Aufgeschobenes Zeichnen verschiebt Zeilen, während die Prüfung rollt; feste Leisten verdecken sie dann
    await page.addStyleTag({ content: '*{content-visibility:visible!important}' });
    await page.waitForTimeout(600);
    const { violations } = await new AxeBuilder({ page: page as never })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
      .analyze();
    expect(
      violations.map(
        (v) =>
          `${v.id}: ${v.nodes
            .slice(0, 3)
            .map((n) => `${n.target.join(' ')} (${n.failureSummary?.split('\n').at(1)?.trim()})`)
            .join(' | ')}`,
      ),
    ).toEqual([]);
  });
