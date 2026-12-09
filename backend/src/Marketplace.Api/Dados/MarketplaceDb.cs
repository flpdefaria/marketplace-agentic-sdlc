using Microsoft.EntityFrameworkCore;

namespace Marketplace.Api.Dados;

public sealed class PedidoEntity
{
    public Guid Id { get; set; }
    public required string Titulo { get; set; }
    public required string Descricao { get; set; }
    public required string Categoria { get; set; }
    public required string Cidade { get; set; }
    public required string Bairro { get; set; }
    public required string PrazoDesejado { get; set; }
    public required string Material { get; set; }
    public required string Cliente { get; set; }
    public DateTimeOffset CriadoEm { get; set; }
    public bool Urgente { get; set; }
    public List<PropostaEntity> Propostas { get; } = [];
}

public sealed class PropostaEntity
{
    public Guid Id { get; set; }
    public Guid PedidoId { get; set; }
    public decimal Valor { get; set; }
    public required string Mensagem { get; set; }
    public required string Profissional { get; set; }
    public DateTimeOffset CriadaEm { get; set; }

    /// <summary>Falsa enquanto o cliente não viu a proposta (tag "Nova proposta").</summary>
    public bool Vista { get; set; }
}

public sealed class MarketplaceDb(DbContextOptions<MarketplaceDb> options) : DbContext(options)
{
    public DbSet<PedidoEntity> Pedidos => Set<PedidoEntity>();
    public DbSet<PropostaEntity> Propostas => Set<PropostaEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<PedidoEntity>(pedido =>
        {
            pedido.ToTable("pedidos");
            pedido.HasMany(p => p.Propostas)
                .WithOne()
                .HasForeignKey(p => p.PedidoId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PropostaEntity>(proposta =>
        {
            proposta.ToTable("propostas", t => t.HasCheckConstraint("ck_propostas_valor_positivo", "\"Valor\" > 0"));
            proposta.Property(p => p.Valor).HasPrecision(12, 2);
            proposta.HasIndex(p => new { p.PedidoId, p.CriadaEm });
        });
    }
}
