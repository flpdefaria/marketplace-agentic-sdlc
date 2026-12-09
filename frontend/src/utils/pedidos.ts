/** Regras de exibição da lista "Meus pedidos": filtros e indicadores derivados da lista da API. */
import type { Pedido } from '@/api/contract'

export type FiltroPedidos = 'todos' | 'com-propostas' | 'aguardando'

const FILTROS: { value: FiltroPedidos; rotulo: string }[] = [
  { value: 'todos', rotulo: 'Todos' },
  { value: 'com-propostas', rotulo: 'Com propostas' },
  { value: 'aguardando', rotulo: 'Aguardando' },
]

const temPropostas = (pedido: Pedido) => pedido.propostas.total > 0

/** "Com propostas": ao menos uma proposta recebida. "Aguardando": ainda sem proposta. */
export function filtrarPedidos(pedidos: readonly Pedido[], filtro: FiltroPedidos): Pedido[] {
  if (filtro === 'com-propostas') return pedidos.filter(temPropostas)
  if (filtro === 'aguardando') return pedidos.filter((p) => !temPropostas(p))
  return [...pedidos]
}

/**
 * Opções do seletor de filtro com a contagem de cada uma: `Todos (4)`, `Com propostas (3)`, `Aguardando (1)`.
 * Com `null` (lista ainda carregando ou com erro) as contagens são desconhecidas: só os rótulos.
 */
export function opcoesDeFiltro(pedidos: readonly Pedido[] | null): { value: FiltroPedidos; label: string }[] {
  return FILTROS.map(({ value, rotulo }) => ({
    value,
    label: pedidos ? `${rotulo} (${filtrarPedidos(pedidos, value).length})` : rotulo,
  }))
}

export interface ResumoPedidos {
  /** Pedidos publicados (o contrato ainda não tem status: todos contam como ativos). */
  ativos: number
  urgentes: number
  propostasRecebidas: number
  propostasHoje: number
  /** Pedidos com propostas esperando a decisão do cliente (ainda não há aceite/recusa). */
  aguardandoResposta: number
}

export function resumirPedidos(pedidos: readonly Pedido[]): ResumoPedidos {
  return {
    ativos: pedidos.length,
    urgentes: pedidos.filter((p) => p.urgente).length,
    propostasRecebidas: pedidos.reduce((soma, p) => soma + p.propostas.total, 0),
    propostasHoje: pedidos.reduce((soma, p) => soma + p.propostas.recebidasHoje, 0),
    aguardandoResposta: pedidos.filter(temPropostas).length,
  }
}

/** Iniciais para avatar: `Eduardo Lima` → `EL`, `Ana` → `A`. */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  const letras = partes.length > 1 ? [partes[0]!, partes[partes.length - 1]!] : partes
  return letras.map((p) => p[0]!.toLocaleUpperCase('pt-BR')).join('')
}
