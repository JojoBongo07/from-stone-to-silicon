/**
 * Rendert für jeden Eintrag mit Exponat ein Vorschaubild nach src/bilder/<id>.webp.
 *
 *   npm run thumbs                  nur fehlende Bilder
 *   npm run thumbs -- --alle        alles neu
 *   npm run thumbs -- rad glas      bestimmte Einträge neu
 *
 * Benötigt Chromium (Playwright); im Betrieb der Anwendung wird davon nichts gebraucht.
 */
import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const ZIEL = new URL('../src/bilder/', import.meta.url);
const B = 256, H = 208;
const argumente = process.argv.slice(2);
const alle = argumente.includes('--alle');
const nur = argumente.filter((a) => !a.startsWith('--'));

mkdirSync(ZIEL, { recursive: true });
const da = new Set(readdirSync(ZIEL).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)));
const server = await createServer({ logLevel: 'warn', server: { port: 5231, host: '127.0.0.1' } });
await server.listen();
const adresse = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let neu = 0;
const ohne: string[] = [];
const fehler: string[] = [];
try {
  const seite = await browser.newPage({ viewport: { width: 800, height: 700 } });
  seite.on('pageerror', (e) => fehler.push(e.message));
  await seite.goto(`${adresse}tools/vitrine.html`);
  const ids = await seite.evaluate(() => (window as unknown as { bereit: Promise<string[]> }).bereit);
  for (const f of da) if (!ids.includes(f)) unlinkSync(new URL(`${f}.webp`, ZIEL));
  for (const id of ids) {
    if (nur.length ? !nur.includes(id) : !alle && da.has(id)) continue;
    const url = await seite
      .evaluate(([i, b, h]) => (window as unknown as { klein(i: string, b: number, h: number): Promise<string | null> }).klein(i as string, b as number, h as number), [id, B, H])
      .catch((e: Error) => (fehler.push(`${id}: ${e.message.split('\n')[0]}`), null));
    if (!url) {
      ohne.push(id);
      continue;
    }
    writeFileSync(new URL(`${id}.webp`, ZIEL), Buffer.from(url.split(',')[1]!, 'base64'));
    neu++;
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(`${neu} Bilder geschrieben, ${ohne.length} Einträge ohne Exponat${ohne.length ? `: ${ohne.join(', ')}` : ''}`);
if (fehler.length) {
  console.error(fehler.join('\n'));
  process.exitCode = 1;
}
