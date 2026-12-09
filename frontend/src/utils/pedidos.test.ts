import { describe, expect, it } from 'vitest'
import type { Pedido, ResumoPropostas } from '@/api/contract'
import { filtrarPedidos, iniciais, opcoesDeFiltro, resumirPedidos } from './pedidos'

const semPropostas: ResumoPropostas = { total: 0, menorValor: null, profissionais: [], novas: 0, recebidasHoje: 0 }

function pedido(id: string, propostas: Partial<ResumoPropostas> = {}, urgente = false): Pedido {
  return {
    id,
    titulo: `Pedido ${id}`,
    descricao: '',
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

// Mesmo desenho do Figma: 4 pedidos, 3 com propostas (3 + 1 + 5 = 9), 1 aguardando, 1 urgente, 3 recebidas hoje.
const pedidos = [
  pedido('1', { total: 3, menorValor: 1850 }),
  pedido('2', { total: 1, menorValor: 220, novas: 1, recebidasHoje: 1 }),
  pedido('3'),
  pedido('4', { total: 5, menorValor: 150, recebidasHoje: 2 }, true),
]

const ids = (lista: Pedido[]) => lista.map((p) => p.id)

describe('filtrarPedidos', () => {
  it('"todos" devolve todos, na ordem da API', () => {
    expect(ids(filtrarPedidos(pedidos, 'todos'))).toEqual(['1', '2', '3', '4'])
  })

  it('"com-propostas" devolve só os pedidos com ao menos uma proposta', () => {
    expect(ids(filtrarPedidos(pedidos, 'com-propostas'))).toEqual(['1', '2', '4'])
  })

  it('"aguardando" devolve só os pedidos sem proposta', () => {
    expect(ids(filtrarPedidos(pedidos, 'aguardando'))).toEqual(['3'])
  })

  it('não altera a lista original', () => {
    const lista = [...pedidos]
    filtrarPedidos(lista, 'todos').pop()
    expect(lista).toHaveLength(4)
  })
})

describe('opcoesDeFiltro', () => {
  it('mostra a contagem de cada filtro', () => {
    expect(opcoesDeFiltro(pedidos).map((o) => o.label)).toEqual(['Todos (4)', 'Com propostas (3)', 'Aguardando (1)'])
  })

  it('omite as contagens enquanto a lista é desconhecida (carregando ou erro)', () => {
    expect(opcoesDeFiltro(null).map((o) => o.label)).toEqual(['Todos', 'Com propostas', 'Aguardando'])
  })

  it('zera as contagens sem pedidos', () => {
    expect(opcoesDeFiltro([]).map((o) => o.label)).toEqual(['Todos (0)', 'Com propostas (0)', 'Aguardando (0)'])
  })
})

describe('resumirPedidos', () => {
  it('calcula os indicadores a partir da lista', () => {
    expect(resumirPedidos(pedidos)).toEqual({
      ativos: 4,
      urgentes: 1,
      propostasRecebidas: 9,
      propostasHoje: 3,
      aguardandoResposta: 3,
    })
  })
})

describe('iniciais', () => {
  it.each([
    ['Eduardo Lima', 'EL'],
    ['Maria da Silva Costa', 'MC'],
    ['ana', 'A'],
  ])('%s → %s', (nome, esperado) => {
    expect(iniciais(nome)).toBe(esperado)
  })
})
