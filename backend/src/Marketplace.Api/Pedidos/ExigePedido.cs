using Marketplace.Api.Dados;
using Microsoft.EntityFrameworkCore;

namespace Marketplace.Api.Pedidos;

/// <summary>Marca rotas com `{pedidoId}`: o pedido precisa existir antes do bind e da validação.</summary>
public sealed class ExigePedido;

public sealed class ExigePedidoMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context, MarketplaceDb db)
    {
        if (context.GetEndpoint()?.Metadata.GetMetadata<ExigePedido>() is not null)
        {
            var existe = Guid.TryParse(context.GetRouteValue("pedidoId") as string, out var pedidoId)
                && await db.Pedidos.AnyAsync(p => p.Id == pedidoId, context.RequestAborted);

            if (!existe)
            {
                await TypedResults.Problem(title: "Pedido não encontrado.", statusCode: StatusCodes.Status404NotFound)
                    .ExecuteAsync(context);
                return;
            }
        }

        await next(context);
    }
}
