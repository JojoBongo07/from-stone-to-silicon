import { defineConfig, devices } from '@playwright/test';

const adresse = 'http://127.0.0.1:4173/';

/**
 * Ende-zu-Ende-Tests gegen den fertigen Bau. 3D läuft ohne Grafikkarte über SwiftShader.
 *
 *   npm run e2e                          alles
 *   npm run e2e -- --project rechner     nur großer Bildschirm
 */
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  timeout: 60_000,
  expect: { timeout: 20_000 },
  fullyParallel: true,
  workers: 3,
  reporter: [['list']],
  use: {
    baseURL: adresse,
    locale: 'de-DE',
    trace: 'off',
    launchOptions: {
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  projects: [
    { name: 'rechner', testIgnore: /telefon/, use: { viewport: { width: 1280, height: 800 } } },
    {
      name: 'telefon',
      testMatch: /(telefon|ansichten|barrierefrei|karte|tal|werkstatt-hand|werkstatt-strom)\.spec/,
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort --host 127.0.0.1',
    url: adresse,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
