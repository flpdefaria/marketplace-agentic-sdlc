/** Dados fictícios da jornada-base. Sem vínculo com pessoas ou empresas reais. */
import type { Pedido, PedidoId, Proposta, ResumoPropostas } from '../src/api/contract'

/** Pedido como o mock guarda: o resumo de propostas é calculado a cada leitura. */
export type PedidoBase = Omit<Pedido, 'propostas'>

// GUIDs v7 fixos, os mesmos do seed do backend (`backend/src/Marketplace.Api/Dados/Seed.cs`).
const PINTURA = '019bb29d-1e40-7000-8000-000000000001'
export const CHUVEIRO = '019bb69e-8240-7000-8000-000000000002'
const GUARDA_ROUPA = '019bbdd3-4be0-7000-8000-000000000003'
const VAZAMENTO = '019bc0ab-2400-7000-8000-000000000004'
const PROPOSTA_NOVA = '019bc0e2-1280-7000-8000-000000000104'

export const PEDIDOS_BASE: readonly PedidoBase[] = [
  {
    id: PINTURA,
    titulo: 'Pintura de apartamento de dois quartos',
    descricao: 'Paredes e teto da sala e dos dois quartos, cerca de 60 m². Tinta por conta da cliente.',
    categoria: 'Pintura',
    cidade: 'São Paulo, SP',
    bairro: 'Vila Mariana',
    prazoDesejado: 'Nesta semana',
    material: 'Tinta por conta da cliente',
    cliente: 'Ana Ribeiro',
    criadoEm: '2026-01-12T14:30:00Z',
    urgente: false,
  },
  {
    id: CHUVEIRO,
    titulo: 'Instalação de chuveiro elétrico',
    descricao: 'Troca do chuveiro antigo por um modelo 220 V já comprado. Precisa conferir a fiação.',
    categoria: 'Elétrica',
    cidade: 'Campinas, SP',
    bairro: 'Cambuí',
    prazoDesejado: 'O quanto antes',
    material: 'Chuveiro já comprado pelo cliente',
    cliente: 'Bruno Carvalho',
    criadoEm: '2026-01-13T09:10:00Z',
    urgente: false,
  },
  {
    id: GUARDA_ROUPA,
    titulo: 'Montagem de guarda-roupa de seis portas',
    descricao: 'Móvel novo na caixa, com manual. Apartamento no terceiro andar, com elevador.',
    categoria: 'Montagem de móveis',
    cidade: 'Belo Horizonte, MG',
    bairro: 'Savassi',
    prazoDesejado: 'Nesta semana',
    material: 'Móvel já entregue, na caixa',
    cliente: 'Carla Mendes',
    criadoEm: '2026-01-14T18:45:00Z',
    urgente: false,
  },
  {
    id: VAZAMENTO,
    titulo: 'Conserto de vazamento na pia da cozinha',
    descricao: 'Vazamento no sifão e no registro embaixo da pia. Água pingando há uma semana.',
    categoria: 'Hidráulica',
    cidade: 'Curitiba, PR',
    bairro: 'Batel',
    prazoDesejado: 'O quanto antes',
    material: 'Profissional traz as peças',
    cliente: 'Diego Nunes',
    criadoEm: '2026-01-15T08:00:00Z',
    urgente: true,
  },
]

/**
 * Propostas iniciais: 9 no total (3 + 1 + 0 + 5), 3 delas recebidas "hoje".
 * As de hoje são datadas alguns segundos antes de `agora`, para o indicador "+3 hoje" valer em qualquer dia.
 */
export function criarPropostasIniciais(agora: Date): Proposta[] {
  const hoje = (segundos: number) => new Date(agora.getTime() - segundos * 1000).toISOString()
  const p = (id: string, pedidoId: PedidoId, valor: number, profissional: string, criadaEm: string, mensagem: string): Proposta => ({
    id,
    pedidoId,
    valor,
    mensagem,
    profissional,
    criadaEm,
  })
  return [
    p('019bb2ef-8400-7000-8000-000000000101', PINTURA, 1850, 'Eduardo Lima', '2026-01-12T16:00:00Z', 'Faço em três dias, com proteção dos móveis e limpeza no fim.'),
    p('019bb715-8700-7000-8000-000000000102', PINTURA, 2100, 'Fernanda Alves', '2026-01-13T11:20:00Z', 'Incluo massa corrida nas paredes com fissuras.'),
    p('019bbbe4-e960-7000-8000-000000000103', PINTURA, 2400, 'Gustavo Rocha', '2026-01-14T09:45:00Z', 'Duas demãos em tudo, com garantia de seis meses.'),
    p(PROPOSTA_NOVA, CHUVEIRO, 220, 'Helena Prado', hoje(3), 'Confiro a fiação e o disjuntor antes de instalar.'),
    p('019bc119-0100-7000-8000-000000000105', VAZAMENTO, 150, 'Igor Santos', '2026-01-15T10:00:00Z', 'Troco o sifão e reviso o registro no mesmo dia.'),
    p('019bc1a2-5540-7000-8000-000000000106', VAZAMENTO, 180, 'Juliana Costa', '2026-01-15T12:30:00Z', 'Atendo amanhã cedo, peças inclusas.'),
    p('019bc234-d140-7000-8000-000000000107', VAZAMENTO, 200, 'Kleber Dias', '2026-01-15T15:10:00Z', 'Faço o conserto e testo a vedação.'),
    p('019bc262-9800-7000-8000-000000000108', VAZAMENTO, 230, 'Larissa Moura', hoje(2), 'Posso ir hoje à tarde.'),
    p('019bc299-8680-7000-8000-000000000109', VAZAMENTO, 260, 'Marcos Teixeira', hoje(1), 'Serviço com garantia de 90 dias.'),
  ]
}

/** Propostas que o cliente ainda não viu (tag "Nova proposta"). Propostas enviadas pelo app também entram aqui. */
export const NOVAS_INICIAIS: readonly string[] = [PROPOSTA_NOVA]

const diaSaoPaulo = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })

/** Resumo de propostas de um pedido, como o backend devolveria em `Pedido.propostas`. */
export function resumirPropostas(pedidoId: PedidoId, propostas: readonly Proposta[], novas: ReadonlySet<string>, agora: Date): ResumoPropostas {
  const doPedido = propostas.filter((p) => p.pedidoId === pedidoId)
  const hoje = diaSaoPaulo.format(agora)
  const recentes = [...doPedido].sort((a, b) => b.criadaEm.localeCompare(a.criadaEm))
  return {
    total: doPedido.length,
    menorValor: doPedido.length ? Math.min(...doPedido.map((p) => p.valor)) : null,
    profissionais: recentes.slice(0, 3).map((p) => p.profissional),
    novas: doPedido.filter((p) => novas.has(p.id)).length,
    recebidasHoje: doPedido.filter((p) => diaSaoPaulo.format(new Date(p.criadaEm)) === hoje).length,
  }
}

/** Pedidos com o resumo calculado sobre as propostas iniciais (usado também pelos cenários visuais). */
export const PEDIDOS_INICIAIS: readonly Pedido[] = (() => {
  const agora = new Date()
  const propostas = criarPropostasIniciais(agora)
  const novas = new Set(NOVAS_INICIAIS)
  return PEDIDOS_BASE.map((p) => ({ ...p, propostas: resumirPropostas(p.id, propostas, novas, agora) }))
})()
