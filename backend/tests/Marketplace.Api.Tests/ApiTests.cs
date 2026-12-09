using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;

namespace Marketplace.Api.Tests;

[Collection(ApiCollection.Nome)]
public sealed class ApiTests(ApiFixture api) : IAsyncLifetime
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;
    private HttpClient Client => api.Client;

    public async ValueTask InitializeAsync() => await api.ResetAsync();
    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    private static string Rota(Guid pedido) => $"/pedidos/{pedido}/propostas";

    private Task<HttpResponseMessage> PostJson(Guid pedido, string json) =>
        Client.PostAsync(Rota(pedido), new StringContent(json, Encoding.UTF8, "application/json"), Ct);

    private static async Task<JsonElement> Json(HttpResponseMessage resposta) =>
        (await resposta.Content.ReadFromJsonAsync<JsonElement>(Ct));

    [Fact]
    public async Task Lista_os_quatro_pedidos_com_resumo_do_seed()
    {
        var pedidos = await Json(await Client.GetAsync("/pedidos", Ct));

        Assert.Equal(4, pedidos.GetArrayLength());
        var resumos = pedidos.EnumerateArray().Select(p => p.GetProperty("propostas")).ToList();
        Assert.Equal([3, 1, 0, 5], resumos.Select(r => r.GetProperty("total").GetInt32()));
        Assert.Equal(3, resumos.Sum(r => r.GetProperty("recebidasHoje").GetInt32()));
        Assert.Equal(1, resumos.Sum(r => r.GetProperty("novas").GetInt32()));
        Assert.Equal(JsonValueKind.Null, resumos[2].GetProperty("menorValor").ValueKind);
        Assert.Equal(1850m, resumos[0].GetProperty("menorValor").GetDecimal());
        Assert.Equal(3, resumos[3].GetProperty("profissionais").GetArrayLength());
        Assert.Equal("Marcos Teixeira", resumos[3].GetProperty("profissionais")[0].GetString());
    }

    [Fact]
    public async Task Obtem_um_pedido()
    {
        var pedido = await Json(await Client.GetAsync($"/pedidos/{Ids.Chuveiro}", Ct));

        Assert.Equal("Bruno Carvalho", pedido.GetProperty("cliente").GetString());
    }

    [Fact]
    public async Task Pedido_traz_bairro_prazo_e_material()
    {
        var pedido = await Json(await Client.GetAsync($"/pedidos/{Ids.Chuveiro}", Ct));

        Assert.Equal("Campinas, SP", pedido.GetProperty("cidade").GetString());
        Assert.Equal("Cambuí", pedido.GetProperty("bairro").GetString());
        Assert.Equal("O quanto antes", pedido.GetProperty("prazoDesejado").GetString());
        Assert.Equal("Chuveiro já comprado pelo cliente", pedido.GetProperty("material").GetString());
    }

    [Fact]
    public async Task Lista_de_pedidos_traz_os_campos_novos()
    {
        var pedidos = await Json(await Client.GetAsync("/pedidos", Ct));

        Assert.Equal(
            ["Vila Mariana", "Cambuí", "Savassi", "Batel"],
            pedidos.EnumerateArray().Select(p => p.GetProperty("bairro").GetString()));
        Assert.All(pedidos.EnumerateArray(), p =>
        {
            Assert.False(string.IsNullOrWhiteSpace(p.GetProperty("prazoDesejado").GetString()));
            Assert.False(string.IsNullOrWhiteSpace(p.GetProperty("material").GetString()));
        });
    }

    [Theory]
    [InlineData("Eduardo%20Lima")]
    [InlineData("%20%20Eduardo%20Lima%20")]
    public async Task Filtro_profissional_com_proposta_traz_so_as_dele(string profissional)
    {
        var propostas = await Json(await Client.GetAsync($"{Rota(Ids.Pintura)}?profissional={profissional}", Ct));

        var proposta = Assert.Single(propostas.EnumerateArray());
        Assert.Equal("Eduardo Lima", proposta.GetProperty("profissional").GetString());
        Assert.Equal(1850m, proposta.GetProperty("valor").GetDecimal());
    }

    [Fact]
    public async Task Filtro_profissional_sem_proposta_devolve_lista_vazia()
    {
        var resposta = await Client.GetAsync($"{Rota(Ids.Chuveiro)}?profissional=Eduardo%20Lima", Ct);

        Assert.Equal(HttpStatusCode.OK, resposta.StatusCode);
        Assert.Equal(0, (await Json(resposta)).GetArrayLength());
    }

    [Fact]
    public async Task Sem_filtro_profissional_lista_todas_as_propostas()
    {
        var propostas = await Json(await Client.GetAsync(Rota(Ids.Pintura), Ct));

        Assert.Equal(
            ["Eduardo Lima", "Fernanda Alves", "Gustavo Rocha"],
            propostas.EnumerateArray().Select(p => p.GetProperty("profissional").GetString()));
    }

    [Fact]
    public async Task Filtro_profissional_mantem_a_ordem_de_criacao()
    {
        await PostJson(Ids.Pintura, """{"valor":1700,"mensagem":"Revisei o preço","profissional":"Eduardo Lima"}""");

        var propostas = await Json(await Client.GetAsync($"{Rota(Ids.Pintura)}?profissional=Eduardo%20Lima", Ct));

        Assert.Equal([1850m, 1700m], propostas.EnumerateArray().Select(p => p.GetProperty("valor").GetDecimal()));
    }

    [Theory]
    [InlineData("999")]
    [InlineData("nao-e-guid")]
    [InlineData("019bb29d-1e40-7000-8000-0000000000ff")]
    public async Task Pedido_inexistente_ou_malformado_devolve_404(string id)
    {
        var resposta = await Client.GetAsync($"/pedidos/{id}", Ct);

        Assert.Equal(HttpStatusCode.NotFound, resposta.StatusCode);
        Assert.Equal("application/problem+json", resposta.Content.Headers.ContentType?.MediaType);
        Assert.Equal("Pedido não encontrado.", (await Json(resposta)).GetProperty("title").GetString());
    }

    [Fact]
    public async Task Lista_de_propostas_pode_ser_vazia()
    {
        var resposta = await Client.GetAsync(Rota(Ids.GuardaRoupa), Ct);

        Assert.Equal(HttpStatusCode.OK, resposta.StatusCode);
        Assert.Equal(0, (await Json(resposta)).GetArrayLength());
    }

    [Theory]
    [InlineData("150")]
    [InlineData("1.5")]
    [InlineData("0.01")]
    public async Task Cria_proposta_com_valor_decimal(string json)
    {
        var esperado = decimal.Parse(json, System.Globalization.CultureInfo.InvariantCulture);
        var resposta = await PostJson(Ids.GuardaRoupa, $$"""{"valor":{{json}},"mensagem":"  Posso fazer  ","profissional":"Eduardo Lima"}""");

        Assert.Equal(HttpStatusCode.Created, resposta.StatusCode);
        var criada = await Json(resposta);
        Assert.Equal(esperado, criada.GetProperty("valor").GetDecimal());
        Assert.Equal("Posso fazer", criada.GetProperty("mensagem").GetString());
        Assert.Equal(7, criada.GetProperty("id").GetGuid().Version);

        var lista = await Json(await Client.GetAsync(Rota(Ids.GuardaRoupa), Ct));
        Assert.Equal(1, lista.GetArrayLength());
    }

    [Theory]
    [InlineData("0")]
    [InlineData("-1")]
    [InlineData("1.999")]
    [InlineData("99999999999")]
    [InlineData("\"1.5\"")]
    public async Task Valor_invalido_devolve_400_por_campo_sem_criar(string valor)
    {
        var resposta = await PostJson(Ids.GuardaRoupa, $$"""{"valor":{{valor}},"mensagem":"ok"}""");

        Assert.Equal(HttpStatusCode.BadRequest, resposta.StatusCode);
        var erro = await Json(resposta);
        Assert.Equal("Um ou mais campos são inválidos.", erro.GetProperty("title").GetString());
        Assert.StartsWith("O valor deve", erro.GetProperty("errors").GetProperty("valor")[0].GetString());
        Assert.Equal(0, (await Json(await Client.GetAsync(Rota(Ids.GuardaRoupa), Ct))).GetArrayLength());
    }

    [Theory]
    [InlineData("\"\"")]
    [InlineData("\"   \"")]
    [InlineData("null")]
    public async Task Mensagem_vazia_devolve_400(string mensagem)
    {
        var resposta = await PostJson(Ids.GuardaRoupa, $$"""{"valor":10,"mensagem":{{mensagem}}}""");

        Assert.Equal(HttpStatusCode.BadRequest, resposta.StatusCode);
        Assert.Equal("A mensagem é obrigatória.", (await Json(resposta)).GetProperty("errors").GetProperty("mensagem")[0].GetString());
    }

    [Theory]
    [InlineData("""{"valor":-1,"mensagem":""}""")]
    [InlineData("isto não é json")]
    public async Task Pedido_inexistente_com_corpo_invalido_continua_404(string corpo)
    {
        var resposta = await PostJson(Guid.CreateVersion7(), corpo);

        Assert.Equal(HttpStatusCode.NotFound, resposta.StatusCode);
    }

    [Fact]
    public async Task Proposta_identica_em_sequencia_devolve_400()
    {
        const string corpo = """{"valor":300,"mensagem":"Igual","profissional":"Eduardo Lima"}""";

        Assert.Equal(HttpStatusCode.Created, (await PostJson(Ids.GuardaRoupa, corpo)).StatusCode);
        var segunda = await PostJson(Ids.GuardaRoupa, corpo);

        Assert.Equal(HttpStatusCode.BadRequest, segunda.StatusCode);
        Assert.Equal("Esta proposta acabou de ser enviada.", (await Json(segunda)).GetProperty("errors").GetProperty("proposta")[0].GetString());
    }

    [Fact]
    public async Task Posts_paralelos_identicos_criam_uma_so_proposta()
    {
        const string corpo = """{"valor":300,"mensagem":"Duplo clique","profissional":"Eduardo Lima"}""";

        var respostas = await Task.WhenAll(Enumerable.Range(0, 12).Select(_ => PostJson(Ids.GuardaRoupa, corpo)));

        Assert.Equal(1, respostas.Count(r => r.StatusCode == HttpStatusCode.Created));
        Assert.Equal(11, respostas.Count(r => r.StatusCode == HttpStatusCode.BadRequest));
        Assert.Equal(1, (await Json(await Client.GetAsync(Rota(Ids.GuardaRoupa), Ct))).GetArrayLength());
    }

    [Fact]
    public async Task Fluxo_do_bug_150_depois_1_5_do_mesmo_profissional_e_aceito()
    {
        var primeira = await PostJson(Ids.GuardaRoupa, """{"valor":150,"mensagem":"Faço hoje","profissional":"Eduardo Lima"}""");
        var segunda = await PostJson(Ids.GuardaRoupa, """{"valor":1.5,"mensagem":"Faço hoje","profissional":"Eduardo Lima"}""");

        Assert.Equal(HttpStatusCode.Created, primeira.StatusCode);
        Assert.Equal(HttpStatusCode.Created, segunda.StatusCode);
        Assert.Equal(1.5m, (await Json(segunda)).GetProperty("valor").GetDecimal());
    }

    [Fact]
    public async Task Reset_volta_ao_estado_inicial()
    {
        await PostJson(Ids.GuardaRoupa, """{"valor":10,"mensagem":"Temporária"}""");

        await api.ResetAsync();

        Assert.Equal(0, (await Json(await Client.GetAsync(Rota(Ids.GuardaRoupa), Ct))).GetArrayLength());
    }

    [Fact]
    public async Task Health_responde()
    {
        Assert.Equal(HttpStatusCode.OK, (await Client.GetAsync("/health", Ct)).StatusCode);
    }

    [Fact]
    public async Task OpenApi_versionado_esta_igual_ao_da_api()
    {
        var atual = await Client.GetStringAsync("/openapi/v1.json", Ct);
        var caminho = Path.Combine(RaizBackend(), "openapi.json");

        Assert.True(File.Exists(caminho), "backend/openapi.json não existe. Rode ./backend/scripts/exportar-openapi.sh");
        var versionado = await File.ReadAllTextAsync(caminho, Ct);
        Assert.True(
            Normalizar(atual) == Normalizar(versionado),
            "backend/openapi.json está desatualizado. Rode ./backend/scripts/exportar-openapi.sh");

        using var doc = JsonDocument.Parse(atual);
        Assert.StartsWith("3.1", doc.RootElement.GetProperty("openapi").GetString());
        var valor = doc.RootElement.GetProperty("components").GetProperty("schemas")
            .GetProperty("NovaProposta").GetProperty("properties").GetProperty("valor");
        Assert.Equal("number", valor.GetProperty("type").GetString());
    }

    private static string Normalizar(string json) =>
        JsonSerializer.Serialize(JsonSerializer.Deserialize<JsonElement>(json));

    private static string RaizBackend()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null && !File.Exists(Path.Combine(dir.FullName, "Marketplace.slnx")))
        {
            dir = dir.Parent;
        }

        return dir?.FullName ?? throw new InvalidOperationException("Raiz do backend não encontrada.");
    }
}
