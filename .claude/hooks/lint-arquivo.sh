#!/usr/bin/env bash
# PostToolUse (Edit|Write): roda o ESLint no arquivo .ts/.vue que o agente acabou de editar em frontend/.
# Saída 2 + mensagem na stderr devolve o erro ao agente; qualquer outro código não bloqueia.
set -uo pipefail

input="$(cat)"
file="$(jq -r '.tool_input.file_path // empty' <<<"$input")"
[ -n "$file" ] || exit 0
case "$file" in *.ts|*.vue) ;; *) exit 0 ;; esac

root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}"
front="$root/frontend"
case "$file" in "$front"/*) ;; *) exit 0 ;; esac
[ -f "$file" ] || exit 0

cd "$front" || exit 0
if out="$(NO_COLOR=1 ./node_modules/.bin/eslint --max-warnings 0 --no-warn-ignored "$file" 2>&1)"; then
  exit 0
fi
{
  echo "ESLint bloqueou ${file#"$root"/}. Corrija os problemas abaixo antes de seguir:"
  echo "$out"
} >&2
exit 2
