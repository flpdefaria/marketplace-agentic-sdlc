using System.ComponentModel.DataAnnotations;
using System.Runtime.CompilerServices;
using Marketplace.Api.Dados;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Validation;

namespace Marketplace.Api.Propostas;

/// <summary>Marcador das mensagens em <c>MensagensValidacao.resx</c>.</summary>
public sealed class MensagensValidacao;

public sealed record Proposta(
    Guid Id,
    Guid PedidoId,
    decimal Valor,
    string Mensagem,
    string Profissional,
    DateTimeOffset CriadaEm);

[ValidatableType]
public sealed class NovaProposta : IAsyncValidatableObject
{
    [Required(ErrorMessage = "ValorInvalido")]
    [ValorMonetario(ErrorMessage = "ValorInvalido")]
    public decimal Valor { get; init; }

    [Required(ErrorMessage = "MensagemObrigatoria")]
    public string Mensagem { get; init; } = "";

    /// <summary>Sem autenticação, o perfil de demo informa quem envia.</summary>
    public string? Profissional { get; init; }

    internal string MensagemNormalizada => Mensagem.Trim();

    internal string ProfissionalNormalizado => NormalizarProfissional(Profissional);

    internal static string NormalizarProfissional(string? profissional) =>
        string.IsNullOrWhiteSpace(profissional) ? "Profissional" : profissional.Trim();

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext) =>
        throw new InvalidOperationException("NovaProposta só pode ser validada pelo caminho assíncrono.");

    public async IAsyncEnumerable<ValidationResult> ValidateAsync(
        ValidationContext validationContext,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        var http = validationContext.GetRequiredService<IHttpContextAccessor>().HttpContext;
        if (!Guid.TryParse(http?.GetRouteValue("pedidoId") as string, out var pedidoId))
        {
            yield break;
        }

        var db = validationContext.GetRequiredService<MarketplaceDb>();
        var tempo = validationContext.GetRequiredService<TimeProvider>();
        if (await PropostaDuplicada.ExisteAsync(db, pedidoId, this, tempo.GetUtcNow(), cancellationToken))
        {
            var mensagens = validationContext.GetRequiredService<IStringLocalizer<MensagensValidacao>>();
            yield return new ValidationResult(mensagens[PropostaDuplicada.ChaveMensagem], [PropostaDuplicada.Campo]);
        }
    }
}

/// <summary>Positivo, com até 2 casas decimais e dentro de <c>numeric(12,2)</c>. Aceita 1.5.</summary>
[AttributeUsage(AttributeTargets.Property)]
public sealed class ValorMonetarioAttribute : ValidationAttribute
{
    private const decimal Maximo = 9_999_999_999.99m;

    public override bool IsValid(object? value) =>
        value is decimal valor && valor > 0 && valor <= Maximo && decimal.Round(valor, 2) == valor;
}
