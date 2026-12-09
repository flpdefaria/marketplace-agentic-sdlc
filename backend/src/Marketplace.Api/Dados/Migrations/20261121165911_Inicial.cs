using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marketplace.Api.Dados.Migrations;

/// <inheritdoc />
public partial class _20261121165911_Inicial : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "pedidos",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Titulo = table.Column<string>(type: "text", nullable: false),
                Descricao = table.Column<string>(type: "text", nullable: false),
                Categoria = table.Column<string>(type: "text", nullable: false),
                Cidade = table.Column<string>(type: "text", nullable: false),
                Cliente = table.Column<string>(type: "text", nullable: false),
                CriadoEm = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                Urgente = table.Column<bool>(type: "boolean", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_pedidos", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "propostas",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                PedidoId = table.Column<Guid>(type: "uuid", nullable: false),
                Valor = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                Mensagem = table.Column<string>(type: "text", nullable: false),
                Profissional = table.Column<string>(type: "text", nullable: false),
                CriadaEm = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                Vista = table.Column<bool>(type: "boolean", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_propostas", x => x.Id);
                table.CheckConstraint("ck_propostas_valor_positivo", "\"Valor\" > 0");
                table.ForeignKey(
                    name: "FK_propostas_pedidos_PedidoId",
                    column: x => x.PedidoId,
                    principalTable: "pedidos",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_propostas_PedidoId_CriadaEm",
            table: "propostas",
            columns: new[] { "PedidoId", "CriadaEm" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "propostas");

        migrationBuilder.DropTable(
            name: "pedidos");
    }
}
