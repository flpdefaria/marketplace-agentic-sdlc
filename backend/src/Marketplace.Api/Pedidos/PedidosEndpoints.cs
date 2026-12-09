using Marketplace.Api.Dados;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Marketplace.Api.Pedidos;

public sealed record Pedido(
    Guid Id,
    string Titulo,
    string Descricao,
    string Categoria,
    string Cidade,
    string Bairro,
    string PrazoDesejado,
    string Material,
    string Cliente,
    DateTimeOffset CriadoEm,
    bool Urgente,
    ResumoPropostas Propostas);

public sealed record ResumoPropostas(
    int Total,
    decimal? MenorValor,
    IReadOnlyList<string> Profissionais,
    int Novas,
    int RecebidasHoje)
{
    private static readonly TimeZoneInfo SaoPaulo = TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");

    public static ResumoPropostas De(IReadOnlyCollection<PropostaEntity> propostas, DateTimeOffset agora)
    {
        var hoje = Dia(agora);
        return new ResumoPropostas(
            propostas.Count,
            propostas.Count == 0 ? null : propostas.Min(p => p.Valor),
            [.. propostas.OrderByDescending(p => p.CriadaEm).ThenByDescending(p => p.Id).Take(3).Select(p => p.Profissional)],
            propostas.Count(p => !p.Vista),
            propostas.Count(p => Dia(p.CriadaEm) == hoje));
    }

    private static DateOnly Dia(DateTimeOffset instante) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(instante, SaoPaulo).DateTime);
}

public static class PedidosEndpoints
{
    public static void MapPedidos(this IEndpointRouteBuilder app)
    {
        var pedidos = app.MapGroup("/pedidos").WithTags("Pedidos");

        pedidos.MapGet("/", Listar).WithName("ListarPedidos");
        pedidos.MapGet("/{pedidoId}", Obter)
            .WithName("ObterPedido")
            .WithMetadata(new ExigePedido())
            .ProducesProblem(StatusCodes.Status404NotFound);
    }

    private static async Task<Ok<List<Pedido>>> Listar(MarketplaceDb db, TimeProvider tempo, CancellationToken ct)
    {
        var agora = tempo.GetUtcNow();
        var pedidos = await db.Pedidos.AsNoTracking()
            .Include(p => p.Propostas)
            .OrderBy(p => p.CriadoEm)
            .ThenBy(p => p.Id)
            .ToListAsync(ct);

        return TypedResults.Ok(pedidos.Select(p => ParaContrato(p, agora)).ToList());
    }

    private static async Task<Ok<Pedido>> Obter(Guid pedidoId, MarketplaceDb db, TimeProvider tempo, CancellationToken ct)
    {
        var pedido = await db.Pedidos.AsNoTracking()
            .Include(p => p.Propostas)
            .SingleAsync(p => p.Id == pedidoId, ct);

        return TypedResults.Ok(ParaContrato(pedido, tempo.GetUtcNow()));
    }

    private static Pedido ParaContrato(PedidoEntity p, DateTimeOffset agora) =>
        new(
            p.Id,
            p.Titulo,
            p.Descricao,
            p.Categoria,
            p.Cidade,
            p.Bairro,
            p.PrazoDesejado,
            p.Material,
            p.Cliente,
            p.CriadoEm,
            p.Urgente,
            ResumoPropostas.De(p.Propostas, agora));
}
