Observabilidade do ciclo de desenvolvimento: quando o relatório vira contrato

Observabilidade costuma ser associada a produção, com traces, métricas e logs. Aqui a ideia é aplicar o mesmo conceito antes do deploy. Com agentes como o GitHub Copilot (https://docs.github.com/en/copilot) escrevendo parte do front-end, cada etapa do desenvolvimento precisa deixar uma evidência que a pessoa e o agente consigam ler. Sem essa evidência, o diagnóstico vira opinião.

O exemplo é o mesmo marketplace do artigo anterior, com front-end em Vue 3 (https://vuejs.org/guide/introduction.html), PrimeVue e Tailwind CSS v4 consumindo uma API .NET. O bug que guia a história é o `parseFloat("1.500")`, que transformou mil e quinhentos reais em R$ 1,50. O foco agora é mostrar o rastro que permitiu explicar esse erro.

O primeiro rastro vem do Playwright Test (https://playwright.dev/docs/intro). A configuração do E2E gera três reporters (https://playwright.dev/docs/test-reporters), um para cada tipo de leitor.

```typescript
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e-results/artifacts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'e2e-results/html', open: 'never' }],
    ['json', { outputFile: 'e2e-results/results.json' }],
  ],
  use: {
    baseURL,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'on',
    screenshot: 'only-on-failure',
  },
  // ...
})
```

O `list` mostra o resultado no terminal, o `html` gera o relatório para a pessoa e o `json` entrega dados estruturados para o agente. O `trace: 'on'` grava toda a execução, inclusive dos testes que passaram. O `retries: 0` evita esconder testes instáveis, e o locale e a timezone fixos deixam valores e datas iguais em qualquer máquina.

Para rodar o E2E e abrir o relatório, use:

```bash
cd frontend && npm run e2e && npm run e2e:report
```

<imagem1: relatório HTML do Playwright com o teste "o profissional envia 1.500 e a cliente recebe R$ 1.500,00" falhando>

O relatório mostra que o teste falhou, mas não a causa. Por isso, a skill `e2e-playwright`, em `.github/skills/`, define uma regra simples: o agente só pode propor uma causa depois de ler o resumo do JSON, as requisições do trace e, quando fizer sentido, o screenshot.

Para facilitar essa leitura, a skill traz dois scripts. O `falhas.sh` resume o `results.json` e mostra quais testes falharam, onde estão, qual foi o erro e onde está o trace. Na execução com o bug, ele mostra:

```text
totais: 0 ok, 1 falharam, 0 instáveis, 0 pulados

✗ propostas.spec.ts:37 o profissional envia 1.500 e a cliente recebe R$ 1.500,00 [failed]
  erro: Error: expect(locator).toContainText(expected) failed

Locator: getByRole('list', { name: 'Propostas recebidas' }).getByRole('listitem').first()
Expected substring: "R$ 1.500,00"
Received string:    "ELEduardo LimaR$ 1,50 Enviada agoraGuarda-roupa completo, com as portas de correr."
```

Isso mostra o que apareceu na tela. Para descobrir o que foi enviado à API, o `requisicoes.sh` lê o `trace.zip` e lista as requisições de escrita:

```text
POST http://localhost:5190/api/pedidos/019bbdd3-4be0-7000-8000-000000000003/propostas -> 201
  corpo: {"profissional":"Eduardo Lima","valor":1.5,"mensagem":"Guarda-roupa completo, com as portas de correr."}
```

Agora a causa fica clara. O usuário digitou `1.500`, o front-end enviou `1.5`, a API aceitou porque o valor é válido e a tela exibiu R$ 1,50. O problema está no código que montou a requisição. A skill `/diagnosing-bugs` segue a mesma linha: primeiro reproduz o erro com um teste vermelho, depois investiga hipóteses.

A pessoa pode ver a mesma informação no Trace Viewer (https://playwright.dev/docs/trace-viewer), que mostra ações, DOM e chamadas de rede na mesma linha do tempo.

```bash
npx playwright show-trace e2e-results/artifacts/<teste>/trace.zip
```

<imagem2: Trace Viewer do Playwright com a aba Network aberta no POST de proposta e o corpo valor 1.5>

O E2E diz se a jornada funciona, mas não se a tela segue o design. Para isso existe o harness de QA visual em `frontend/visual/`, operado pelo `qa-agent`. Esse agente cria cenários e evidências, mas não altera código de produção. Cada cenário renderiza um componente real com relógio, locale, timezone e respostas de API controlados. Se uma chamada para `/api` não tiver mock, ela é bloqueada e aparece no relatório.

O harness compara três imagens: a versão anterior, a versão atual e a referência do Figma. A comparação de pixels usa o pixelmatch (https://github.com/mapbox/pixelmatch), e a comparação de propriedades mede os estilos calculados no navegador.

```bash
cd frontend && npm run visual:compare -- pedidos-shell-figma-light,pedidos-shell-figma-dark
```

O resultado fica em `qa-results/<run>/` e pode ser aberto sem servidor. O `index.html` é o relatório visual, o `report.json` guarda os dados para o agente e o `findings.md` lista cada diferença com seletor, valor esperado, valor atual, categoria e motivo.

Cada diferença precisa de uma categoria. Uma diferença `intencional` é aceita com explicação, enquanto uma `decisao-design` depende de aprovação humana. No exemplo, a diferença de 2,66% contra o Figma foi explicada pela fonte Inter ainda não instalada, pelas iniciais no lugar das fotos e por um ícone mais novo do Lucide. O veredito ficou BLOCKED, com o motivo e a imagem de evidência.

<imagem3: index.html do bundle de QA com a comparação anterior, atual e Figma de um cenário e a imagem de diff>

Falhas do próprio processo também ficam registradas. Se o servidor de preview não estiver no ar, a captura aparece como ausente no `report.json`, com o erro `net::ERR_CONNECTION_REFUSED`. Problemas recorrentes de medição ficam em `frontend/visual/LEARNINGS.md`, para não se repetirem nas próximas sessões.

O terceiro rastro vem dos gates. O hook `PostToolUse` dos agent hooks do Copilot (https://code.visualstudio.com/docs/copilot/customization/hooks) roda o ESLint no arquivo editado. Quando encontra um erro, devolve uma mensagem que explica como corrigir:

```text
ESLint bloqueou frontend/src/composables/filtroPreco.ts. Corrija os problemas abaixo antes de seguir:

frontend/src/composables/filtroPreco.ts
  2:10  error  Valor monetário: use parseMoneyBRL de @/money (lê "1.500,00" no formato brasileiro e devolve Centavos). parseFloat e Number() leem "1.500" como 1,5  no-restricted-syntax
```

A mensagem diz qual função usar, de onde importar e por que o código atual está errado. Com isso, tanto a pessoa quanto o agente conseguem corrigir sem procurar contexto em outro lugar.

O `check:conventions`, executado pelo `npm run verify`, cobre regras de estilo que o ESLint não verifica, como ícones fora do Lucide, cores fixas e `alert()` para erros de API.

```bash
cd frontend && npm run check:conventions
```

```text
src/__demo_conv.vue:1  [primeicons] PrimeIcons are not used: import a Lucide icon from @lucide/vue.
src/__demo_conv.vue:1  [arbitrary-hex] Raw hex in a Tailwind class: use a design token (surface-*, text-color, text-muted-color, primary...).
src/__demo_conv.vue:1  [fixed-color] Fixed colour bypasses light/dark: use surface-*/text-color/text-muted-color tokens.
src/__demo_conv.vue:1  [string-icon-prop] PrimeVue string icon prop: pass a Lucide icon through the #icon/#itemicon slot.

[check:conventions] 4 violation(s) in 1 file(s).
```

Cada linha mostra arquivo, linha, regra e ação esperada. O script também pode usar um `legacy-baseline.json` em projetos com código legado. Nesse modo, a dívida existente é registrada e a verificação falha apenas quando surge uma nova ocorrência. Este repositório não usa a baseline, então todas as regras são estritas.

O último rastro vem do CI. O workflow do GitHub Actions (https://docs.github.com/en/actions) roda o mesmo `./dev.sh --check` usado localmente. Se falhar, publica os resultados do Playwright como artifact (https://github.com/actions/upload-artifact):

```yaml
- run: ./dev.sh --check

- uses: actions/upload-artifact@v7
  if: failure()
  with:
    name: e2e-results
    path: frontend/e2e-results/
    retention-days: 7
```

O artifact inclui o HTML, o `results.json` e os traces. Assim, quem investiga a falha pode usar os mesmos `falhas.sh` e `requisicoes.sh`, sem reproduzir o ambiente do CI.

<imagem4: página do run do GitHub Actions com o job check falhando e o artifact e2e-results disponível para download>

Até aqui, observamos o processo de desenvolvimento. O app em execução ainda não é monitorado, mas o front-end já tem um bom ponto de partida: todas as chamadas HTTP passam por `src/api/client.ts`. Quando a API falha, o erro vira um `ApiError` com o status e o ProblemDetails (https://www.rfc-editor.org/rfc/rfc9457).

```typescript
export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetails | null

  constructor(status: number, problem: ProblemDetails | null) {
    super(problem?.title ?? `Erro ${status} ao chamar a API`)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
  }
}
```

ApiError
Guarda o status HTTP e os detalhes do erro devolvidos pela API.

No backend, a API usa o suporte a ProblemDetails do ASP.NET Core (https://learn.microsoft.com/en-us/aspnet/core/fundamentals/error-handling-api) e expõe um endpoint de saúde:

```csharp
app.MapGet("/health", [ShortCircuit] () => TypedResults.Ok(new { status = "ok" }))
    .ExcludeFromDescription();
```

O `[ShortCircuit]` responde sem passar pelo restante do pipeline, e o `ExcludeFromDescription()` deixa o endpoint fora do OpenAPI. Hoje, os scripts usam esse endpoint para esperar a API antes dos testes.

Daqui em diante, são recomendações que ainda não estão implementadas. Como todas as chamadas passam por `request()`, esse é o lugar ideal para instrumentar o front-end com OpenTelemetry para browser (https://opentelemetry.io/docs/languages/js/getting-started/browser/) ou Application Insights (https://learn.microsoft.com/en-us/azure/azure-monitor/app/javascript-sdk). A mesma função pode enviar o header `traceparent`, do W3C Trace Context (https://www.w3.org/TR/trace-context/), para ligar uma ação do navegador à requisição na API.

Também vale coletar Core Web Vitals (https://web.dev/articles/vitals) com a biblioteca web-vitals (https://github.com/GoogleChrome/web-vitals) e capturar erros do Vue com `app.config.errorHandler` (https://vuejs.org/api/application.html#app-config-errorhandler). Esta é uma proposta para o `main.ts`, e `registrarEvento` representa o exportador escolhido:

```typescript
import { onCLS, onINP, onLCP } from 'web-vitals'

const app = createApp(App)

app.config.errorHandler = (erro, _instancia, info) => {
  registrarEvento('vue.erro', { mensagem: String(erro), info })
}

onLCP((m) => registrarEvento('web-vitals', { nome: m.name, valor: m.value }))
onINP((m) => registrarEvento('web-vitals', { nome: m.name, valor: m.value }))
onCLS((m) => registrarEvento('web-vitals', { nome: m.name, valor: m.value }))
```

app.config.errorHandler
Registra erros do Vue que não foram tratados pelos componentes.

onLCP(), onINP() e onCLS()
Registram as três métricas dos Core Web Vitals.

Em resumo, cada etapa deixa uma evidência útil. O Playwright mostra o que falhou e o que foi enviado, o harness visual explica as diferenças contra o design, os gates dizem como corrigir e o CI preserva os resultados. No próximo artigo, veremos como o GitHub Copilot, os MCPs, as skills e os agentes foram organizados no repositório.

Você já pode baixar o projeto por esse link, e não esquece de me seguir no LinkedIn!
Até a próxima, abraços!
