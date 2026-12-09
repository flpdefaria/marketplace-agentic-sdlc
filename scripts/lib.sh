# shellcheck shell=bash
# Funções compartilhadas pelos scripts da raiz. Compatível com o bash 3.2 do macOS.

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

info() { printf '▸ %s\n' "$*"; }
erro() { printf '✖ %s\n' "$*" >&2; exit 1; }

node_major() { node -p 'process.versions.node.split(".")[0]' 2>/dev/null || true; }

# O front exige Node 24. Com nvm, troca só neste processo.
usar_node() {
  if [ "$(node_major)" = "24" ]; then return 0; fi
  local nvm_sh="${NVM_DIR:-$HOME/.nvm}/nvm.sh"
  if [ -s "$nvm_sh" ]; then
    set +eu
    # shellcheck disable=SC1090
    . "$nvm_sh" --no-use
    nvm use 24 >/dev/null 2>&1
    set -eu
  fi
  [ "$(node_major)" = "24" ] || erro "Node 24 não encontrado. Rode ./scripts/setup-mac.sh"
}

# O SDK só é necessário para os testes do backend; a API roda no Docker.
usar_dotnet() {
  if command -v dotnet >/dev/null 2>&1 && dotnet --list-sdks 2>/dev/null | grep -q '^11\.'; then return 0; fi
  if [ -x "$HOME/.dotnet-sdk-11/dotnet" ]; then
    export DOTNET_ROOT="$HOME/.dotnet-sdk-11"
    export PATH="$DOTNET_ROOT:$PATH"
    return 0
  fi
  return 1
}

exigir_docker() {
  command -v docker >/dev/null 2>&1 || erro "Docker não encontrado. Rode ./scripts/setup-mac.sh"
  docker info >/dev/null 2>&1 || erro "O Docker não está rodando. Abra o Docker Desktop e tente de novo."
}

exigir_porta_livre() {
  local pid
  pid="$(lsof -t -nP -iTCP:"$1" -sTCP:LISTEN 2>/dev/null | head -1 || true)"
  if [ -n "$pid" ]; then
    erro "A porta $1 já está em uso ($2). Processo $pid: $(ps -o command= -p "$pid" 2>/dev/null | cut -c1-120). Libere a porta e tente de novo."
  fi
}

esperar_url() {
  local url="$1" tentativas="${2:-120}"
  for _ in $(seq 1 "$tentativas"); do
    if curl -fsS -o /dev/null "$url" 2>/dev/null; then return 0; fi
    sleep 0.5
  done
  return 1
}

# Instala as dependências só quando o lockfile mudou.
instalar_front() {
  local front="$1"
  if [ ! -f "$front/node_modules/.package-lock.json" ] || [ "$front/package-lock.json" -nt "$front/node_modules/.package-lock.json" ]; then
    info "Instalando dependências do front"
    (cd "$front" && npm ci --no-audit --no-fund >/dev/null 2>&1) || erro "npm ci falhou em $front"
  fi
}

instalar_chromium() {
  local front="$1"
  if [ -n "${CI:-}" ]; then
    (cd "$front" && npx playwright install --with-deps chromium >/dev/null)
  else
    (cd "$front" && npx playwright install chromium >/dev/null)
  fi
}

compose() {
  docker compose -p "$PROJETO_COMPOSE" -f "$RAIZ/compose.yaml" "$@"
}

subir_api() {
  info "Subindo Postgres e API no Docker (porta $API_PORT)"
  API_PORT="$API_PORT" compose up -d --build --quiet-pull >/dev/null 2>&1 || {
    API_PORT="$API_PORT" compose logs --tail 30 >&2 || true
    erro "Falha ao subir o Docker Compose."
  }
  esperar_url "http://localhost:$API_PORT/health" || {
    API_PORT="$API_PORT" compose logs --tail 30 api >&2 || true
    erro "A API não ficou saudável na porta $API_PORT."
  }
}

derrubar_api() {
  API_PORT="$API_PORT" compose down --remove-orphans --volumes >/dev/null 2>&1 || true
}
