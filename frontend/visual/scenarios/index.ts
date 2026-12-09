import type { VisualScenario } from '../types'
// Um arquivo de cenários por tela ou fluxo.
import pedidos from './pedidos'

/**
 * Scenario registry. Every id must be unique and filename-safe; a light
 * scenario needs its dark sibling (`visual:verdict` blocks PASS otherwise).
 * The registry may be empty (`[]`) while the project has no scenario yet.
 */
export const scenarios: VisualScenario[] = [...pedidos]

export function getScenario(id: string): VisualScenario | undefined {
  return scenarios.find((s) => s.id === id)
}

export function scenarioIds(): string[] {
  return scenarios.map((s) => s.id)
}
