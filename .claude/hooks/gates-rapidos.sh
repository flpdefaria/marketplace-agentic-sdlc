#!/usr/bin/env bash
# Stop: antes de o agente encerrar, roda vue-tsc e os testes de componente (Vitest) do frontend.
# Saída 2 impede o encerramento e devolve o erro ao agente. O E2E fica fora (lento demais).
set -uo pipefail

input="$(cat)"
# Já estamos num ciclo provocado por este hook: não bloquear de novo, para não prender o agente.
[ "$(jq -r '.stop_hook_active // false' <<<"$input")" = "true" ] && exit 0

root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}"
cd "$root/frontend" || exit 0
[ -d node_modules ] || exit 0

if out="$( { NO_COLOR=1 ./node_modules/.bin/vue-tsc --noEmit --pretty false && NO_COLOR=1 ./node_modules/.bin/vitest run --reporter=dot; } 2>&1 )"; then
  exit 0
fi
{
  echo "Ainda não está pronto: tipos (vue-tsc) ou testes de componente (Vitest) falharam em frontend/."
  echo "Corrija e rode 'npm run gates' antes de encerrar."
  echo "$out" | tail -60
} >&2
exit 2
