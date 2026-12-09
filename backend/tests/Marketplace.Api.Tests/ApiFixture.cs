using Marketplace.Api.Dados;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Testcontainers.PostgreSql;

namespace Marketplace.Api.Tests;

public sealed class ApiFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:18.7-alpine").Build();
    private WebApplicationFactory<Program>? _factory;

    public HttpClient Client { get; private set; } = null!;

    public async ValueTask InitializeAsync()
    {
        await _postgres.StartAsync();
        _factory = new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
        {
            host.UseEnvironment("Development");
            host.UseSetting("ConnectionStrings:Marketplace", _postgres.GetConnectionString());
        });
        Client = _factory.CreateClient();
    }

    public async Task ResetAsync()
    {
        var resposta = await Client.PostAsync("/reset", null, TestContext.Current.CancellationToken);
        resposta.EnsureSuccessStatusCode();
    }

    public async ValueTask DisposeAsync()
    {
        Client?.Dispose();
        if (_factory is not null)
        {
            await _factory.DisposeAsync();
        }

        await _postgres.DisposeAsync();
    }
}

[CollectionDefinition(Nome)]
public sealed class ApiCollection : ICollectionFixture<ApiFixture>
{
    public const string Nome = "api";
}

public static class Ids
{
    public static readonly Guid Pintura = Seed.Pintura;
    public static readonly Guid Chuveiro = Seed.Chuveiro;
    public static readonly Guid GuardaRoupa = Seed.GuardaRoupa;
    public static readonly Guid Vazamento = Seed.Vazamento;
}
