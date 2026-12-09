---
name: legacy-ui-migration
description: "Gradual, screen-by-screen removal of Bootstrap, Webpixels and PrimeIcons from Marketplace while each screen is refactored to its Figma frame. Inventories the legacy usages inside the screen's scope, maps them to PrimeVue + Tailwind tokens + Lucide, keeps unmigrated screens working, lowers the legacy baseline, and says when a library can finally be uninstalled. Use when: a Figma refactor targets a screen that still has Bootstrap classes or JS (data-bs-*), Webpixels classes, PrimeIcons (pi pi-*), or when asking how far the legacy migration is."
argument-hint: "The screen being refactored (files or route) and its figma-refactor plan"
---

# Legacy UI migration (Bootstrap, Webpixels, PrimeIcons)

The project still ships one or more legacy UI libraries. They leave **one screen at a time**, only when that screen
is refactored from a Figma link. There is never a project-wide sweep: a screen without a Figma frame keeps its
legacy markup untouched, even if replacing it looks easy.

Facts about this project's legacy setup (which libraries, where they load, coexistence layer, shared legacy pieces)
live in `.github/instructions/frontend.instructions.md`, section **Legacy UI migration**. The class/icon mapping
lives in [references/mapping.md](references/mapping.md).

## Where it runs in the flow

```
figma-discovery → figma-refactor ──(+ legacy inventory, this skill step 1-2)──► primevue-component-build
                                                                                 (this skill step 3-4 apply)
                → npm run verify + strict check on the screen + legacy:baseline (step 5) → delivery summary
```

`figma-refactor` calls step 1–2 when the target files have legacy hits; `primevue-component-build` applies steps 3–4
while implementing. This skill never fetches Figma and never changes tooling.

## 1. Inventory the screen's scope

The **screen scope** is the files the `figma-refactor` plan touches for this Figma frame: the page, its dialogs and
the children that only it uses. Run, in `frontend`:

```bash
npm run legacy:report -- <files of the screen scope>
```

Every hit is listed by library, file and line. Classify each file:

| File kind | What to do |
|---|---|
| Used only by this screen | Migrate fully. Target: zero legacy hits. |
| Shared (layout, menu, a `common/` component) and **covered by this Figma frame** | Migrate only if the change is safe for every consumer (check them). Otherwise create the new version next to it, use it in this screen, and leave the old one for the screens not migrated yet. |
| Shared and **not** in the Figma frame | Do not touch. List it under `legado.restante` with the reason. |
| Global entry point (`main.ts`, `style.css`, `_Layout.cshtml`, `<link>`/`<script>`) | Never in a screen task. Removing an entry point belongs to step 6. |

## 2. Add the legacy deltas to the plan

Each legacy usage becomes a row in the `figma-refactor` table with the action `replace`, the legacy usage, and the
target from Figma. **Figma decides the result, not the mapping table.** The mapping only tells you which stack
piece produces what Figma shows (e.g. Figma shows a dialog → PrimeVue `Dialog` with the project's dialog `pt`, not
a Bootstrap modal restyled with Tailwind). When Figma shows something the legacy screen does not have, or drops
something it has, it is a normal design delta, not a migration decision.

Behavior hidden in legacy markup must be inventoried too, because it disappears with the library:

- Bootstrap JS: `data-bs-toggle`, `data-bs-target`, `data-bs-dismiss`, `new bootstrap.Modal(...)`, collapse,
  tooltip, popover, dropdown → becomes Vue state + PrimeVue (`Dialog`, `Popover`, `Menu`, `Tooltip` directive,
  `Accordion`...). Record each one as a behavior to preserve.
- Bootstrap form validation classes (`is-invalid`, `invalid-feedback`, `was-validated`) → PrimeVue `invalid` prop +
  `Message` / the project's form pattern.
- Grid and responsive classes (`col-md-6`, `d-lg-none`) → Tailwind breakpoints; widths from `mobile-responsive`.
- Icons that carry meaning (status, sort direction, toggles) → the Lucide icon Figma uses, with the same
  accessible label.

## 3. Replace inside the scope

- Bootstrap and Webpixels classes → PrimeVue components and `pt`, Tailwind utilities, design tokens and the shared
  class strings. Never recreate Bootstrap with Tailwind (`.btn` → `@apply ...`) or keep a legacy class "just in
  case".
- PrimeIcons → `@lucide/vue` components, through the `#icon` / `#itemicon` slot or `InputIcon` in PrimeVue
  (never the string `icon` prop). PrimeVue 4 renders its own internal icons as SVG, so it never needs PrimeIcons.
- Hardcoded colors from Webpixels/Bootstrap utilities (`text-muted`, `bg-surface-secondary`, `text-heading`) →
  the Figma variable through the token table. These were light-only; check dark.
- Remove the screen's own legacy CSS (scoped styles, a page `.scss`) once nothing in the scope uses it.

## 4. Live next to the legacy CSS while it is still loaded

Until step 6, Bootstrap/Webpixels CSS is still on the page and can leak into migrated screens:

- **Reboot/base styles** (`body`, `h1–h6` margins, `label`, `button`, `a`, `table`) change PrimeVue and Tailwind
  output. Compare with the Figma frame, not with your expectation of PrimeVue's defaults.
- **Class name collisions:** Bootstrap and Tailwind share some names with different meanings (`collapse`,
  `container`, `invisible`, `visible`, `table`, `row`...). In a migrated screen use the Tailwind/PrimeVue form only
  and check the computed result.
- **Cascade layers:** if the legacy CSS is unlayered it beats Tailwind's layered utilities regardless of
  specificity. The fix is global (import the legacy CSS into a low `@layer`), so it is a `lacunas` item for
  `frontend-tooling-specialist`, never a per-screen `!important` sprinkle.
- The QA harness (`visual/app-setup.ts`) loads the same global CSS as production. Do not edit it: report the
  mismatch in `lacunas` if captures differ from the running app.

## 5. Validate and lower the baseline

In `frontend`:

```bash
npm run verify                                                    # whole app, baseline tolerated
node scripts/check-conventions.mjs --strict <screen-only files>   # migrated files must be at zero
npm run legacy:baseline                                           # lower the counts (refuses any increase)
npm run legacy:report                                             # progress per library
```

Commit `legacy-baseline.json` with the screen. Never raise a baseline count, never run `--init` again, and never add
a file to the baseline to make `verify` pass: a new legacy usage is a defect to fix.

Add to the delivery summary:

- `legado.removido`: per library, the usages removed in this screen (from the report before and after).
- `legado.restante`: legacy hits still in the touched files, each with the reason (shared with an unmigrated
  screen, outside the Figma frame, waiting for a decision).
- `legado.progresso`: the `legacy:report` totals per library and any library now **READY TO REMOVE**.

## 6. Retire a library (only when the report says so)

When `npm run legacy:report` shows a library with **0 usages** (`READY TO REMOVE`), retiring it is a separate
tooling task for `frontend-tooling-specialist`, never part of a screen change:

1. Remove the entry points the report lists (imports in `main.ts`/`style.css`, `<link>`/`<script>` in the host
   page, the cascade-layer wrapper) and the packages (`bootstrap`, `@popperjs/core`, `bootstrap-icons`,
   `@webpixels/css`, `primeicons`).
2. `npm run verify` and a full QA pass on a few already migrated screens (base styles change when Reboot leaves).
3. `qa-agent` removes the library from `visual/app-setup.ts`.
4. `npm run legacy:baseline`. When the report is zero for all libraries and there is no other debt, delete
   `legacy-baseline.json`: from then on every rule is strict again.
5. Record the removal in the vault (`Dependencies` note) and update the **Legacy UI migration** section of
   `frontend.instructions.md`.
