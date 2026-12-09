---
name: e2e-playwright
description: "Versioned Playwright Test E2E for the Marketplace journeys (frontend/e2e), plus diagnosis from its report. Use when: writing an E2E from acceptance criteria, reproducing a reported bug as a red E2E, running the E2E suite, or finding the cause of an E2E failure from the JSON report and trace. Not for visual comparison with Figma (that is qa-agent / frontend-visual-check)."
argument-hint: "Acceptance criteria or bug report; or 'diagnose' after a failed run"
---

# E2E with Playwright Test

The E2E is the **evidence**: a versioned test that runs the real journey and becomes a barrier. Two branches:
**write** (criteria or a bug report → a spec, run it) and **diagnose** (a failed run → cause, backed by the report).
Every claim you make about a run quotes that run's evidence.

Setup already in place (read it, do not restate it): `frontend/playwright.e2e.config.ts` (reporters, trace on,
mock server by default), `frontend/e2e/fixtures.ts` (data reset before every test, `usarPerfil`), and
`frontend/e2e/pedidos.spec.ts` as the style reference.

## Write

1. One `test` per acceptance criterion, in `frontend/e2e/<journey>.spec.ts`. Import `test`, `expect` and
   `usarPerfil` from `./fixtures`; the reset runs on its own. Seed ids come from `frontend/mock-api/data.ts`.
2. Locate by what the user sees: `getByRole` (with `name`), `getByLabel` for form fields, `getByText` for copy.
   Scope inside a region or list (`getByRole('region', { name })`) before asserting.
3. Wait with web-first assertions (`await expect(locator).toBeVisible()`, `toHaveText`, `toHaveCount`); they retry
   until the UI settles. When the criterion is about what was sent to the API, capture the request with
   `page.waitForRequest` and assert on `postDataJSON()`.
4. Assert the outcome the user expects, written from the criterion (e.g. `R$ 1.500,00` in the list), so a bug
   turns the test **red** instead of being encoded as expected.
5. Run it (next section). A bug reproduction is done when it is red for the reported reason; a criterion is done
   when it is green.

## Run

From `frontend`:

| Target | Command |
|---|---|
| Mock API (default, starts its own server on 5190) | `npm run e2e -- [spec or -g "<title>"]` |
| Real API (app and API up via `./dev.sh`) | `E2E_BASE_URL=http://localhost:5173 npm run e2e -- [...]` |
| HTML report for the audience | `npm run e2e:report` |
| Trace viewer for one test | `npx playwright show-trace <trace.zip>` |

Keep the configured reporters: a `--reporter` flag replaces them and leaves `results.json` from the previous run.
Outputs: `e2e-results/html/`, `e2e-results/results.json`, traces in `e2e-results/artifacts/<test>/trace.zip`.

## Diagnose

Read the evidence in this order before proposing a cause:

1. `.github/skills/e2e-playwright/falhas.sh`: totals and, per failing test, `file:line`, the assertion error
   (expected × received) and the trace path.
2. `.github/skills/e2e-playwright/requisicoes.sh <trace.zip> [url-filter]`: every write request in the trace
   with method, URL, response status and the body the page sent. This is where a wrong payload shows up.
3. The screenshot next to the trace, when the error is about what was on screen.

Then state the cause as a chain: what the user typed → what the request carried (quote the body) → what the API
answered → what the assertion saw. Point to the code that produced the request and fix there. Rerun the same test
and quote the new `falhas.sh` totals.
