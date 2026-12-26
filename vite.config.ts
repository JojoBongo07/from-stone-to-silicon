import { defineConfig, type CSSOptions } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

/** Auf Touchgeräten bliebe `:hover` nach dem Antippen haften. Solche Regeln gelten nur, wo ein Zeiger schweben kann. */
const schweben: CSSOptions['postcss'] = {
  plugins: [
    {
      postcssPlugin: 'schweben-nur-mit-zeiger',
      Once(root, { AtRule }) {
        root.walkRules(/:hover/, (r) => {
          if (r.parent?.type === 'atrule' && 'params' in r.parent && r.parent.params === '(hover: hover)')
            return;
          const ohne = r.selectors.filter((x) => !x.includes(':hover'));
          if (ohne.length) {
            r.before(r.clone({ selectors: ohne }));
            r.selectors = r.selectors.filter((x) => x.includes(':hover'));
          }
          const huelle = new AtRule({ name: 'media', params: '(hover: hover)' });
          r.replaceWith(huelle);
          huelle.append(r);
        });
      },
    },
  ],
};

export default defineConfig({
  // Relative Pfade: Die Anwendung läuft in jedem Unterverzeichnis ohne Server-Regeln.
  base: './',
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  css: { postcss: schweben },
  build: {
    // Untergrenze: Containerabfragen, color-mix und :has(). Siehe docs/INSTALLATION.md
    target: ['es2022', 'chrome111', 'edge111', 'firefox121', 'safari16.4'],
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three/')) return 'three';
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react';
          return undefined;
        },
      },
    },
  },
});
