/**
 * API simulada para desenvolvimento sem o backend .NET (`npm run dev:mock`).
 * Implementa o contrato de `src/api/contract.ts`, inclusive as regras de validação da API real:
 * 400 para `valor <= 0`, mais de 2 casas decimais, `mensagem` vazia ou proposta idêntica em até 10 segundos;
 * 404 para pedido inexistente. `1.5` é aceito, como na API real.
 * `Pedido.propostas` é recalculado a cada leitura a partir das propostas guardadas.
 * `POST /api/reset` volta ao estado inicial (usado por testes E2E).
 */
import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import type { NovaProposta, Pedido, ProblemDetails, Proposta } from '../src/api/contract'
import { criarPropostasIniciais, NOVAS_INICIAIS, PEDIDOS_BASE, resumirPropostas, type PedidoBase } from './data'

let pedidos: PedidoBase[] = []
let propostas: Proposta[] = []
let novas = new Set<string>()

const VALOR_MAXIMO = 9_999_999_999.99
const JANELA_DUPLICADA_MS = 10_000

function reset() {
  pedidos = PEDIDOS_BASE.map((p) => ({ ...p }))
  propostas = criarPropostasIniciais(new Date())
  novas = new Set(NOVAS_INICIAIS)
}
reset()

function valorValido(valor: number) {
  return Number.isFinite(valor) && valor > 0 && valor <= VALOR_MAXIMO && Math.round(valor * 100) / 100 === valor
}

function duplicada(pedidoId: string, nova: Pick<Proposta, 'valor' | 'mensagem' | 'profissional'>) {
  const agora = Date.now()
  return propostas.some(
    (p) =>
      p.pedidoId === pedidoId &&
      p.valor === nova.valor &&
      p.mensagem === nova.mensagem &&
      p.profissional === nova.profissional &&
      agora - Date.parse(p.criadaEm) <= JANELA_DUPLICADA_MS,
  )
}

function comResumo(pedido: PedidoBase): Pedido {
  return { ...pedido, propostas: resumirPropostas(pedido.id, propostas, novas, new Date()) }
}

function send(res: ServerResponse, status: number, body?: unknown) {
  res.statusCode = status
  if (body === undefined) return res.end()
  res.setHeader('Content-Type', status >= 400 ? 'application/problem+json' : 'application/json')
  res.end(JSON.stringify(body))
}

function problem(status: number, title: string, errors?: Record<string, string[]>): ProblemDetails {
  return { title, status, ...(errors ? { errors } : {}) }
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null')
  } catch {
    return null
  }
}

function validar(body: unknown): { proposta?: Pick<Proposta, 'valor' | 'mensagem' | 'profissional'>; errors?: Record<string, string[]> } {
  const b = (body ?? {}) as Partial<NovaProposta>
  const errors: Record<string, string[]> = {}
  if (b.valor !== undefined && typeof b.valor !== 'number') errors.valor = ['O valor deve ser um número.']
  else if (b.valor === undefined || !valorValido(b.valor)) errors.valor = ['O valor deve ser maior que zero e ter no máximo 2 casas decimais.']
  if (typeof b.mensagem !== 'string' || b.mensagem.trim() === '') errors.mensagem = ['A mensagem é obrigatória.']
  if (Object.keys(errors).length) return { errors }
  return { proposta: { valor: b.valor!, mensagem: b.mensagem!.trim(), profissional: b.profissional?.trim() || 'Profissional' } }
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://mock')
  const parts = url.pathname.replace(/^\/+|\/+$/g, '').split('/')
  const method = req.method ?? 'GET'

  if (method === 'POST' && url.pathname === '/reset') {
    reset()
    return send(res, 204)
  }
  if (parts[0] !== 'pedidos') return send(res, 404, problem(404, 'Rota não encontrada.'))

  if (parts.length === 1 && method === 'GET') return send(res, 200, pedidos.map(comResumo))

  const pedido = pedidos.find((p) => p.id === decodeURIComponent(parts[1] ?? ''))
  if (!pedido) return send(res, 404, problem(404, 'Pedido não encontrado.'))

  if (parts.length === 2 && method === 'GET') return send(res, 200, comResumo(pedido))

  if (parts.length === 3 && parts[2] === 'propostas') {
    if (method === 'GET') {
      const filtro = url.searchParams.get('profissional')
      const nome = filtro === null ? null : filtro.trim() || 'Profissional'
      return send(res, 200, propostas.filter((p) => p.pedidoId === pedido.id && (nome === null || p.profissional === nome)))
    }
    if (method === 'POST') {
      const { proposta, errors } = validar(await readJson(req))
      if (errors) return send(res, 400, problem(400, 'Um ou mais campos são inválidos.', errors))
      if (duplicada(pedido.id, proposta!)) {
        return send(res, 400, problem(400, 'Um ou mais campos são inválidos.', { proposta: ['Esta proposta acabou de ser enviada.'] }))
      }
      const criada: Proposta = { id: randomUUID(), pedidoId: pedido.id, ...proposta!, criadaEm: new Date().toISOString() }
      propostas.push(criada)
      novas.add(criada.id)
      return send(res, 201, criada)
    }
  }
  return send(res, 405, problem(405, 'Método não permitido.'))
}

export function mockApi(): Plugin {
  return {
    name: 'marketplace-mock-api',
    configureServer(server) {
      // Montado em /api: o connect remove o prefixo de req.url, como o proxy faz com o backend real.
      server.middlewares.use('/api', (req, res) => {
        handle(req, res).catch((error: unknown) => send(res, 500, problem(500, String(error))))
      })
    },
  }
}
