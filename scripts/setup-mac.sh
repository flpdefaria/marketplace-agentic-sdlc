#!/usr/bin/env bash
# Prepara um Mac para rodar o projeto: Homebrew, Docker Desktop, Node 24, jq e SDK .NET 11.
# Pode rodar quantas vezes quiser: o que já está instalado é mantido.
#
#   ./scripts/setup-mac.sh             instala o que falta
#   ./scripts/setup-mac.sh --verificar só mostra o que falta, sem instalar nada
#
# O SDK .NET 11 vai para ~/.dotnet-sdk-11, sem sudo e sem alterar outras versões do .NET.
set -euo pipefail

DOTNET_VERSAO="11.0.100"
DOTNET_DIR="${DOTNET_SDK_11_DIR:-$HOME/.dotnet-sdk-11}"
VERIFICAR=0
FALTANDO=0

case "${1:-}" in
  "") ;;
  --verificar) VERIFICAR=1 ;;
  -h|--help) sed -n '2,8p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
  *) echo "Opção desconhecida: $1" >&2; exit 2 ;;
esac

ok() { printf '✔ %s\n' "$*"; }
falta() { printf '✖ %s\n' "$*"; FALTANDO=$((FALTANDO + 1)); }
passo() { printf '▸ %s\n' "$*"; }
parar() { printf '✖ %s\n' "$*" >&2; exit 1; }

[ "$(uname -s)" = "Darwin" ] || parar "Este script é só para macOS."

case "$(uname -m)" in
  arm64) DOTNET_RID="osx-arm64" ;;
  x86_64) DOTNET_RID="osx-x64" ;;
  *) parar "Arquitetura não suportada: $(uname -m)" ;;
esac

carregar_brew() {
  if command -v brew >/dev/null 2>&1; then return 0; fi
  local b
  for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do
    if [ -x "$b" ]; then eval "$("$b" shellenv)"; return 0; fi
  done
  return 1
}

garantir_brew() {
  if carregar_brew; then ok "Homebrew"; return; fi
  if [ "$VERIFICAR" -eq 1 ]; then falta "Homebrew"; return; fi
  passo "Instalando Homebrew (vai pedir sua senha)"
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  carregar_brew || parar "Homebrew instalado, mas não encontrado. Abra um terminal novo e rode de novo."
  ok "Homebrew"
}

garantir_jq() {
  if command -v jq >/dev/null 2>&1; then ok "jq"; return; fi
  if [ "$VERIFICAR" -eq 1 ]; then falta "jq (usado pelos hooks)"; return; fi
  passo "Instalando jq"
  brew install jq
  ok "jq"
}

docker_instalado() { command -v docker >/dev/null 2>&1 || [ -d /Applications/Docker.app ]; }

garantir_docker() {
  if ! docker_instalado; then
    if [ "$VERIFICAR" -eq 1 ]; then falta "Docker Desktop"; return; fi
    passo "Instalando Docker Desktop (pode pedir sua senha)"
    brew install --cask docker-desktop
  fi

  if docker info >/dev/null 2>&1; then
    ok "Docker rodando ($(docker --version | sed 's/,.*//'))"
    return
  fi

  if [ "$VERIFICAR" -eq 1 ]; then falta "Docker instalado, mas não está rodando"; return; fi
  passo "Abrindo o Docker Desktop. Na primeira vez, aceite os termos na janela dele."
  open -a Docker
  local _i
  for _i in $(seq 1 90); do
    if docker info >/dev/null 2>&1; then ok "Docker rodando"; return; fi
    sleep 2
  done
  parar "O Docker não respondeu em 3 minutos. Termine a configuração na janela dele e rode este script de novo."
}

node_major() { node -p 'process.versions.node.split(".")[0]' 2>/dev/null || true; }

garantir_node() {
  local nvm_sh="${NVM_DIR:-$HOME/.nvm}/nvm.sh"
  if [ -s "$nvm_sh" ]; then
    set +eu
    # shellcheck disable=SC1090
    . "$nvm_sh" --no-use
    if nvm ls 24 >/dev/null 2>&1; then
      nvm use 24 >/dev/null 2>&1
    fi
    set -eu
  fi

  if [ "$(node_major)" = "24" ]; then ok "Node $(node -v)"; return; fi
  if [ "$VERIFICAR" -eq 1 ]; then falta "Node 24 (atual: $(node -v 2>/dev/null || echo 'nenhum'))"; return; fi

  if [ -s "$nvm_sh" ]; then
    passo "Instalando Node 24 pelo nvm (sua versão padrão não muda)"
    set +eu
    nvm install 24 --no-progress >/dev/null
    nvm use 24 >/dev/null
    set -eu
  else
    passo "Instalando Node 24 pelo Homebrew"
    brew install node@24
    PATH="$(brew --prefix node@24)/bin:$PATH"
    export PATH
    if ! grep -qs 'node@24/bin' "$HOME/.zprofile"; then
      printf '\nexport PATH="%s/bin:$PATH"\n' "$(brew --prefix node@24)" >>"$HOME/.zprofile"
      passo "Node 24 adicionado ao PATH em ~/.zprofile"
    fi
  fi
  [ "$(node_major)" = "24" ] || parar "Não consegui ativar o Node 24."
  ok "Node $(node -v)"
}

garantir_dotnet() {
  if [ -x "$DOTNET_DIR/dotnet" ] && "$DOTNET_DIR/dotnet" --list-sdks 2>/dev/null | grep -q '^11\.'; then
    ok "SDK .NET $("$DOTNET_DIR/dotnet" --list-sdks | grep '^11\.' | tail -1 | cut -d' ' -f1) em $DOTNET_DIR"
    return
  fi
  if command -v dotnet >/dev/null 2>&1 && dotnet --list-sdks 2>/dev/null | grep -q '^11\.'; then
    ok "SDK .NET $(dotnet --list-sdks | grep '^11\.' | tail -1 | cut -d' ' -f1)"
    return
  fi
  if [ "$VERIFICAR" -eq 1 ]; then falta "SDK .NET 11"; return; fi
  [ ! -e "$DOTNET_DIR" ] || parar "$DOTNET_DIR existe, mas não tem o SDK 11. Confira a pasta e rode de novo."

  passo "Baixando o SDK .NET $DOTNET_VERSAO ($DOTNET_RID)"
  local tmp arquivo url esperado obtido
  tmp="$(mktemp -d -t dotnet-sdk-11)"
  arquivo="$tmp/sdk.tar.gz"
  url="https://builds.dotnet.microsoft.com/dotnet/Sdk/$DOTNET_VERSAO/dotnet-sdk-$DOTNET_VERSAO-$DOTNET_RID.tar.gz"
  esperado="$(curl -fsSL https://builds.dotnet.microsoft.com/dotnet/release-metadata/11.0/releases.json \
    | /usr/bin/python3 -c "
import json, sys
nome, versao = sys.argv[1:]
for r in json.load(sys.stdin)['releases']:
    if r['sdk']['version'] == versao:
        print(next(f['hash'] for f in r['sdk']['files'] if f['name'] == nome))
        break
" "dotnet-sdk-$DOTNET_RID.tar.gz" "$DOTNET_VERSAO")"
  [ -n "$esperado" ] || parar "Não encontrei o checksum oficial do SDK $DOTNET_VERSAO."
  curl -fL --progress-bar -o "$arquivo" "$url"
  obtido="$(shasum -a 512 "$arquivo" | cut -d' ' -f1)"
  [ "$(printf '%s' "$esperado" | tr 'A-F' 'a-f')" = "$obtido" ] || parar "Checksum do SDK não confere. Nada foi instalado."
  mkdir -p "$DOTNET_DIR"
  tar -xzf "$arquivo" -C "$DOTNET_DIR"
  rm -f "${arquivo:?}"
  rmdir "${tmp:?}" 2>/dev/null || true
  DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1 "$DOTNET_DIR/dotnet" --version >/dev/null || parar "O SDK foi extraído, mas não executou."
  ok "SDK .NET $DOTNET_VERSAO em $DOTNET_DIR"
}

preparar_repositorio() {
  local raiz
  raiz="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
  [ -f "$raiz/frontend/package-lock.json" ] || return 0
  if [ "$VERIFICAR" -eq 1 ]; then
    if [ -d "$raiz/frontend/node_modules" ]; then ok "Dependências do front"; else falta "Dependências do front"; fi
    return
  fi
  [ "$(node_major)" = "24" ] || return 0
  passo "Instalando dependências do front e o Chromium do Playwright"
  (cd "$raiz/frontend" && npm ci --no-audit --no-fund >/dev/null && npx playwright install chromium >/dev/null)
  ok "Dependências do front"
}

garantir_brew
if carregar_brew || [ "$VERIFICAR" -eq 1 ]; then
  garantir_jq
  garantir_docker
  garantir_node
  garantir_dotnet
  preparar_repositorio
fi

echo
if [ "$FALTANDO" -gt 0 ]; then
  echo "Faltam $FALTANDO item(ns). Rode ./scripts/setup-mac.sh para instalar."
  exit 1
fi
echo "Ambiente pronto. Para subir o projeto: ./dev.sh"
echo "O dotnet do terminal não foi alterado. Para usar o SDK 11 no backend: $DOTNET_DIR/dotnet"
