import { CHUVEIRO } from '../mock-api/data'
import { expect, test, usarPerfil } from './fixtures'

test.describe('Jornada-base: pedidos', () => {
  test('cliente vê os pedidos publicados com o resumo de propostas', async ({ page }) => {
    await usarPerfil(page, 'cliente')
    await page.goto('/')

    await expect(page.getByRole('heading', { level: 1, name: 'Meus pedidos' })).toBeVisible()
    await expect(page.getByRole('list', { name: 'Pedidos' }).getByRole('listitem')).toHaveCount(4)

    const resumo = page.getByRole('region', { name: 'Resumo' })
    await expect(resumo.getByText('Pedidos ativos')).toBeVisible()
    await expect(resumo.getByText('1 urgente')).toBeVisible()
    await expect(resumo.getByText('+3 hoje')).toBeVisible()
  })

  test('cliente filtra os pedidos por propostas', async ({ page }) => {
    await usarPerfil(page, 'cliente')
    await page.goto('/pedidos')
    const filtros = page.getByRole('group', { name: 'Filtrar pedidos' })
    const cards = page.getByRole('list', { name: 'Pedidos' }).getByRole('listitem')

    await filtros.getByText('Com propostas (3)').click()
    await expect(cards).toHaveCount(3)

    await filtros.getByText('Aguardando (1)').click()
    await expect(cards).toHaveCount(1)
    await expect(cards.first()).toContainText('Nenhuma proposta ainda')

    await filtros.getByText('Todos (4)').click()
    await expect(cards).toHaveCount(4)
  })

  test('profissional abre o detalhe de um pedido e volta', async ({ page }) => {
    await usarPerfil(page, 'profissional')
    await page.goto('/pedidos')

    await expect(page.getByRole('heading', { level: 1, name: 'Pedidos disponíveis' })).toBeVisible()
    await page.getByRole('link', { name: /Instalação de chuveiro elétrico/ }).click()

    await expect(page).toHaveURL(new RegExp(`/pedidos/${CHUVEIRO}$`))
    await expect(page.getByRole('heading', { level: 1, name: 'Instalação de chuveiro elétrico' })).toBeVisible()
    await expect(page.getByText('Bruno Carvalho')).toBeVisible()

    await page.getByRole('link', { name: 'Voltar para os pedidos' }).click()
    await expect(page).toHaveURL(/\/pedidos$/)
  })

  test('trocar o perfil no cabeçalho da página troca a área', async ({ page }) => {
    await usarPerfil(page, 'cliente')
    await page.goto('/pedidos')
    await expect(page.getByRole('heading', { level: 1, name: 'Meus pedidos' })).toBeVisible()

    await page.getByRole('main').getByRole('group', { name: 'Perfil' }).getByText('Profissional').click()
    await expect(page.getByRole('heading', { level: 1, name: 'Pedidos disponíveis' })).toBeVisible()
  })

  test('navegação principal: Pedidos volta à lista e o tema alterna', async ({ page }) => {
    await page.goto(`/pedidos/${CHUVEIRO}`)
    const nav = page.getByRole('navigation', { name: 'Navegação principal' })

    await nav.getByRole('link', { name: 'Pedidos' }).click()
    await expect(page).toHaveURL(/\/pedidos$/)
    await expect(nav.getByRole('link', { name: 'Pedidos' })).toHaveAttribute('aria-current', 'page')

    await nav.getByRole('button', { name: 'Tema escuro' }).click()
    await expect(page.locator('html')).toHaveClass(/app-dark/)
    await nav.getByRole('button', { name: 'Tema claro' }).click()
    await expect(page.locator('html')).not.toHaveClass(/app-dark/)
  })

  test('pedido inexistente mostra aviso', async ({ page }) => {
    await page.goto('/pedidos/999')
    await expect(page.getByText('Pedido não encontrado.')).toBeVisible()
  })
})
