import type { NovaProposta, Pedido, PedidoId, ProblemDetails, Proposta } from './contract'

/** O front sempre chama /api; o proxy do Vite (ou o mock) remove o prefixo. */
const API_BASE = '/api'

export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetails | null

  constructor(status: number, problem: ProblemDetails | null) {
    super(problem?.title ?? `Erro ${status} ao chamar a API`)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers },
  })
  if (!response.ok) {
    let problem: ProblemDetails | null = null
    try {
      problem = (await response.json()) as ProblemDetails
    } catch {
      /* corpo vazio ou não JSON */
    }
    throw new ApiError(response.status, problem)
  }
  return (await response.json()) as T
}

const id = (pedidoId: PedidoId) => encodeURIComponent(pedidoId)

export const api = {
  listarPedidos: () => request<Pedido[]>('/pedidos'),
  obterPedido: (pedidoId: PedidoId) => request<Pedido>(`/pedidos/${id(pedidoId)}`),
  listarPropostas: (pedidoId: PedidoId) => request<Proposta[]>(`/pedidos/${id(pedidoId)}/propostas`),
  enviarProposta: (pedidoId: PedidoId, proposta: NovaProposta) =>
    request<Proposta>(`/pedidos/${id(pedidoId)}/propostas`, { method: 'POST', body: JSON.stringify(proposta) }),
}
