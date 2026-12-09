using Microsoft.EntityFrameworkCore;

namespace Marketplace.Api.Dados;

/// <summary>
/// Dados fictícios da jornada-base, iguais aos de <c>frontend/mock-api/data.ts</c>.
/// Os GUIDs v7 são fixos para as URLs não mudarem entre resets.
/// </summary>
public static class Seed
{
    public static readonly Guid Pintura = Guid.Parse("019bb29d-1e40-7000-8000-000000000001");
    public static readonly Guid Chuveiro = Guid.Parse("019bb69e-8240-7000-8000-000000000002");
    public static readonly Guid GuardaRoupa = Guid.Parse("019bbdd3-4be0-7000-8000-000000000003");
    public static readonly Guid Vazamento = Guid.Parse("019bc0ab-2400-7000-8000-000000000004");

    private static readonly Guid PropostaNova = Guid.Parse("019bc0e2-1280-7000-8000-000000000104");

    public static async Task AplicarAsync(MarketplaceDb db, DateTimeOffset agora, CancellationToken ct = default)
    {
        await using var transacao = await db.Database.BeginTransactionAsync(ct);
        await db.Propostas.ExecuteDeleteAsync(ct);
        await db.Pedidos.ExecuteDeleteAsync(ct);
        db.ChangeTracker.Clear();

        db.Pedidos.AddRange(Pedidos());
        db.Propostas.AddRange(Propostas(agora));
        await db.SaveChangesAsync(ct);
        await transacao.CommitAsync(ct);
        db.ChangeTracker.Clear();
    }

    private static IEnumerable<PedidoEntity> Pedidos() =>
    [
        new()
        {
            Id = Pintura,
            Titulo = "Pintura de apartamento de dois quartos",
            Descricao = "Paredes e teto da sala e dos dois quartos, cerca de 60 m². Tinta por conta da cliente.",
            Categoria = "Pintura",
            Cidade = "São Paulo, SP",
            Bairro = "Vila Mariana",
            PrazoDesejado = "Nesta semana",
            Material = "Tinta por conta da cliente",
            Cliente = "Ana Ribeiro",
            CriadoEm = Utc("2026-01-12T14:30:00Z"),
        },
        new()
        {
            Id = Chuveiro,
            Titulo = "Instalação de chuveiro elétrico",
            Descricao = "Troca do chuveiro antigo por um modelo 220 V já comprado. Precisa conferir a fiação.",
            Categoria = "Elétrica",
            Cidade = "Campinas, SP",
            Bairro = "Cambuí",
            PrazoDesejado = "O quanto antes",
            Material = "Chuveiro já comprado pelo cliente",
            Cliente = "Bruno Carvalho",
            CriadoEm = Utc("2026-01-13T09:10:00Z"),
        },
        new()
        {
            Id = GuardaRoupa,
            Titulo = "Montagem de guarda-roupa de seis portas",
            Descricao = "Móvel novo na caixa, com manual. Apartamento no terceiro andar, com elevador.",
            Categoria = "Montagem de móveis",
            Cidade = "Belo Horizonte, MG",
            Bairro = "Savassi",
            PrazoDesejado = "Nesta semana",
            Material = "Móvel já entregue, na caixa",
            Cliente = "Carla Mendes",
            CriadoEm = Utc("2026-01-14T18:45:00Z"),
        },
        new()
        {
            Id = Vazamento,
            Titulo = "Conserto de vazamento na pia da cozinha",
            Descricao = "Vazamento no sifão e no registro embaixo da pia. Água pingando há uma semana.",
            Categoria = "Hidráulica",
            Cidade = "Curitiba, PR",
            Bairro = "Batel",
            PrazoDesejado = "O quanto antes",
            Material = "Profissional traz as peças",
            Cliente = "Diego Nunes",
            CriadoEm = Utc("2026-01-15T08:00:00Z"),
            Urgente = true,
        },
    ];

    private static IEnumerable<PropostaEntity> Propostas(DateTimeOffset agora)
    {
        DateTimeOffset Hoje(int segundos) => agora.ToUniversalTime().AddSeconds(-segundos);

        PropostaEntity P(string id, Guid pedido, decimal valor, string profissional, DateTimeOffset criadaEm, string mensagem)
        {
            var guid = Guid.Parse(id);
            return new PropostaEntity
            {
                Id = guid,
                PedidoId = pedido,
                Valor = valor,
                Profissional = profissional,
                CriadaEm = criadaEm,
                Mensagem = mensagem,
                Vista = guid != PropostaNova,
            };
        }

        return
        [
            P("019bb2ef-8400-7000-8000-000000000101", Pintura, 1850m, "Eduardo Lima", Utc("2026-01-12T16:00:00Z"), "Faço em três dias, com proteção dos móveis e limpeza no fim."),
            P("019bb715-8700-7000-8000-000000000102", Pintura, 2100m, "Fernanda Alves", Utc("2026-01-13T11:20:00Z"), "Incluo massa corrida nas paredes com fissuras."),
            P("019bbbe4-e960-7000-8000-000000000103", Pintura, 2400m, "Gustavo Rocha", Utc("2026-01-14T09:45:00Z"), "Duas demãos em tudo, com garantia de seis meses."),
            P("019bc0e2-1280-7000-8000-000000000104", Chuveiro, 220m, "Helena Prado", Hoje(3), "Confiro a fiação e o disjuntor antes de instalar."),
            P("019bc119-0100-7000-8000-000000000105", Vazamento, 150m, "Igor Santos", Utc("2026-01-15T10:00:00Z"), "Troco o sifão e reviso o registro no mesmo dia."),
            P("019bc1a2-5540-7000-8000-000000000106", Vazamento, 180m, "Juliana Costa", Utc("2026-01-15T12:30:00Z"), "Atendo amanhã cedo, peças inclusas."),
            P("019bc234-d140-7000-8000-000000000107", Vazamento, 200m, "Kleber Dias", Utc("2026-01-15T15:10:00Z"), "Faço o conserto e testo a vedação."),
            P("019bc262-9800-7000-8000-000000000108", Vazamento, 230m, "Larissa Moura", Hoje(2), "Posso ir hoje à tarde."),
            P("019bc299-8680-7000-8000-000000000109", Vazamento, 260m, "Marcos Teixeira", Hoje(1), "Serviço com garantia de 90 dias."),
        ];
    }

    private static DateTimeOffset Utc(string iso) => DateTimeOffset.Parse(iso, System.Globalization.CultureInfo.InvariantCulture).ToUniversalTime();
}
