---
type: reference
created: 2026-11-21
updated: 2026-12-09
tags:
  - note
  - type/reference
  - area/project
---

# Repository Structure

Root layout of the repository.

## Details

| Path | Purpose |
|---|---|
| `backend/` | .NET solution `Marketplace.slnx`, `global.json`, `Dockerfile`, versioned `openapi.json` |
| `frontend/` | Vue SPA, mock API, Vitest, Playwright E2E and visual harness |
| `compose.yaml` | Postgres and API for local use and demo |
| `dev.sh` | Starts everything, resets data, runs the full check |
| `scripts/setup-mac.sh` | Installs Docker, Node 24, jq and the .NET 11 SDK |
| `.github/workflows/ci.yml` | Runs `./dev.sh --check` |
| `docs/artigos/` | Technical articles about the agentic SDLC built on this project |
| `docs/vault/` | This vault |

## Related

- [[Architecture-Overview]]
- [[Dependencies]]
- [[Run-And-Validate]]
