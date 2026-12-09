using System.Text.Json;
using System.Text.Json.Serialization;
using Marketplace.Api.Dados;
using Marketplace.Api.Http;
using Marketplace.Api.Pedidos;
using Marketplace.Api.Propostas;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<MarketplaceDb>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Marketplace")));

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddHttpContextAccessor();

// Strict: `valor` só entra como número JSON, e o OpenAPI não vira `number | string`.
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.NumberHandling = JsonNumberHandling.Strict);

builder.Services.AddLocalization();
builder.Services.AddValidation(options =>
    options.LocalizerProvider = (_, factory) => factory.Create(typeof(MensagensValidacao)));

builder.Services.AddProblemDetails(options =>
    options.CustomizeProblemDetails = context =>
    {
        if (context.ProblemDetails is HttpValidationProblemDetails validacao)
        {
            validacao.Title = ErrosHttp.TituloValidacao;

            // O contrato usa os nomes do JSON (`valor`, `mensagem`) como chave de `errors`.
            var erros = validacao.Errors.ToDictionary(e => JsonNamingPolicy.CamelCase.ConvertName(e.Key), e => e.Value);
            validacao.Errors.Clear();
            foreach (var (campo, mensagens) in erros)
            {
                validacao.Errors[campo] = mensagens;
            }
        }
    });
builder.Services.AddExceptionHandler<ErrosHttp>();
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = true);

builder.Services.AddOpenApi(options =>
{
    options.OpenApiVersion = OpenApiSpecVersion.OpenApi3_1;

    // Sem `servers`: o documento versionado não pode depender da porta de quem o gerou.
    options.AddDocumentTransformer((documento, _, _) =>
    {
        documento.Servers?.Clear();
        return Task.CompletedTask;
    });
});

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseRouting();

// Antes do bind e da validação: pedido inexistente é 404 mesmo com corpo inválido.
app.UseMiddleware<ExigePedidoMiddleware>();

app.MapOpenApi();
app.MapGet("/health", [ShortCircuit] () => TypedResults.Ok(new { status = "ok" }))
    .ExcludeFromDescription();

app.MapPedidos();
app.MapPropostas();

if (app.Environment.IsDevelopment())
{
    await using (var scope = app.Services.CreateAsyncScope())
    {
        var db = scope.ServiceProvider.GetRequiredService<MarketplaceDb>();
        await db.Database.MigrateAsync();
        if (!await db.Pedidos.AnyAsync())
        {
            await Seed.AplicarAsync(db, TimeProvider.System.GetUtcNow());
        }
    }

    app.MapPost("/reset", async (MarketplaceDb db, TimeProvider tempo, CancellationToken ct) =>
    {
        await Seed.AplicarAsync(db, tempo.GetUtcNow(), ct);
        return TypedResults.NoContent();
    }).ExcludeFromDescription();
}

await app.RunAsync();
