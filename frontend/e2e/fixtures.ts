import { test as base, expect } from '@playwright/test'

/** Endpoint de reset: o mock expõe POST /api/reset. Para o backend real, ajuste E2E_RESET_PATH. */
const RESET_PATH = process.env.E2E_RESET_PATH ?? '/api/reset'

export const test = base.extend<{ resetData: void }>({
  resetData: [
    async ({ request }, use) => {
      const response = await request.post(RESET_PATH)
      expect(response.ok(), `reset dos dados falhou (${response.status()})`).toBe(true)
      await use()
    },
    { auto: true },
  ],
})

export { expect }

/** Escolhe o perfil de demo antes de abrir o app. */
export async function usarPerfil(page: import('@playwright/test').Page, perfil: 'cliente' | 'profissional') {
  await page.addInitScript((value) => localStorage.setItem('app-perfil', value), perfil)
}
