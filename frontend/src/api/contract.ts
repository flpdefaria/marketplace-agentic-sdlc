/**
 * Contrato da API de pedidos e propostas.
 *
 * Os tipos vêm de `schema.d.ts`, gerado do OpenAPI do backend (`backend/openapi.json`) por
 * `npm run api:types`. Não edite `schema.d.ts` à mão. O mock em `mock-api/` implementa este contrato.
 */
import type { components } from './schema'

type Schemas = components['schemas']

export type Pedido = Schemas['Pedido']
export type PedidoId = Pedido['id']
export type ResumoPropostas = Schemas['ResumoPropostas']
export type Proposta = Schemas['Proposta']
export type NovaProposta = Schemas['NovaProposta']

/**
 * Corpo de erro no formato ProblemDetails (`400` com `errors` por campo, `404` só com `title`).
 * Mantido à mão porque o front só lê estes campos, e o tipo gerado os deixa todos opcionais.
 */
export interface ProblemDetails {
  title: string
  status: number
  errors?: Record<string, string[]>
}
