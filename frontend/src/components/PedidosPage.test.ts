import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import PedidosPage from './PedidosPage.vue'
import { api, ApiError } from '@/api/client'
import type { Pedido, ResumoPropostas } from '@/api/contract'

vi.mock('@/api/client', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/api/client')>()
  return { ...original, api: { ...original.api, listarPedidos: vi.fn() } }
})

const semPropostas: ResumoPropostas = { total: 0, menorValor: null, profissionais: [], novas: 0, recebidasHoje: 0 }

function criarPedido(id: string, titulo: string, propostas: Partial<ResumoPropostas> = {}, urgente = false): Pedido {
  return {
    id,
    titulo,
    descricao: 'Descrição do pedido.',
    categoria: 'Pintura',
    cidade: 'São Paulo, SP',
    bairro: 'Vila Mariana',
    prazoDesejado: 'Nesta semana',
    material: 'Tinta por conta da cliente',
    cliente: 'Ana Ribeiro',
    criadoEm: '2026-01-12T14:30:00Z',
    urgente,
    propostas: { ...semPropostas, ...propostas },
  }
}

const pintura = criarPedido('1', 'Pintura de sala', { total: 3, menorValor: 1850, profissionais: ['Eduardo Lima', 'Fernanda Alves', 'Gustavo Rocha'] })
const chuveiro = criarPedido('2', 'Troca de chuveiro', { total: 1, menorValor: 220, profissionais: ['Helena Prado'], novas: 1, recebidasHoje: 1 })
const armario = criarPedido('3', 'Montagem de armário')
const pia = criarPedido('4', 'Vazamento na pia', { total: 5, menorValor: 150, profissionais: ['Igor Santos', 'Juliana Costa', 'Kleber Dias'], recebidasHoje: 2 }, true)
const todos = [pintura, chuveiro, armario, pia]

async function montar() {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { render: () => null } }] })
  const wrapper = mount(PedidosPage, { global: { plugins: [PrimeVue, router] } })
  await flushPromises()
  return wrapper
}

const cards = (wrapper: VueWrapper) => wrapper.findAll('ul[aria-label="Pedidos"] > li')
const titulos = (wrapper: VueWrapper) => cards(wrapper).map((c) => c.get('h2').text())

async function filtrar(wrapper: VueWrapper, rotulo: string) {
  const opcao = wrapper.get('[aria-label="Filtrar pedidos"]').findAll('button').find((b) => b.text().startsWith(rotulo))
  await opcao!.trigger('click')
}

describe('PedidosPage', () => {
  beforeEach(() => {
    vi.mocked(api.listarPedidos).mockReset()
    localStorage.clear()
  })

  it('mostra o título do cliente e um card por pedido com link para o detalhe', async () => {
    vi.mocked(api.listarPedidos).mockResolvedValue([pintura])
    const wrapper = await montar()

    expect(wrapper.get('h1').text()).toBe('Meus pedidos')
    expect(cards(wrapper)).toHaveLength(1)
    expect(cards(wrapper)[0]!.text()).toContain('Pintura de sala')
    expect(cards(wrapper)[0]!.get('h2 a').attributes('href')).toBe('/pedidos/1')
  })

  it('resume propostas no card: total, menor valor e status', async () => {
    vi.mocked(api.listarPedidos).mockResolvedValue(todos)
    const wrapper = await montar()
    const [cardPintura, cardChuveiro, cardArmario, cardPia] = cards(wrapper)
    const texto = (c: typeof cardPintura) => c!.text().replace(/\u00a0/g, ' ')

    expect(texto(cardPintura)).toContain('3 propostas')
    expect(texto(cardPintura)).toContain('a partir de R$ 1.850')
    expect(texto(cardChuveiro)).toContain('1 proposta')
    expect(texto(cardChuveiro)).toContain('Nova proposta')
    expect(texto(cardArmario)).toContain('Nenhuma proposta ainda')
    expect(texto(cardArmario)).toContain('Editar pedido')
    expect(texto(cardPia)).toContain('Urgente')
    expect(texto(cardPia)).toContain('+2')
  })

  it('mostra os indicadores de resumo derivados da lista', async () => {
    vi.mocked(api.listarPedidos).mockResolvedValue(todos)
    const wrapper = await montar()
    const resumo = wrapper.get('[aria-label="Resumo"]').text()

    expect(resumo).toContain('Pedidos ativos4')
    expect(resumo).toContain('1 urgente')
    expect(resumo).toContain('Propostas recebidas9')
    expect(resumo).toContain('+3 hoje')
    expect(resumo).toContain('Aguardando sua resposta3')
  })

  it('filtra a lista por "Com propostas" e "Aguardando", com as contagens no seletor', async () => {
    vi.mocked(api.listarPedidos).mockResolvedValue(todos)
    const wrapper = await montar()

    const rotulos = wrapper.get('[aria-label="Filtrar pedidos"]').findAll('button').map((b) => b.text())
    expect(rotulos).toEqual(['Todos (4)', 'Com propostas (3)', 'Aguardando (1)'])

    await filtrar(wrapper, 'Com propostas')
    expect(titulos(wrapper)).toEqual(['Pintura de sala', 'Troca de chuveiro', 'Vazamento na pia'])

    await filtrar(wrapper, 'Aguardando')
    expect(titulos(wrapper)).toEqual(['Montagem de armário'])

    await filtrar(wrapper, 'Todos')
    expect(cards(wrapper)).toHaveLength(4)
  })

  it('avisa quando o filtro não tem pedidos', async () => {
    vi.mocked(api.listarPedidos).mockResolvedValue([pintura])
    const wrapper = await montar()

    await filtrar(wrapper, 'Aguardando')
    expect(wrapper.text()).toContain('Nenhum pedido neste filtro.')
    expect(cards(wrapper)).toHaveLength(0)
  })

  it('troca título e subtítulo no perfil profissional', async () => {
    vi.mocked(api.listarPedidos).mockResolvedValue([pintura])
    const wrapper = await montar()

    const profissional = wrapper.get('[aria-label="Perfil"]').findAll('button').find((b) => b.text() === 'Profissional')
    await profissional!.trigger('click')
    expect(wrapper.get('h1').text()).toBe('Pedidos disponíveis')
  })

  it('não mostra contagens nos filtros enquanto carrega nem com erro', async () => {
    vi.mocked(api.listarPedidos).mockReturnValueOnce(new Promise(() => {}))
    const carregando = await montar()
    const rotulos = (w: VueWrapper) => w.get('[aria-label="Filtrar pedidos"]').findAll('button').map((b) => b.text())
    expect(rotulos(carregando)).toEqual(['Todos', 'Com propostas', 'Aguardando'])

    vi.mocked(api.listarPedidos).mockRejectedValueOnce(new ApiError(500, null))
    const comErro = await montar()
    expect(comErro.text()).toContain('Não foi possível carregar os pedidos.')
    expect(rotulos(comErro)).toEqual(['Todos', 'Com propostas', 'Aguardando'])
  })

  it('mostra o estado vazio', async () => {
    vi.mocked(api.listarPedidos).mockResolvedValue([])
    const wrapper = await montar()
    expect(wrapper.text()).toContain('Nenhum pedido publicado ainda.')
  })

  it('mostra erro e tenta de novo', async () => {
    vi.mocked(api.listarPedidos).mockRejectedValueOnce(new ApiError(500, null)).mockResolvedValueOnce([pintura])
    const wrapper = await montar()
    expect(wrapper.text()).toContain('Não foi possível carregar os pedidos.')

    const tentar = wrapper.findAll('button').find((b) => b.text() === 'Tentar de novo')
    await tentar!.trigger('click')
    await flushPromises()
    expect(cards(wrapper)).toHaveLength(1)
  })
})
