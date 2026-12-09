import { defineConfig, devices } from '@playwright/test'

/**
 * E2E (Playwright Test). Separado de playwright.config.ts, que é do harness de QA visual.
 *
 * Por padrão sobe o app com a API simulada (`dev:mock`) numa porta própria.
 * Contra o backend real: E2E_BASE_URL=http://localhost:5173 npm run e2e (com o app e a API já rodando).
 * O reset dos dados roda antes de cada teste (ver e2e/fixtures.ts).
 */
const PORT = 5190
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e-results/artifacts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'e2e-results/html', open: 'never' }],
    ['json', { outputFile: 'e2e-results/results.json' }],
  ],
  use: {
    baseURL,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'on',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run dev:mock -- --port ${PORT} --strictPort`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
})
