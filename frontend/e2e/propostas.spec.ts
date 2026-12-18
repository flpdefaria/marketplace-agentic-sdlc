import { expect, test } from './fixtures'

/*
 * Jornada de propostas: o profissional envia um valor e a cliente vê
 * o mesmo valor na lista de propostas recebidas do pedido.
 *
 * O valor é digitado no formato brasileiro, com ponto de milhar.
 * O teste confere o que a cliente lê na tela, não o que o front enviou.
 *
 * Pedido usado: montagem de guarda-roupa (seed fixo do mock e do backend).
 * Perfis: Eduardo Lima (profissional) e Ana Ribeiro (cliente), fictícios.
 *
 * O reset dos dados roda antes do teste (ver fixtures.ts), então a
 * proposta enviada aqui é sempre a mais recente da lista.
 *
 * Contra o backend real:
 *   E2E_BASE_URL=http://localhost:5173 npm run e2e
 *
 * O perfil é trocado direto no localStorage, como o seletor do cabeçalho faz,
 * para a mesma aba simular as duas pessoas.
 * O viewport é o padrão do projeto (Desktop Chrome).
 *
 * Diagnóstico: .github/skills/e2e-playwright (falhas.sh e requisicoes.sh).
 */

const GUARDA_ROUPA = '019bbdd3-4be0-7000-8000-000000000003'
const MENSAGEM = 'Guarda-roupa completo, com as portas de correr.'

test.describe('Jornada: propostas', () => {
  async function enviar(page: import('@playwright/test').Page, valor: string) {
    await page.getByLabel('Valor (R$)').fill(valor)
    await page.getByLabel('Mensagem').fill(MENSAGEM)
    await page.getByRole('button', { name: 'Enviar proposta' }).click()
    await expect(page.getByLabel('Valor (R$)')).toHaveValue('')
  }

  test('o profissional envia 1.500 e a cliente recebe R$ 1.500,00', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.setItem('app-perfil', 'profissional'))
    await page.goto(`/pedidos/${GUARDA_ROUPA}`)
    await enviar(page, '1.500')

    await page.evaluate(() => localStorage.setItem('app-perfil', 'cliente'))
    await page.goto(`/pedidos/${GUARDA_ROUPA}`)
    await expect(page.getByRole('list', { name: 'Propostas recebidas' }).getByRole('listitem').first()).toContainText('R$ 1.500,00')
  })
})
