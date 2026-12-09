#!/usr/bin/env bash
# Resume o relatório JSON da última execução do E2E: totais e, por teste que não passou,
# arquivo:linha, status, primeira mensagem de erro e caminho do trace.
# Uso: falhas.sh [results.json]   (padrão: frontend/e2e-results/results.json)
set -euo pipefail
raiz=$(git rev-parse --show-toplevel)
json="${1:-$raiz/frontend/e2e-results/results.json}"
jq -r '"totais: \(.stats.expected) ok, \(.stats.unexpected) falharam, \(.stats.flaky) instáveis, \(.stats.skipped) pulados"' "$json"
jq -r '.suites[] | recurse(.suites[]?) | .specs[]?
  | {titulo: .title, arquivo: .file, linha: .line, r: .tests[].results[-1]}
  | select(.r.status != "passed" and .r.status != "skipped")
  | "\n✗ \(.arquivo):\(.linha) \(.titulo) [\(.r.status)]\n  erro: \((.r.errors[0].message // "") | gsub("\u001b\\[[0-9;]*m"; ""))\n  trace: \([.r.attachments[] | select(.name == "trace") | .path][0] // "(sem trace)")"' "$json"
