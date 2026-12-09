---
type: reference
created: 2026-11-21
updated: 2026-11-21
tags:
  - note
  - type/reference
  - area/project
  - component/marketplace-api
---

# Dependencies

Backend packages and tooling. Front-end packages are in `frontend/package.json`.

## Details

| Item | Version | Source |
|---|---|---|
| .NET SDK | 11.0.100 (`rollForward: latestFeature`) | `backend/global.json` |
| Microsoft.AspNetCore.OpenApi | 11.0.0 | `backend/Directory.Packages.props` |
| Npgsql.EntityFrameworkCore.PostgreSQL | 11.0.0 | same |
| Microsoft.EntityFrameworkCore.Design | 11.0.0 | same |
| dotnet-ef (local tool) | 11.0.0 | `backend/.config/dotnet-tools.json` |
| xunit.v3 | 4.0.3 | `backend/Directory.Packages.props` |
| Testcontainers.PostgreSql | 4.17.0 | same |
| Microsoft.AspNetCore.Mvc.Testing | 11.0.0 | same |
| Postgres image | 18.7-alpine | `compose.yaml`, `ApiFixture.cs` |
| openapi-typescript | 7.13.0, run through `npx` with TypeScript 5.9.3 | `frontend/package.json` (`api:types`) |

`openapi-typescript` is not a dev dependency because its peer range is TypeScript 5 and the project uses TypeScript 6.

## Related

- [[Repository-Structure]]
- [[DotNet-11-References]]
