#!/usr/bin/env bash
# Regenera backend/openapi.json a partir da API. Não precisa de banco.
# Depois: cd frontend && npm run api:types
set -euo pipefail

BACKEND="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORTA="${OPENAPI_PORT:-5099}"

if [ -x "$HOME/.dotnet-sdk-11/dotnet" ]; then
  export DOTNET_ROOT="$HOME/.dotnet-sdk-11"
  export PATH="$DOTNET_ROOT:$PATH"
fi

cd "$BACKEND"
dotnet build src/Marketplace.Api -c Release -v q -nologo >/dev/null

ASPNETCORE_ENVIRONMENT=Production ASPNETCORE_URLS="http://127.0.0.1:$PORTA" \
  dotnet run --project src/Marketplace.Api -c Release --no-build --no-launch-profile >/dev/null 2>&1 &
API_PID=$!
trap 'kill "$API_PID" 2>/dev/null || true' EXIT

for _ in $(seq 1 60); do
  if curl -fsS "http://127.0.0.1:$PORTA/health" >/dev/null 2>&1; then
    curl -fsS "http://127.0.0.1:$PORTA/openapi/v1.json" -o "$BACKEND/openapi.json.tmp"
    mv "$BACKEND/openapi.json.tmp" "$BACKEND/openapi.json"
    echo "backend/openapi.json atualizado."
    exit 0
  fi
  sleep 0.5
done

echo "A API não respondeu na porta $PORTA." >&2
exit 1
