# Marketplace

@.github/copilot-instructions.md

## Gates and hooks

- `cd frontend && npm run gates`: ESLint + `vue-tsc` + Vitest. `npm run e2e`: Playwright Test with data reset (reports in
  `frontend/e2e-results/`: `html/`, `results.json`, traces in `artifacts/`).
- `.claude/settings.json` runs `.claude/hooks/lint-arquivo.sh` after every Edit/Write of a `.ts`/`.vue` in `frontend/`
  (ESLint on that file) and `.claude/hooks/gates-rapidos.sh` on Stop (`vue-tsc` + Vitest). Exit 2 means blocked: read
  the message and fix the code; never edit the hooks or the lint config to get past them.

<!-- frontend-flow-kit:start -->
## Claude Code specifics (front-end flow)

The shared instructions live in `.github/copilot-instructions.md` (import it with `@.github/copilot-instructions.md`
at the top of this file). Copilot loads `.github/instructions/` automatically; Claude Code does not, so **read the
matching file before editing**:

| Editing | Read first |
|---|---|
| `frontend/**` | `.github/instructions/frontend.instructions.md` |
| `docs/vault/Marketplace/**` | `.github/instructions/vault.instructions.md` |

- Agents: `.claude/agents/` (`frontend-agent`, `qa-agent`). Frontend tooling runs in the main thread following
  `.github/agents/frontend-tooling-specialist.agent.md`.
- Skills: `.claude/skills/` entries are symlinks into `.github/skills/`. Edit the files under `.github/skills/`;
  never replace a symlink with a copy.
- MCP: `.mcp.json` mirrors `.vscode/mcp.json`. Change both together.
- Commands: `.claude/commands/task-planner.md` is a symlink to `.github/prompts/task-planner.prompt.md`.
- Agent pairs: `frontend-agent` and `qa-agent` exist in both hosts and are kept equivalent by hand. When you change
  one, apply the same rule to the other (only `model` / `tools` differ).
<!-- frontend-flow-kit:end -->
