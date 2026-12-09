#!/usr/bin/env bash
# Lista as requisições de escrita (POST/PUT/PATCH/DELETE) gravadas num trace do Playwright:
# método, URL, status da resposta e corpo enviado.
# Uso: requisicoes.sh <trace.zip> [filtro-de-url]
set -euo pipefail
zip="${1:?uso: requisicoes.sh <trace.zip> [filtro-de-url]}"
filtro="${2:-}"
unzip -p "$zip" '*.network' |
  jq -c --arg f "$filtro" 'select(.snapshot.request.method != "GET" and (.snapshot.request.url | contains($f)))
    | {m: .snapshot.request.method, url: .snapshot.request.url, status: .snapshot.response.status, f: .snapshot.request.postData._file, t: .snapshot.request.postData.text}' |
  while IFS= read -r linha; do
    corpo=$(jq -r '.t // ""' <<<"$linha")
    arquivo=$(jq -r '.f // ""' <<<"$linha")
    [ -z "$corpo" ] && [ -n "$arquivo" ] && corpo=$(unzip -p "$zip" "$arquivo")
    printf '%s %s -> %s\n  corpo: %s\n' "$(jq -r .m <<<"$linha")" "$(jq -r .url <<<"$linha")" "$(jq -r .status <<<"$linha")" "${corpo:-(vazio)}"
  done
