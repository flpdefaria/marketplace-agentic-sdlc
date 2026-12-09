---
applyTo: "frontend/**"
---

# Front-end instructions (Marketplace: Vue 3 + PrimeVue + Tailwind v4)

Single source of truth for humans and coding agents working inside `frontend/`. Agents and skills
(`frontend-agent`, `qa-agent`, `figma-discovery`, `figma-refactor`, `primevue-component-build`, ...) point here
instead of repeating these rules, so **every project-specific fact lives in this file**.

## Stack

| Concern | Choice | Notes |
|---|---|---|
| Versions | vue 3.5, vue-router 5, primevue 4.5, @primeuix/themes 1, tailwindcss 4.3, vite 8, typescript 6, vue-tsc 3.3 | See `frontend/package.json`. |
| Framework | Vue 3 SFC, `<script setup lang="ts">` | SPA with `vue-router`. State manager: none (module-level `ref` in composables). |
| Build | Vite + `@vitejs/plugin-vue` | Output: `frontend/dist`. |
| UI kit | PrimeVue 4 + `@primeuix/themes` (preset: `AppPreset` = `definePreset(Aura)` in `src/plugins/primevue-preset.ts`) | Style PrimeVue through `pt`; query the `primevue` MCP for props/slots/`pt` sections. |
| Icons | `@lucide/vue` | `import { Plus } from "@lucide/vue"` → `<Plus />`. In PrimeVue use the `#icon` / `#itemicon` / `InputIcon` slot, never the string `icon` prop. Never `pi pi-*`, `bi-*` or raw SVG when a Lucide icon exists. |
| CSS | Tailwind CSS v4 (`@tailwindcss/vite`) + `tailwindcss-primeui` | CSS-first: no `tailwind.config.js`; configuration lives in `src/style.css`. |
| Types | TypeScript strict, `vue-tsc` | |
| Typography | Figma uses Inter (`--p-typography-*`), not installed yet: system default font until `@fontsource/inter` is added (tooling scope). Sizes/weights are mapped (see token table). | Self-hosted (`@fontsource/*`), never a CDN. |

## Project facts

| Fact | Value |
|---|---|
| Live app URL (manual and Playwright MCP checks) | `http://localhost:5173` |
| How the app is started locally | Without backend: `cd frontend && npm run dev:mock` (simulated API in `mock-api/`, same contract, `POST /api/reset` restores the data). With backend: `./dev.sh` at the repository root (Postgres + API in Docker, Vite on 5173). The proxy target is `VITE_API_TARGET` (default `http://localhost:5080`; 5000 is taken by AirPlay on macOS). |
| Routes / pages | `/` → redirect `/pedidos`; `/pedidos` → `PedidosPage.vue` (title depends on the profile); `/pedidos/:pedidoId` → `PedidoDetalhePage.vue`. Profile (cliente/profissional) is a demo selector in the `PedidosPage` header title actions (`usePerfil`), not auth. Proposals (send/list) are the stage feature and do not exist yet. |
| API base path and contract | Front calls `/api/*`; the Vite proxy strips `/api` (backend routes are `/pedidos`, `/pedidos/{pedidoId}`, `POST`/`GET /pedidos/{pedidoId}/propostas`). `400` (ProblemDetails with `errors` by field) on `valor <= 0`, more than 2 decimals, empty `mensagem` or an identical proposal within 10 seconds; `404` for an unknown or malformed order id. `valor` is a decimal in reais. Ids are GUID v7. |
| DTO types | `src/api/schema.d.ts` is generated from `backend/openapi.json` by `npm run api:types` (never edit it by hand); `src/api/contract.ts` re-exports the names the app uses. The mock implements the same contract. |
| Backend build after a DTO change | `./backend/scripts/exportar-openapi.sh`, then `npm run api:types` |
| Built bundle committed? | no (`frontend/dist` is gitignored) |
| Exported Figma images | `frontend/public/images/<page>/`, referenced by absolute URL, not imported through Vite |
| UI copy language | pt-BR |
| Supported widths | desktop-only (mobile is out of the demo scope) |

## Folder layout

Folders marked *(planned)* do not exist yet; create them when the first file needs them.

```
frontend/
  vite.config.ts
  package.json               # dev | build | verify | check:conventions | visual:* (QA harness)
  eslint.config.js           # flat config; npm run lint (--max-warnings 0)
  vitest.config.ts           # component/unit tests: src/**/*.test.ts, jsdom
  playwright.e2e.config.ts   # E2E (npm run e2e): starts dev:mock on 5190, resets data before each test
  e2e/                       # Playwright Test specs + fixtures.ts (auto reset, usarPerfil)
  playwright.config.ts       # visual harness only
  tsconfig.visual.json       # type-checks visual/ (npm run visual:type-check)
  scripts/check-conventions.mjs  # npm run check:conventions (part of npm run verify)
  mock-api/                  # simulated API for `npm run dev:mock` (plugin.ts + fictitious data.ts, reused by visual scenarios)
  visual/                    # QA visual harness, test-only, owned by qa-agent (see visual/README.md)
  src/
    main.ts                  # single entry: mounts the App once
    App.vue                  # shell: nav rail (Figma nav-rail) + <main> with <RouterView />
    router/index.ts          # routes
    plugins/primevue-preset.ts  # AppPreset, DARK_MODE_CLASS, THEME_STORAGE_KEY
    style.css                # Tailwind + primeui imports, theme variables, dark theme
    api/contract.ts          # DTO types (provisional until generated from OpenAPI)
    api/client.ts            # `api.*` functions + ApiError (status + ProblemDetails); the only place that calls fetch
    components/
      PedidosPage.vue        # order list ("Meus pedidos": page header, filters, summary, card grid)
      PedidoCard.vue         # order card of the list (Figma _pedido-card-v2)
      ResumoCard.vue         # summary indicator of the list (Figma _resumo-card)
      PedidoDetalhePage.vue  # order detail
      <Feature>Page.vue      # page composition
      common/<category>/     # anything reused by 2+ pages (chart, dialog, form, table, ...)
    composables/             # stateful logic: fetch, dialog state, loading/error; useTheme.ts exists
    styles/cardStyles.ts     # CARD_SURFACE (Figma card surface)
    utils/format.ts          # formatarData, formatarMoeda, formatarMoedaCompacta (pt-BR, America/Sao_Paulo)
    utils/pedidos.ts         # filtrarPedidos, opcoesDeFiltro, resumirPedidos, iniciais
```

Placement rules:

- Directly under `components/` only for a page (`<Feature>Page.vue`) or a page-specific child.
- Anything reused by 2+ pages goes to `components/common/<category>/`. Ask before inventing a new category.
- Stateful logic (fetch, dialog visibility, loading/error) belongs in `composables/`, never copy-pasted.
- Reusable Tailwind class strings go to `styles/`; shared `pt` objects next to the components that use them.
- Pure helpers go to `utils/`.

## Shared building blocks

Agents MUST reuse these before creating anything, and add a row when they create something shared.

| Piece | What it gives you |
|---|---|
| `App.vue` shell | 72px nav rail (`<nav aria-label="Navegação principal">`: brand link, items, theme toggle via `useTheme`, profile avatar) + `<main class="min-w-0 flex-1 px-10 py-8">`, global `<Toast position="bottom-right">`. Items without a screen are `aria-disabled` buttons with a tooltip. |
| `styles/cardStyles.ts` | `CARD_SURFACE`: Figma card surface (`rounded-xl bg-surface-0 shadow-sm`, dark `bg-surface-900` + `ring-surface-800`) |
| Card list pattern | `PedidosPage.vue`: `<ul aria-label="Pedidos" class="grid grid-cols-2">` of `PedidoCard` (title is the `RouterLink` to the detail); loading = `Skeleton` in `CARD_SURFACE`, error = `Message severity="error"` + "Tentar de novo", empty = `Message severity="secondary"` |
| Page header | Inline in `PedidosPage.vue` (Figma page-header: h1 + description + title actions, toolbar `bg-surface-50 dark:bg-surface-900 rounded-md p-4`). Extract to `common/` when a 2nd page needs it. |
| Icon motion (`src/assets/icon-motion.css`, from Atlas) | Add class `icon-motion` to the interactive element (button, nav item, link, card) whose hover/focus should play the gesture of the Lucide icons inside it. Gestures are keyed on `.lucide-<name>`; an icon without a rule gets none: add one in the "Marketplace" block at the end of the file (short, one-shot, `--sbi-ease`, `mkt-` keyframes). `prefers-reduced-motion` already disables them. Never on a container with many icons (one gesture per interaction). |
| Table, dialogs, forms | none yet |
| `styles/buttonStyles.ts` | none yet: use PrimeVue `Button` props (`severity`, `text`, `outlined`) |
| `utils/format.ts` | `formatarData(iso)`, `formatarMoeda(valor)`, `formatarMoedaCompacta(valor)` (no cents when integer: `R$ 1.850`); never inline `Intl` calls |
| `utils/pedidos.ts` | `filtrarPedidos`, `opcoesDeFiltro` (labels with counts), `resumirPedidos` (summary indicators), `iniciais(nome)` for avatars |

## Data access

| Composable | Use for | Contract |
|---|---|---|
| `useTheme()` | Light/dark toggle | `{ theme, setTheme, toggleTheme }`; toggles `.app-dark` on `<html>` and persists `app-theme` in `localStorage` |
| `useRequest(load, source?)` | Any API read | `{ data, loading, error, reload }`; re-runs when `source` changes; ignores stale responses. `isNotFound(error)` for 404 |
| `usePedidos()` / `usePedido(pedidoId)` | Order list / detail | Built on `useRequest` + `api.*` |
| `usePerfil()` | Demo profile | `{ perfil, nome, setPerfil }`; persisted in `localStorage['app-perfil']`; `nome` is the fictitious author of actions |

Rules (keep unless the project decides otherwise):

- **Server-side paging only** for tables (`lazy` + `paginator`). Exception: `GET /pedidos` returns a plain array (provisional contract, small demo dataset), rendered as a card list.
- Show API errors with PrimeVue `<Message severity="error">`, never `alert()`.
- Extend an existing composable before writing a new fetch/loading/error block.
- Keep the DTO types in sync with the backend. A missing endpoint or field is a backend dependency, reported in
  `lacunas`, never invented in the front end.
- Figma sample content is never an API contract, and fixtures never enter production code.

## Styling rules

1. **Design tokens, not hex.** Use the `tailwindcss-primeui` token utilities (`surface-*`, `text-color`,
   `text-muted-color`, `border-surface-*`, `bg-primary`, `text-primary-contrast`, ...). Never a raw hex or a
   fixed palette color (`bg-white`, `text-black`, `gray-*`, `slate-*`) when a token matches.
2. **Style PrimeVue through `pt` (passthrough) sections** (`root`, `header`, `content`, `footer`, ...), not a
   bare `class`. Check section names in the `primevue` MCP.
3. **`!important` is postfix in Tailwind v4** (`bg-surface-700!`). Add it only to override a PrimeVue
   theme-colored state class; PrimeVue injects its stylesheet after Tailwind, so equal-specificity utilities lose.
4. **Arbitrary values are fine** when the design is off Tailwind's scale (`rounded-[21px]`, `gap-1.75`,
   `w-[765px]`). Do not force a bad approximation to avoid one.
5. **Reuse shared class strings and `pt` helpers.** If a combination appears in 2+ places, extract it.
6. **No Bootstrap-style class names** (`.btn*`, `.form-*`, `.alert-*`) and no second UI framework. In a project
   that still ships one, see **Legacy UI migration**.

## Legacy UI migration (Bootstrap, Webpixels, PrimeIcons)

None: the project was born on the stack. The rest of this section only applies if a legacy library is ever added.

Legacy libraries leave **one screen at a time, only when that screen is refactored from a Figma link**. No
project-wide sweep, no removal of a global import or package inside a screen task. `legacy-baseline.json` in
`frontend` records the remaining debt; `npm run verify` fails only when a file gains a legacy usage.
`npm run legacy:report` shows the progress per library.

| Fact | Value |
|---|---|
| Libraries still shipped | none |
| Where they load (entry points) | none |
| Coexistence with Tailwind/PrimeVue | none |
| Extra folders scanned | none |
| Shared legacy pieces (layout, menu, common components) | none |
| Legacy JS behaviors in use | none |

### Light and dark themes (mandatory for every screen)

- Class `.app-dark` on `<html>` (`DARK_MODE_CLASS`); PrimeVue `darkModeSelector: '.app-dark'`; Tailwind
  `dark:` variant bound to the same class in `src/style.css` (`@custom-variant dark`).
- Applied before first paint by the inline script in `frontend/index.html`, reading `localStorage['app-theme']`.
- Toggled at runtime by `useTheme()`. No surface-mode switch.
- Page background: `bg-surface-50 dark:bg-surface-950` on `<body>`. Note: `surface-0` is white in BOTH themes;
  any `bg-surface-0` panel needs a `dark:bg-surface-900` pair.
- `visual/app-setup.ts` reproduces all of this.

Rules:

1. Tokens make the theme follow for free; a raw hex or fixed palette utility is a dark-theme bug.
2. Figma usually covers light only. Derive dark from the existing tokens, never invent per-screen dark colors.
3. Canvas consumers (ECharts) read CSS tokens at option-build time and rebuild on theme change.
4. Do not rely on a shadow alone to separate a panel in dark.
5. Contrast: body text ≥ 4.5:1, large text/icons ≥ 3:1, in both themes.

## Figma → code token mapping

Used by `figma-discovery` to translate Figma values. Extend it whenever a new value appears (and record the new
mapping through `vault-write`). Expected colors come from `get_variable_defs`, not from the hex fallbacks inside
`get_design_context` code.

Figma file: `W9fWmL7sSedbldo1BbfGep` (Poc-ResolveContoso • Módulo, built on the Prometheus/PrimeOne design system).
Variables are mapped in `AppPreset` (`src/plugins/primevue-preset.ts`): primary = blue scale anchored on Figma
(100 `#d7e6fe`, 500 `#2564cf`, 700 `#1046a0`; other steps interpolated), surface = Tailwind `gray`.

| Figma variable / value | Use this token |
|---|---|
| Panel / card background | `bg-surface-0` |
| Primary body text | `text-color` |
| Muted / secondary text | `text-muted-color` |
| Light borders / dividers | `border-surface-200` / `border-surface-300` |
| Row hover / subtle fill | `surface-50` / `surface-100` |
| Brand / primary action fill | `bg-primary` + `text-primary-contrast` (or the shared primary button class) |
| Icon glyphs | Lucide components from `@lucide/vue` |
| `primary/color` #2564cf, `button/primary/*` | `primary` (= `primary-500`) / `bg-primary` + `text-primary-contrast` |
| `highlight/background` #d7e6fe, `highlight/color` #1046a0 | `bg-highlight` (preset: `{primary.100}` / `{primary.700}`) |
| `text/color` #1f2937 | `text-color` (preset light text = `{surface.800}`) |
| `text/muted/color` #6b7280 | `text-muted-color` |
| `divider/border/color`, `avatar/background` #e5e7eb | `surface-200` (PrimeVue `Divider` / `Avatar`) |
| `var(--p-navrail-background)`, `var(--p-pageheader-context-background)` #f9fafb | `bg-surface-50 dark:bg-surface-900` |
| `var(--p-layout-container-background)` #fff | `bg-surface-0 dark:bg-surface-950` (shell) |
| `card/background`, `card/border/radius` 12, `card/shadow` | `CARD_SURFACE` (`styles/cardStyles.ts`) |
| `tag/*` (11px, 500, 2×6, rounded 12) | PrimeVue `Tag rounded` (preset tokens); `tag/info` = cyan (preset), primary = no severity |
| `button/*` (14px, 16×8.5, outlined secondary #9ca3af/#1f2937) | PrimeVue `Button` (preset tokens + 14px font via preset `css`) |
| `togglebutton/*` (bg #f9fafb, color #4b5563, checked #030712) | PrimeVue `SelectButton` (preset tokens, light only; dark = Aura) |
| `avatar/group/offset` -10, `avatar/font/size` 14 | PrimeVue `AvatarGroup`/`Avatar` (preset tokens). Offset is -4px, not -10px: a deviation awaiting approval, because -10px covers 2-letter initials. In the group the left avatar stacks on top. |
| `divider/horizontal/margin/y` 14 | PrimeVue `Divider` (preset tokens) |
| `scale/0-25..3` 4/8/16/24/32/48, `var(--p-page-margin)` 40 | Tailwind `1/2/4/6/8/12`, `px-10` |
| `heading/lg` 24/32 600 | `text-2xl font-semibold` |
| `heading/sm` 18/24 600 | `text-lg leading-6 font-semibold` |
| `body/md` 14/20 · `body/sm` 12/16 · `caption/md` 12/16 +0.24 | `text-sm` · `text-xs` · `text-xs tracking-[0.02em]` |
| `display/sm` 32/40 600 -0.64 | `text-[2rem] leading-10 font-semibold tracking-[-0.02em]` |

Component-level mappings already derived from Figma (reuse, do not re-derive):

| Figma component (node) | Code |
|---|---|
| `nav-rail` (2017:3691), `nav-rail-item` (2017:186) | `App.vue` rail: items `size-12 rounded-md`, Lucide 24 / stroke 1.5, selected `bg-primary text-primary-contrast` |
| `page-header` (2017:1324) | `PedidosPage.vue` header (see Shared building blocks) |
| `_resumo-card` (2016:623) | `ResumoCard.vue` |
| `_pedido-card-v2` (2016:562) | `PedidoCard.vue` (category → Tag severity + icon: Pintura primary/PaintRoller, Elétrica warn/Zap, Montagem de móveis contrast/Hammer, Hidráulica info/Droplets) |

## Working from Figma

1. `figma-discovery` first (it reuses `.figma-cache/` before calling the Figma MCP). For UI that already exists,
   `figma-refactor` next. Then `primevue-component-build`.
2. Follow the Figma frame exactly. Any deviation (spacing, color, component swap, copy) is reported in `lacunas`
   and needs the user's approval; never mark it accepted on your own.
3. Exported images go to `frontend/public/images/<page>/`.

## Build loop and definition of done

- `npm run gates` (ESLint + `vue-tsc` + Vitest) passes. The same command runs in the hooks; never weaken a rule
  or skip a test to make it pass.
- `npm run verify` (`vue-tsc --noEmit` + `check:conventions` + `vite build`) passes; fix every reported line.
- New behavior has a Vitest test next to the component (`<Name>.test.ts`) and, for a user journey, an E2E in
  `e2e/` using `getByRole`/`getByLabel`, never `waitForTimeout`. Run `npm run e2e` explicitly (it is not in the hooks).
- `no backend build` run if a DTO changed.
- Existing composable / class string / `pt` helper reused instead of duplicated.
- Page opened in the running app in **both light and dark themes**.
- Visual validation, when requested, runs through `qa-agent` (`frontend-visual-check`), not the implementer.
- Vault updated (`vault-write`), or the facts handed to the orchestrator.

## Never

- Never introduce a second UI framework (Bootstrap, Bulma) or JS framework (React, Angular).
- Never add a new legacy usage (Bootstrap, Webpixels, PrimeIcons), raise a count in `legacy-baseline.json`, or
  migrate a screen that has no Figma frame in the current task.
- Never paginate client-side.
- Never hardcode colors that bypass the theme.
- Never edit generated output (`frontend/dist`) by hand.
- Never change `vite.config.ts`, `package.json` dependencies, `tsconfig.json`, `.mcp.json` or
  `.vscode/mcp.json` from a component task: that is `frontend-tooling-specialist` scope.
- Never invent an API field or endpoint; the backend contract is `src/api/contract.ts` (provisional) until the OpenAPI exists.
