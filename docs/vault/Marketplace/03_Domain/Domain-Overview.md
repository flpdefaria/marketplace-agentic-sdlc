---
type: overview
created: 2026-11-21
updated: 2026-11-23
tags:
  - note
  - type/overview
  - area/domain
  - component/marketplace-api
---

# Domain Overview

A client publishes a `Pedido`; a professional sends a `Proposta` with a value and a message.

## Details

Entities are in `backend/src/Marketplace.Api/Dados/MarketplaceDb.cs`.

| Rule | Source |
|---|---|
| `valor` is positive, has at most 2 decimals and fits `numeric(12,2)`; `1.5` is valid | `Propostas/NovaProposta.cs` |
| `mensagem` is required and trimmed | `Propostas/NovaProposta.cs` |
| Same order, professional, value and message within 10 seconds is rejected | `Propostas/PropostaDuplicada.cs` |
| The order summary has total, lowest value, up to 3 recent professionals, unseen count and received today | `Pedidos/PedidosEndpoints.cs` |
| "Today" uses the `America/Sao_Paulo` time zone | `Pedidos/PedidosEndpoints.cs` |
| Ids are GUID v7; seed ids are fixed and match the mock | `Dados/Seed.cs`, `frontend/mock-api/data.ts` |
| An order has display-only strings `bairro`, `prazoDesejado` and `material`; `cidade` stays as "São Paulo, SP" | `Dados/MarketplaceDb.cs`, `Pedidos/PedidosEndpoints.cs` |
| `GET /pedidos/{id}/propostas?profissional=` returns only that professional's proposals, comparing the trimmed name, in `CriadaEm, Id` order; without the parameter it returns all | `Propostas/PropostasEndpoints.cs` |

There is no endpoint to mark a proposal as seen.

## Related

- [[Architecture-Overview]]
