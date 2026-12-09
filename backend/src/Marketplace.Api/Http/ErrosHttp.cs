using System.Text.Json;
using Microsoft.AspNetCore.Diagnostics;

namespace Marketplace.Api.Http;

/// <summary>Transforma corpo malformado (JSON inválido, `valor` como texto) em 400 por campo.</summary>
public sealed class ErrosHttp : IExceptionHandler
{
    public const string TituloValidacao = "Um ou mais campos são inválidos.";

    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        if (exception is not BadHttpRequestException erro)
        {
            return false;
        }

        var campo = (erro.InnerException as JsonException)?.Path is { Length: > 2 } caminho && caminho.StartsWith("$.", StringComparison.Ordinal)
            ? caminho[2..]
            : "corpo";

        var mensagem = campo == "valor" ? "O valor deve ser um número." : "O corpo da requisição é inválido.";
        await TypedResults
            .ValidationProblem(new Dictionary<string, string[]> { [campo] = [mensagem] }, title: TituloValidacao)
            .ExecuteAsync(context);
        return true;
    }
}
