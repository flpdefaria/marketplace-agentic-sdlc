using Marketplace.Api.Dados;
using Marketplace.Api.Http;
using Marketplace.Api.Pedidos;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;

namespace Marketplace.Api.Propostas;

public static class PropostasEndpoints
{
    public static void MapPropostas(this IEndpointRouteBuilder app)
    {
        var propostas = app.MapGroup("/pedidos/{pedidoId}/propostas")
            .WithTags("Propostas")
            .WithMetadata(new ExigePedido())
            .ProducesProblem(StatusCodes.Status404NotFound);

        propostas.MapGet("/", Listar).WithName("ListarPropostas");
        propostas.MapPost("/", Criar).WithName("EnviarProposta");
    }

    private static async Task<Ok<List<Proposta>>> Listar(
        Guid pedidoId,
        MarketplaceDb db,
        CancellationToken ct,
        [FromQuery] string? profissional = null)
    {
        var consulta = db.Propostas.AsNoTracking().Where(p => p.PedidoId == pedidoId);
        if (profissional is not null)
        {
            var nome = NovaProposta.NormalizarProfissional(profissional);
            consulta = consulta.Where(p => p.Profissional == nome);
        }

        var propostas = await consulta
            .OrderBy(p => p.CriadaEm)
            .ThenBy(p => p.Id)
            .Select(p => new Proposta(p.Id, p.PedidoId, p.Valor, p.Mensagem, p.Profissional, p.CriadaEm))
            .ToListAsync(ct);

        return TypedResults.Ok(propostas);
    }

    private static async Task<Results<Created<Proposta>, ValidationProblem>> Criar(
        Guid pedidoId,
        NovaProposta nova,
        MarketplaceDb db,
        TimeProvider tempo,
        IStringLocalizer<MensagensValidacao> mensagens,
        CancellationToken ct)
    {
        await using var transacao = await db.Database.BeginTransactionAsync(ct);

        // A validação roda fora da transação: dois POSTs simultâneos passariam juntos por ela.
        await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock(hashtextextended({pedidoId.ToString()}, 0))", ct);

        var agora = tempo.GetUtcNow();
        if (await PropostaDuplicada.ExisteAsync(db, pedidoId, nova, agora, ct))
        {
            return TypedResults.ValidationProblem(
                new Dictionary<string, string[]> { [PropostaDuplicada.Campo] = [mensagens[PropostaDuplicada.ChaveMensagem]] },
                title: ErrosHttp.TituloValidacao);
        }

        var entidade = new PropostaEntity
        {
            Id = Guid.CreateVersion7(agora),
            PedidoId = pedidoId,
            Valor = nova.Valor,
            Mensagem = nova.MensagemNormalizada,
            Profissional = nova.ProfissionalNormalizado,
            CriadaEm = agora,
        };
        db.Propostas.Add(entidade);
        await db.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);

        return TypedResults.Created(
            (string?)null,
            new Proposta(entidade.Id, entidade.PedidoId, entidade.Valor, entidade.Mensagem, entidade.Profissional, entidade.CriadaEm));
    }
}
