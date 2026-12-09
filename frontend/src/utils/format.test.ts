import { describe, expect, it } from 'vitest'
import { formatarData, formatarMoeda, formatarMoedaCompacta } from './format'

// Intl usa espaço não separável entre "R$" e o número.
const nbsp = (texto: string) => texto.replace(/\u00a0/g, ' ')

describe('formatarMoeda', () => {
  it.each([
    [1800, 'R$ 1.800,00'],
    [0.99, 'R$ 0,99'],
    [1500.5, 'R$ 1.500,50'],
  ])('%s → %s', (valor, esperado) => {
    expect(nbsp(formatarMoeda(valor))).toBe(esperado)
  })
})

describe('formatarMoedaCompacta', () => {
  it.each([
    [1850, 'R$ 1.850'],
    [220, 'R$ 220'],
    [1850.5, 'R$ 1.850,50'],
  ])('%s → %s', (valor, esperado) => {
    expect(nbsp(formatarMoedaCompacta(valor))).toBe(esperado)
  })
})

describe('formatarData', () => {
  it('usa o fuso de São Paulo', () => {
    // 02:00 UTC ainda é o dia anterior em São Paulo.
    expect(formatarData('2026-01-13T02:00:00Z')).toBe('12 de jan. de 2026')
  })
})
