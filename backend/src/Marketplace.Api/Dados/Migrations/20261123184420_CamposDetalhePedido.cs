using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marketplace.Api.Dados.Migrations;

/// <inheritdoc />
public partial class _20261123184420_CamposDetalhePedido : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "Bairro",
            table: "pedidos",
            type: "text",
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "Material",
            table: "pedidos",
            type: "text",
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "PrazoDesejado",
            table: "pedidos",
            type: "text",
            nullable: false,
            defaultValue: "");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "Bairro",
            table: "pedidos");

        migrationBuilder.DropColumn(
            name: "Material",
            table: "pedidos");

        migrationBuilder.DropColumn(
            name: "PrazoDesejado",
            table: "pedidos");
    }
}
