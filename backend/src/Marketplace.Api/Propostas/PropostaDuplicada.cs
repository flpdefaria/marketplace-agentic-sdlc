using Marketplace.Api.Dados;
using Microsoft.EntityFrameworkCore;

namespace Marketplace.Api.Propostas;

/// <summary>Proposta idêntica no mesmo pedido em até 10 segundos (duplo clique).</summary>
public static class PropostaDuplicada
{
    public const string Campo = "proposta";
    public const string ChaveMensagem = "PropostaDuplicada";

    private static readonly TimeSpan Janela = TimeSpan.FromSeconds(10);

    public static Task<bool> ExisteAsync(MarketplaceDb db, Guid pedidoId, NovaProposta nova, DateTimeOffset agora, CancellationToken ct)
    {
        var inicio = agora - Janela;
        var mensagem = nova.MensagemNormalizada;
        var profissional = nova.ProfissionalNormalizado;

        return db.Propostas.AsNoTracking().AnyAsync(
            p => p.PedidoId == pedidoId
                && p.CriadaEm >= inicio
                && p.Valor == nova.Valor
                && p.Mensagem == mensagem
                && p.Profissional == profissional,
            ct);
    }
}
