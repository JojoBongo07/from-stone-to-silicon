/**
 * Rendert von jedem Schauplatz der Reise ein Standbild nach src/bilder/szenen/<epoche>.webp. Es steht auf der
 * Bühne, bis die 3D-Szene fertig ist, und bleibt stehen, wo es kein WebGL gibt.
 *
 *   npm run stills                  alle Schauplätze
 *   npm run stills -- saat erz      bestimmte
 *
 * Benötigt Chromium (Playwright); im Betrieb der Anwendung wird davon nichts gebraucht.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { EPOCHS } from '../src/content/vocab.ts';

const ZIEL = new URL('../src/bilder/szenen/', import.meta.url);
const B = 960,
  H = 720;
const nur = process.argv.slice(2);
const liste = EPOCHS.filter((e) => !nur.length || nur.includes(e));

mkdirSync(ZIEL, { recursive: true });
const server = await createServer({ logLevel: 'warn', server: { port: 5232, host: '127.0.0.1' } });
await server.listen();
const adresse = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const fehler: string[] = [];
try {
  // Doppelt groß gerendert und verkleinert: glatte Kanten ohne feines Flimmern
  const arbeite = async (): Promise<void> => {
    for (let id = liste.shift(); id; id = liste.shift()) {
      const seite = await browser.newPage();
      try {
        await seite.goto(`${adresse}tools/szene.html?id=${id}&b=${B * 2}&h=${H * 2}&still`);
        const url = await seite.waitForFunction(() => (window as unknown as { still?: string }).still, null, {
          timeout: 180_000,
        });
        const bild = Buffer.from((await url.jsonValue())!.split(',')[1]!, 'base64');
        writeFileSync(new URL(`${id}.webp`, ZIEL), bild);
        console.log(`${id}: ${Math.round(bild.length / 1000)} kB`);
      } catch (e) {
        fehler.push(`${id}: ${(e as Error).message.split('\n')[0]}`);
      }
      await seite.close();
    }
  };
  await Promise.all([arbeite(), arbeite(), arbeite()]);
} finally {
  await browser.close();
  await server.close();
}
if (fehler.length) {
  console.error(fehler.join('\n'));
  process.exitCode = 1;
}
