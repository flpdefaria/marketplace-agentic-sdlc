/** Formatadores de exibição (pt-BR). Componentes nunca chamam `Intl` direto. */

const FUSO = 'America/Sao_Paulo'

const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeZone: FUSO })
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const moedaInteira = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

/** `2026-01-12T14:30:00Z` → `12 de jan. de 2026`. */
export function formatarData(iso: string): string {
  return data.format(new Date(iso))
}

/** `1800` → `R$ 1.800,00`. */
export function formatarMoeda(valor: number): string {
  return moeda.format(valor)
}

/** Resumo de valor sem centavos quando o valor é inteiro: `1850` → `R$ 1.850`; `1850.5` → `R$ 1.850,50`. */
export function formatarMoedaCompacta(valor: number): string {
  return Number.isInteger(valor) ? moedaInteira.format(valor) : moeda.format(valor)
}
