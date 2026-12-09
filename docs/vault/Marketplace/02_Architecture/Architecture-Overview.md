---
type: overview
created: 2026-11-21
updated: 2026-11-21
tags:
  - note
  - type/overview
  - area/architecture
  - component/marketplace-api
---

# Architecture Overview

The front calls `/api/*`; the Vite proxy strips the prefix and forwards to the API on port 5080, which uses Postgres.

## Details

- **Shape:** one project, `Marketplace.Api`, organized by feature (`Pedidos/`, `Propostas/`), with no separate layers.
- **Composition root:** `backend/src/Marketplace.Api/Program.cs`.
- **404 before binding:** `ExigePedidoMiddleware` (`Pedidos/ExigePedido.cs`) runs after routing, so an unknown order is
  `404` even with an invalid body.
- **Validation:** `AddValidation` runs data annotations and `IAsyncValidatableObject` on `NovaProposta`, with messages
  from `Propostas/MensagensValidacao.resx`.
- **Concurrency:** the duplicate check runs again in the handler, inside a transaction with
  `pg_advisory_xact_lock` per order, because validation alone lets simultaneous requests through.
- **Errors:** ProblemDetails. `Program.cs` converts `errors` keys to the JSON names, and `Http/ErrosHttp.cs` turns a
  malformed body into a `400`.
- **Contract:** `backend/openapi.json` (OpenAPI 3.1, strict numbers) generates `frontend/src/api/schema.d.ts`.
- **Data lifetime:** Postgres runs on `tmpfs`, migrations and seed run at startup only in Development.

## Related

- [[Domain-Overview]]
- [[Repository-Structure]]
- [[Run-And-Validate]]
