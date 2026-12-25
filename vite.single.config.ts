import { mergeConfig, defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import base from './vite.config.ts';

/** Baut die gesamte Anwendung als eine einzige HTML-Datei (offline per Doppelklick nutzbar). */
export default mergeConfig(
  { ...base, build: { ...base.build, rollupOptions: {} } },
  defineConfig({
    define: { __EINZELDATEI__: 'true' },
    plugins: [viteSingleFile()],
    build: { outDir: 'dist-single', assetsInlineLimit: 100_000_000, cssCodeSplit: false },
  }),
);
