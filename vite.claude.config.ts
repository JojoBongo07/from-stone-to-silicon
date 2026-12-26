import { defineConfig, type Plugin } from 'vite';
import base from './vite.config.ts';

/**
 * Baut die Anwendung als Seite für claude.ai nach `seite/`: wenige, kurz benannte Dateien, denn jede wird dort
 * einzeln angemeldet. Die Bilder bleiben eigene Dateien, damit der Start klein ist. Siehe docs/DEPLOYMENT.md
 */
const SUCHE =
  'Interaktives Museum der Technikgeschichte auf Deutsch, vom Faustkeil bis zur künstlichen Intelligenz. Mit 3D-Reise durch 17 Epochen, Technologiebaum mit 292 Erfindungen, Weltkarte, Archiv mit Quellen, 33 Experimenten und dem Aufbauspiel Das Tal. Dunkler Feuerstein und helle Kreide. Auch: Zeitreise, Tech-Tree, Lernspiel, Enzyklopädie.';
const kopf: Plugin = {
  name: 'kopf-fuer-claude',
  transformIndexHtml: (h) =>
    h
      .replace(', viewport-fit=cover', '')
      .replace('</title>', `</title>\n    <meta name="claude:search" content="${SUCHE}" />`),
};
const nummern = new Map<string, number>();
const nummer = (art: string, name: string): string => {
  const k = `${art}/${name}`;
  if (!nummern.has(k)) nummern.set(k, [...nummern.keys()].filter((x) => x.startsWith(`${art}/`)).length + 1);
  return `${art}/${nummern.get(k)}[extname]`;
};

export default defineConfig({
  ...base,
  plugins: [...(base.plugins ?? []), kopf],
  build: {
    ...base.build,
    outDir: 'seite',
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        entryFileNames: 'j/start.js',
        chunkFileNames: 'j/[name].js',
        assetFileNames: (a) => {
          const name = a.originalFileNames[0] ?? a.names[0] ?? '';
          return name.endsWith('.webp')
            ? nummer('b', name)
            : name.endsWith('.woff2')
              ? nummer('f', name)
              : 'j/[name][extname]';
        },
        // Ohne `false` zöge die erste Gruppe auch Bausteine an sich, die schon der Start braucht
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: 'three', test: /node_modules\/three\// },
            { name: 'react', test: /node_modules\/(react|scheduler)/ },
            { name: 'szenen', test: /\/src\/reise\/szenen\// },
            { name: 'versuche', test: /\/src\/labor\/(versuche|modelle)\// },
            { name: 'exponate', test: /\/src\/exponate\/(?!index)/ },
          ],
        },
      },
    },
  },
});
