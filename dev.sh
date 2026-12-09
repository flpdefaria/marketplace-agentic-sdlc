#!/usr/bin/env bash
# Sobe o projeto inteiro: Postgres + API no Docker e front no Vite.
#
#   ./dev.sh           sobe tudo; Ctrl+C derruba tudo
#   ./dev.sh --reset   volta os dados da API em execução ao estado inicial
#   ./dev.sh --check   roda gates, testes do backend e E2E contra a API real, em ambiente isolado
set -euo pipefail

# shellcheck source=scripts/lib.sh
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/scripts/lib.sh"

FRONT="$RAIZ/frontend"

subir() {
  PROJETO_COMPOSE=marketplace
  API_PORT="${API_PORT:-5080}"
  exigir_docker
  usar_node
  FRONT_PORT="${FRONT_PORT:-5173}"
  VITE_PID=""
  exigir_porta_livre "$API_PORT" "API; para usar outra: API_PORT=5083 ./dev.sh"
  exigir_porta_livre "$FRONT_PORT" "front; para usar outra: FRONT_PORT=5174 ./dev.sh"
  instalar_front "$FRONT"

  trap 'trap - EXIT INT TERM; echo; info "Encerrando"; if [ -n "$VITE_PID" ]; then kill "$VITE_PID" 2>/dev/null || true; wait "$VITE_PID" 2>/dev/null || true; fi; derrubar_api' EXIT INT TERM
  subir_api

  info "API:   http://localhost:$API_PORT (OpenAPI em /openapi/v1.json)"
  info "Front: http://localhost:$FRONT_PORT"
  info "Ctrl+C encerra tudo. Para restaurar os dados: ./dev.sh --reset"
  (cd "$FRONT" && VITE_API_TARGET="http://localhost:$API_PORT" exec ./node_modules/.bin/vite --port "$FRONT_PORT" --strictPort) &
  VITE_PID=$!
  wait "$VITE_PID" || true
}

resetar() {
  local porta="${API_PORT:-5080}"
  curl -fsS -X POST "http://localhost:$porta/reset" >/dev/null \
    || erro "Não consegui resetar. A API está rodando na porta $porta? Suba com ./dev.sh"
  info "Dados restaurados."
}

checar() {
  PROJETO_COMPOSE=marketplace-check
  API_PORT="${CHECK_API_PORT:-5081}"
  local porta_front="${CHECK_FRONT_PORT:-5192}" tipos
  VITE_PID="" # global: o trap de EXIT roda depois que a função terminou
  exigir_docker
  usar_node
  exigir_porta_livre "$API_PORT" "API do check"
  exigir_porta_livre "$porta_front" "front do check"
  instalar_front "$FRONT"
  instalar_chromium "$FRONT"
  tipos="$(mktemp -d "${TMPDIR:-/tmp}/marketplace-check.XXXXXX")/schema.d.ts"

  trap 'trap - EXIT INT TERM; if [ -n "${VITE_PID:-}" ]; then pkill -P "$VITE_PID" 2>/dev/null || true; kill "$VITE_PID" 2>/dev/null || true; fi; derrubar_api' EXIT INT TERM

  info "Gates do front (ESLint, vue-tsc, Vitest)"
  (cd "$FRONT" && npm run gates)

  info "Build do front"
  (cd "$FRONT" && npm run verify)

  info "Tipos gerados iguais ao OpenAPI versionado"
  (cd "$FRONT" && API_TYPES_OUT="$tipos" npm run --silent api:types >/dev/null)
  diff -q "$tipos" "$FRONT/src/api/schema.d.ts" >/dev/null \
    || erro "frontend/src/api/schema.d.ts está desatualizado. Rode: cd frontend && npm run api:types"

  if usar_dotnet; then
    info "Testes do backend"
    (cd "$RAIZ/backend" && dotnet test --solution Marketplace.slnx)
  elif [ -n "${CI:-}" ]; then
    erro "SDK .NET 11 ausente no CI."
  else
    info "AVISO: testes do backend NÃO rodaram (SDK .NET 11 ausente). Rode ./scripts/setup-mac.sh"
  fi

  subir_api
  info "E2E contra a API real"
  (cd "$FRONT" && VITE_API_TARGET="http://localhost:$API_PORT" exec ./node_modules/.bin/vite --port "$porta_front" --strictPort >/dev/null 2>&1) &
  VITE_PID=$!
  esperar_url "http://localhost:$porta_front" || erro "O front não subiu na porta $porta_front."
  (cd "$FRONT" && E2E_BASE_URL="http://localhost:$porta_front" npm run e2e)

  info "Check concluído: tudo verde."
}

case "${1:-}" in
  "") subir ;;
  --reset) resetar ;;
  --check) checar ;;
  -h|--help) sed -n '2,6p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//' ;;
  *) erro "Opção desconhecida: $1 (use --reset, --check ou --help)" ;;
esac
