# Marketplace: SDLC com agentes de IA no front-end

[![CI](https://github.com/flpdefaria/marketplace-agentic-sdlc/actions/workflows/ci.yml/badge.svg)](https://github.com/flpdefaria/marketplace-agentic-sdlc/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Projeto de referência que mostra um ciclo de desenvolvimento de software (SDLC) completo com agentes de código
(GitHub Copilot e Claude Code): uma feature de front-end sai de um frame no **Figma**, é implementada por um agente,
verificada com **Playwright** e, quando um bug escapa, vira uma **barreira determinística** gravada no repositório.

> O agente não aprende entre sessões; o repositório aprende. Entre as barreiras que gravamos nele, priorizamos as
> que não dependem de o agente obedecer: tipos, regras de lint, testes, hooks e CI.

```text
Figma → perguntas → tela → E2E verde → revisão → validação humana
      → bug em produção → relatório → correção → barreira determinística
```

## O domínio

Um marketplace fictício de serviços. Uma cliente publica um pedido, um profissional envia uma proposta com valor e
mensagem, e a cliente vê as propostas recebidas. A feature acompanhada do começo ao fim é **enviar e consultar
propostas**, só no front-end. O backend é tratado como insumo pronto.

## Stack

| Camada | Tecnologias |
|---|---|
| Front-end ([`frontend/`](frontend)) | Vue 3, TypeScript, Vite, PrimeVue 4, Tailwind CSS v4, Lucide, ECharts |
| Qualidade do front | ESLint, `vue-tsc`, Vitest, Playwright Test (E2E) e harness visual Playwright × Figma |
| Back-end ([`backend/`](backend/README.md)) | .NET 11 Minimal APIs, EF Core 11, Postgres 18, Testcontainers |
| Contrato | [`backend/openapi.json`](backend/openapi.json) versionado; tipos do front gerados com `openapi-typescript` |
| Agentes | Skills, agentes e prompts para GitHub Copilot ([`.github/`](.github)) e Claude Code ([`.claude/`](.claude)) |
| MCP | `figma-mcp`, `playwright` e `primevue` ([`.vscode/mcp.json`](.vscode/mcp.json) e [`.mcp.json`](.mcp.json)) |

## Como rodar

Pré-requisitos: Docker, Node 24 e (só para mexer no backend) SDK .NET 11. No macOS, o script instala o que faltar.

```sh
./scripts/setup-mac.sh   # instala Docker, Node 24, jq e SDK .NET 11 (só o que faltar)
./dev.sh                 # sobe Postgres e API no Docker e o Vite; Ctrl+C derruba tudo
./dev.sh --reset         # volta os dados ao estado inicial
./dev.sh --check         # gates, build, drift de tipos, testes do backend e E2E contra a API real
```

Front em <http://localhost:5173>, API em <http://localhost:5080>.

Sem Docker, o front roda contra uma API simulada:

```sh
cd frontend && npm install && npm run dev:mock
```

## Barreiras de qualidade

| Barreira | Onde | Comando |
|---|---|---|
| Gates do front (ESLint + `vue-tsc` + Vitest) | [`frontend/`](frontend) | `npm run gates` |
| Convenções do design system (sem Bootstrap/PrimeIcons novos, tokens no lugar de cores cruas) | [`frontend/scripts/check-conventions.mjs`](frontend/scripts/check-conventions.mjs) | `npm run verify` |
| E2E das jornadas com reset de dados | [`frontend/e2e/`](frontend/e2e) | `npm run e2e` |
| QA visual: commit anterior × atual × Figma | [`frontend/visual/`](frontend/visual) | `npm run visual:compare` |
| Testes de integração da API contra Postgres real | [`backend/tests/`](backend/tests) | `dotnet test --solution Marketplace.slnx` |
| Contrato OpenAPI × tipos do front | `dev.sh --check` | `./dev.sh --check` |
| Hooks do Claude Code (lint por arquivo editado, `vue-tsc` + Vitest ao parar) | [`.claude/hooks/`](.claude/hooks) | automático |
| CI no GitHub Actions | [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | `./dev.sh --check` em cada PR |

O E2E gera três relatórios em `frontend/e2e-results/`: HTML (`html/`), JSON (`results.json`) e traces
(`artifacts/`), um para cada tipo de leitor (pessoa, agente e depuração).

## Agentes e skills

| Trabalho | GitHub Copilot | Claude Code |
|---|---|---|
| Componentes Vue, telas do Figma, gráficos | agente `frontend-agent` | agente `frontend-agent` |
| QA visual com relatório em `qa-results/` | agente `qa-agent` | agente `qa-agent` |
| Ferramental do front, dependências e MCP | agente `Frontend-Tooling-Specialist` | thread principal |
| Quebrar uma tarefa entre agentes | prompt `task-planner` | comando `/task-planner` |

Skills do fluxo de front-end ficam em [`.github/skills/`](.github/skills) (Claude Code usa symlinks em
[`.claude/skills/`](.claude/skills)):

- **Figma**: `figma-discovery` → `figma-refactor` → `primevue-component-build`
- **Qualidade**: `frontend-visual-check`, `e2e-playwright`, `mobile-responsive`, `legacy-ui-migration`
- **Orquestração**: `create-frontend-ticket` (implementar → QA → até 3 rodadas de correção), `echarts-chart-build`
- **Documentação viva**: `vault-search`, `vault-write`, `vault-full-sync`

Skills de engenharia de [Matt Pocock](https://github.com/mattpocock/skills) (MIT) estão em `.claude/skills/`, com
origem, revisão e catálogo em [`third_party/matt-pocock-skills/`](third_party/matt-pocock-skills/README.md):
`grill-with-docs`, `to-spec`, `to-tickets`, `tdd`, `implement`, `code-review`, `diagnosing-bugs`, `retro` e outras.

As instruções compartilhadas pelos dois hosts estão em
[`.github/copilot-instructions.md`](.github/copilot-instructions.md) (importado por [`CLAUDE.md`](CLAUDE.md)) e em
[`.github/instructions/`](.github/instructions).

## Documentação

- **Artigos**
  - [SDLC com IA no front-end: do Figma à barreira determinística](docs/artigos/artigo-1-sdlc-figma-barreira-deterministica.md)
  - [Observabilidade do ciclo de desenvolvimento: quando o relatório vira contrato](docs/artigos/artigo-2-observabilidade-do-ciclo-de-desenvolvimento.md)
- **Vault (Obsidian)**: [`docs/vault/Marketplace/`](docs/vault/Marketplace/00_Index/Home.md), base de conhecimento
  mantida pelos próprios agentes (arquitetura, domínio, operação e referências).
- **Backend**: [`backend/README.md`](backend/README.md).

## Estrutura

```text
.
├── backend/            API .NET 11, testes de integração e openapi.json
├── frontend/           SPA Vue, mock da API, Vitest, E2E e harness visual
├── docs/
│   ├── artigos/        artigos técnicos sobre o projeto
│   └── vault/          vault Obsidian mantido pelos agentes
├── scripts/            setup do macOS e funções compartilhadas
├── .github/            instruções, agentes, skills, prompts e CI
├── .claude/            agentes, hooks, comandos e skills do Claude Code
├── third_party/        origem e licença das skills de terceiros
├── compose.yaml        Postgres e API
└── dev.sh              sobe, reseta e verifica o projeto
```

## Origem

Criado como demo da talk "IA no SDLC" da AZBR Week 2026, por Carlos Machel e Felipe Faria.

## Licença

[MIT](LICENSE). As skills de terceiros mantêm suas licenças em [`third_party/`](third_party).
