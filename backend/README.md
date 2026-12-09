# Backend do Marketplace

API em .NET 11 com Minimal APIs, EF Core 11 e Postgres 18.

**Quem só mexe no front não precisa do SDK.** A API roda no Docker com `./dev.sh`, na raiz do repositório.

## Instalar o SDK

```sh
./scripts/setup-mac.sh
```

O script coloca o SDK 11 em `~/.dotnet-sdk-11`, sem sudo e sem alterar outras versões do .NET. O `global.json` fixa a
versão. Para usar esse SDK no terminal atual:

```sh
export DOTNET_ROOT="$HOME/.dotnet-sdk-11" PATH="$HOME/.dotnet-sdk-11:$PATH"
```

## Comandos

Rode a partir de `backend/`:

```sh
dotnet build Marketplace.slnx
dotnet test --solution Marketplace.slnx      # precisa do Docker (Testcontainers)
dotnet tool restore
dotnet ef migrations add <Nome> -p src/Marketplace.Api -s src/Marketplace.Api -o Dados/Migrations
./scripts/exportar-openapi.sh                # depois de mudar o contrato
```

Depois de exportar o OpenAPI, atualize os tipos do front com `cd ../frontend && npm run api:types`. Um teste falha se
`openapi.json` divergir da API, e o `./dev.sh --check` falha se os tipos do front divergirem do documento.

## Organização

| Pasta | Conteúdo |
|---|---|
| `src/Marketplace.Api/Pedidos` | Leitura de pedidos, resumo de propostas e o 404 antes do bind |
| `src/Marketplace.Api/Propostas` | Envio e consulta, validação e bloqueio de duplicadas |
| `src/Marketplace.Api/Dados` | `DbContext`, migrations e seed |
| `src/Marketplace.Api/Http` | Corpo malformado em ProblemDetails |
| `tests/Marketplace.Api.Tests` | Testes de integração contra Postgres real |
