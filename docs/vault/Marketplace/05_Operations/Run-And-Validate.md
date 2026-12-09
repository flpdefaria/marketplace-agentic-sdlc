---
type: runbook
created: 2026-11-21
updated: 2026-12-09
tags:
  - note
  - type/runbook
  - area/operations
---

# Run And Validate

Commands to run and validate the project, from the repository root.

## Details

| Command | Result |
|---|---|
| `./scripts/setup-mac.sh` | Installs what is missing; `--verificar` only reports |
| `./dev.sh` | Postgres and API in Docker, Vite on 5173; Ctrl+C stops everything |
| `./dev.sh --reset` | Restores the seed on the running API |
| `./dev.sh --check` | Gates, build, type drift, backend tests and E2E against the real API |

- Ports: 5080/5173 for `dev.sh`, 5081/5192 for `--check`.
- Front-end gates: `cd frontend && npm run gates` (ESLint, `vue-tsc`, Vitest); E2E: `npm run e2e`.

## Related

- [[Repository-Structure]]
- [[Architecture-Overview]]
