SDLC com IA no front-end: do Figma à barreira determinística

Agentes de código como o GitHub Copilot (https://docs.github.com/en/copilot) já escrevem boa parte de uma tela de front-end: leem o frame no Figma, escolhem os componentes, geram o teste e abrem o PR. O que eles não fazem é lembrar. Cada sessão começa do zero, e o erro que o agente cometeu ontem pode voltar amanhã com a mesma confiança. Por isso a pergunta que guia este projeto é onde o aprendizado fica guardado, e a resposta que adotamos é: no repositório, em forma de tipo, regra de lint, teste, hook e CI.

Para mostrar isso na prática, montamos um marketplace fictício de serviços. Uma cliente publica um pedido, um profissional envia uma proposta com valor e mensagem, e a cliente vê as propostas recebidas. O front-end é uma SPA em Vue 3 (https://vuejs.org/guide/introduction.html) com PrimeVue 4 (https://primevue.org/), Tailwind CSS v4 (https://tailwindcss.com/docs) e ícones do Lucide (https://lucide.dev/). O backend é uma API .NET 11 com Postgres, preparada antes e tratada como insumo. A feature que acompanhamos do começo ao fim é "enviar e consultar propostas", só no front-end.

O projeto inteiro sobe com um script na raiz, que levanta Postgres e API em Docker e o Vite na porta 5173. O mesmo script tem um modo de reset, que devolve os dados ao estado inicial, e é isso que permite repetir a demo e os testes sem resíduo de execuções anteriores.

```bash
./dev.sh          # Postgres, API e front; Ctrl+C derruba tudo
./dev.sh --reset  # volta os dados ao estado inicial
./dev.sh --check  # gates, testes do backend e E2E contra a API real
```

<imagem1: aplicação rodando em localhost:5173 com a lista de pedidos e o seletor de perfil cliente/profissional>

O fluxo que vamos percorrer tem duas voltas. A primeira leva o design até uma tela integrada e testada. A segunda começa quando um bug escapa de todos os testes e termina quando esse bug vira uma barreira que não depende de ninguém lembrar dele.

```text
Figma → perguntas → tela → E2E verde → revisão → validação humana
      → bug em produção → relatório → correção → barreira determinística
```

O ciclo 1 começa pelo que o design não diz. O arquivo no Figma tem o formulário de proposta nos estados padrão, enviando e sucesso, e a lista de propostas no estado com itens. Os estados de erro de validação, erro da API, lista vazia e carregando ficaram de fora de propósito. Pedimos ao agente que lesse o frame pelo Figma MCP server (https://developers.figma.com/docs/figma-mcp-server/) e, antes de escrever qualquer linha de código, listasse o que o frame não responde. A skill de descoberta (`/grill-with-docs`) transforma essas lacunas em perguntas, e a resposta é uma decisão humana registrada: qual texto aparece quando a API recusa o valor, o que a cliente vê quando ainda não há propostas.

<imagem2: frame do formulário de proposta no Figma ao lado da lista de perguntas que o agente gerou sobre os estados ausentes>

O passo seguinte é deliberadamente sem IA. Os tipos TypeScript dos DTOs vêm do contrato OpenAPI exportado pelo backend, gerados pelo openapi-typescript (https://openapi-ts.dev/). Não faz sentido pedir a um modelo que "adivinhe" a forma de uma resposta que já está descrita num arquivo versionado.

```bash
cd frontend && npm run api:types
```

O comando lê `backend/openapi.json` e escreve `src/api/schema.d.ts`, que nunca é editado à mão. O `./dev.sh --check` gera os tipos de novo num diretório temporário e compara com o arquivo versionado, então um contrato desatualizado quebra a verificação antes de chegar a qualquer revisão.

Com os tipos no lugar, a implementação passa pelas skills de Figma do repositório. A `figma-discovery` extrai variáveis, espaçamentos e a imagem de referência do frame e mapeia cada valor para os tokens do PrimeVue e do Tailwind que o projeto já usa, sem criar cor ou espaçamento solto. A `primevue-component-build` monta o componente consultando o MCP do PrimeVue para props, slots e `pt`, em vez de confiar no que o modelo lembra da documentação. As regras de estilo ficam num único arquivo de instruções em `.github/instructions/frontend.instructions.md`, que o Copilot carrega automaticamente sempre que o arquivo editado está dentro de `frontend/`.

<imagem3: formulário de proposta implementado, com os campos Valor e Mensagem e o botão Enviar proposta>

A verificação da jornada é um teste do Playwright Test (https://playwright.dev/docs/intro) escrito a partir dos critérios de aceite. Ele usa seletores por papel e rótulo, faz reset dos dados antes de cada execução e não tem nenhuma espera fixa.

```typescript
test('o profissional envia uma proposta de 150 e a cliente a vê com valor e mensagem', async ({ page }) => {
  await usarPerfil(page, 'profissional')
  await page.goto(`/pedidos/${GUARDA_ROUPA}`)

  await page.getByLabel('Valor').fill('150')
  await page.getByLabel('Mensagem').fill('Monto amanhã de manhã, levo as ferramentas.')
  await page.getByRole('button', { name: 'Enviar proposta' }).click()

  const painel = page.getByRole('region', { name: 'Sua proposta' })
  await expect(painel.getByText('R$ 150,00')).toBeVisible()

  await page.getByRole('link', { name: 'Voltar para os pedidos' }).click()
  await page.getByRole('main').getByRole('group', { name: 'Perfil' }).getByText('Cliente').click()
  await page.getByRole('link', { name: /Montagem de guarda-roupa/ }).click()

  const itens = page.getByRole('list', { name: 'Propostas recebidas' }).getByRole('listitem')
  await expect(itens).toHaveCount(1)
  await expect(itens.first()).toContainText('R$ 150,00')
})
```

O teste percorre os dois lados da jornada: o profissional envia 150 reais, troca o perfil para cliente e confere que a proposta aparece com o valor formatado. `usarPerfil()` é uma fixture do projeto que seleciona o perfil da demo, e `GUARDA_ROUPA` é o id fixo de um pedido que começa sem propostas depois do reset. O teste passa.

O ciclo fecha com duas revisões. A `/code-review` roda em subagentes paralelos e compara a mudança com os padrões documentados do repositório e com a spec da feature, e um subagente de QA compara a tela renderizada com a imagem do frame. Por último, uma pessoa percorre a jornada no navegador e aprova. Tudo verde, tudo revisado.

<imagem4: relatório HTML do Playwright com o E2E da jornada de propostas aprovado>

O ciclo 2 começa com um profissional que digita `1.500` no campo Valor querendo dizer mil e quinhentos reais. A cliente recebe uma proposta de R$ 1,50. O trecho responsável é uma linha do composable de envio:

```typescript
async function enviar(profissional: string, valorDigitado: string, mensagem: string): Promise<Proposta | null> {
  enviando.value = true
  errosPorCampo.value = {}
  aviso.value = null
  try {
    return await api.enviarProposta(toValue(pedidoId), { profissional, valor: parseFloat(valorDigitado), mensagem })
  } catch (e) {
    // ...
  }
}
```

`parseFloat("1.500")` devolve `1.5`, porque o JavaScript lê o ponto como separador decimal. A API recebe 1,50, um valor positivo com duas casas decimais, e aceita, porque o contrato foi cumprido. O erro é de entendimento no front-end, e os testes passaram porque todos usaram `150`, um número sem separador de milhar. O teste verde dizia a verdade sobre o que foi testado e nada sobre o que não foi.

A correção começa pela reprodução. Escrevemos um E2E novo com o valor que o usuário digitou de fato, e ele fica vermelho. O Trace Viewer (https://playwright.dev/docs/trace-viewer) mostra a requisição com `"valor": 1.5` no corpo, e a skill `e2e-playwright` faz o agente ler o relatório JSON, o trace e o screenshot antes de propor qualquer causa. Diagnóstico sem evidência do relatório não conta.

```typescript
test('o profissional envia 1.500 e a cliente recebe R$ 1.500,00', async ({ page }) => {
  await usarPerfil(page, 'profissional')
  await page.goto(`/pedidos/${GUARDA_ROUPA}`)

  await page.getByLabel('Valor').fill('1.500')
  await page.getByLabel('Mensagem').fill('Guarda-roupa completo, com as portas de correr.')
  await page.getByRole('button', { name: 'Enviar proposta' }).click()
  await expect(page.getByRole('region', { name: 'Sua proposta' })).toBeVisible()

  await page.getByRole('link', { name: 'Voltar para os pedidos' }).click()
  await page.getByRole('main').getByRole('group', { name: 'Perfil' }).getByText('Cliente').click()
  await page.getByRole('link', { name: /Montagem de guarda-roupa/ }).click()

  const itens = page.getByRole('list', { name: 'Propostas recebidas' }).getByRole('listitem')
  await expect(itens.first()).toContainText('R$ 1.500,00')
})
```

<imagem5: Trace Viewer do Playwright mostrando o POST de proposta com o payload valor 1.5>

Corrigir a linha resolve este bug. O que nos interessa é que ele não volte, nem pela mão do agente na próxima sessão, nem pela de alguém do time com pressa. Para isso organizamos as barreiras da mais determinística para a mais probabilística, e a primeira delas é o tipo.

```typescript
export type Centavos = number & { readonly __marca: 'Centavos' }

export function centavos(valor: number): Centavos {
  if (!Number.isSafeInteger(valor) || valor < 0) throw new RangeError(`centavos inválidos: ${valor}`)
  return valor as Centavos
}

export function centavosParaReais(valor: Centavos): number {
  return valor / 100
}
```

`Centavos` é um branded type: para o TypeScript, um `number` qualquer não serve onde se espera dinheiro.

Centavos
Representa um valor monetário em centavos inteiros, e só nasce de `parseMoneyBRL()` ou de `centavos()`.

centavos()
Marca um inteiro que já está em centavos, útil para valores fixos em teste, e recusa números negativos ou não inteiros.

centavosParaReais()
Converte para reais, e é chamada só na borda da API, porque o contrato do backend usa reais com até duas casas.

A leitura do texto digitado fica num único lugar, que entende o formato brasileiro:

```typescript
const FORMATO_BRL = /^(?:R\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/

export function parseMoneyBRL(texto: string): Centavos | null {
  const partes = FORMATO_BRL.exec(texto.trim())
  if (!partes) return null
  const inteiro = partes[1].replaceAll('.', '')
  const centavos = (partes[2] ?? '').padEnd(2, '0')
  let total = 0
  for (const digito of inteiro + centavos) total = total * 10 + (digito.charCodeAt(0) - 48)
  return total as Centavos
}
```

parseMoneyBRL()
Aceita `1.500`, `1.500,50`, `1500`, `0,99` e o prefixo `R$`, trata o ponto como separador de milhar e a vírgula como separador de centavos, e devolve `null` para qualquer coisa fora desse formato. A conta é feita dígito a dígito sobre inteiros, sem passar por ponto flutuante.

No composable, o envio passa a ler o valor antes de chamar a API e mostra um erro no campo quando o texto não é um valor válido:

```typescript
const valor = parseMoneyBRL(valorDigitado)
if (valor === null) {
  errosPorCampo.value = { valor: VALOR_FORA_DO_FORMATO }
  return null
}
enviando.value = true
try {
  return await api.enviarProposta(toValue(pedidoId), { profissional, valor: centavosParaReais(valor), mensagem })
```

O tipo protege quem usa `parseMoneyBRL`, mas não impede alguém de escrever `parseFloat` de novo em outro formulário. Essa é a função da segunda barreira, uma regra de ESLint com `no-restricted-syntax` (https://eslint.org/docs/latest/rules/no-restricted-syntax) que vale para todo o `src/`, menos para o módulo de dinheiro:

```javascript
const VALOR_MONETARIO =
  'Valor monetário: use parseMoneyBRL de @/money (lê "1.500,00" no formato brasileiro e devolve Centavos). ' +
  'parseFloat e Number() leem "1.500" como 1,5.'

// ...
{
  files: ['src/**/*.{ts,vue}'],
  ignores: ['src/money/**'],
  rules: {
    'no-restricted-syntax': [
      'error',
      { selector: "CallExpression[callee.name='parseFloat']", message: VALOR_MONETARIO },
      { selector: "CallExpression[callee.name='Number']", message: VALOR_MONETARIO },
      { selector: "CallExpression[callee.object.name='Number'][callee.property.name='parseFloat']", message: VALOR_MONETARIO },
    ],
  },
},
```

A mensagem é a parte mais importante da regra. Ela diz o que usar no lugar e por quê, com o exemplo exato do bug. Um agente que recebe esse erro consegue se corrigir só com o texto, sem ter lido nenhuma instrução antes, e foi isso que testamos no ensaio.

A terceira barreira é uma tabela de testes de unidade com o `test.each` do Vitest (https://vitest.dev/api/#test-each). Ela registra os formatos que o time decidiu aceitar e recusar, e deixa explícito o caso que causou o bug.

```typescript
it.each([
  ['150', 15000],
  ['1.500', 150000],
  ['1.500,50', 150050],
  ['1500', 150000],
  ['0,99', 99],
  ['1.234.567,89', 123456789],
  ['R$ 1.500,00', 150000],
])('lê %s como %s centavos', (texto, esperado) => {
  expect(parseMoneyBRL(texto)).toBe(esperado)
})

it.each([['abc'], [''], ['1,2,3'], ['1.50'], ['1.5000'], ['1,999'], ['-10']])('recusa %j', (texto) => {
  expect(parseMoneyBRL(texto)).toBeNull()
})
```

Os casos recusados importam tanto quanto os aceitos. `1.50` é recusado porque, no formato brasileiro, um grupo de milhar precisa de três dígitos, e aceitar esse texto seria trazer de volta a ambiguidade que gerou o bug.

A quarta barreira leva o lint para dentro do loop do agente. O agente do GitHub Copilot no VS Code tem agent hooks (https://code.visualstudio.com/docs/copilot/customization/hooks) que rodam comandos em eventos do ciclo de vida, e o projeto já tinha um `PostToolUse` que roda o ESLint em cada arquivo `.ts` ou `.vue` editado. A regra nova não exigiu mudança no hook: ele passou a barrar `parseFloat` no mesmo instante da edição.

```bash
if out="$(NO_COLOR=1 ./node_modules/.bin/eslint --max-warnings 0 --no-warn-ignored "$file" 2>&1)"; then
  exit 0
fi
{
  echo "ESLint bloqueou ${file#"$root"/}. Corrija os problemas abaixo antes de seguir:"
  echo "$out"
} >&2
exit 2
```

O código de saída 2 é o que transforma o hook em barreira: o Copilot devolve o conteúdo do stderr ao agente como um erro a corrigir, em vez de seguir adiante. Um segundo hook, no evento `Stop`, roda `vue-tsc` e os testes de componente antes de o agente encerrar a tarefa. O E2E completo fica fora dos hooks porque é lento demais para cada edição.

<imagem6: terminal do agente mostrando o hook PostToolUse bloqueando a edição com parseFloat e a mensagem que aponta parseMoneyBRL>

A quinta barreira é o CI, que roda num workflow do GitHub Actions (https://docs.github.com/en/actions) em todo PR para a `main`. O detalhe que vale destacar é que ele não tem lógica própria: chama o mesmo script que qualquer pessoa roda na máquina.

```yaml
- uses: actions/setup-node@v7
  with:
    node-version: 24
    cache: npm
    cache-dependency-path: frontend/package-lock.json

- run: ./dev.sh --check

- uses: actions/upload-artifact@v7
  if: failure()
  with:
    name: e2e-results
    path: frontend/e2e-results/
    retention-days: 7
```

O `./dev.sh --check` roda `npm run gates` (ESLint, `vue-tsc` e Vitest), o `npm run verify` (tipos, checagem de convenções e build), compara os tipos gerados com o OpenAPI, executa os testes do backend e os E2E contra a API real. Quando algo falha, o relatório do Playwright sobe como artifact. O hook, o comando local e o CI executam a mesma verificação, então o resultado é o mesmo nos três lugares.

A sexta e última barreira é uma linha de texto na skill `primevue-component-build`, dizendo que campo monetário é lido com `parseMoneyBRL` e convertido para reais só na chamada da API. Ela é a mais fraca das seis, porque depende de o agente ler e obedecer. Está no fim da lista de propósito: se o agente seguir a skill, ótimo; se não seguir, o lint, o hook e o CI continuam lá.

Para provar que as barreiras funcionam sem depender da instrução, fizemos a mesma mudança, um filtro de preço máximo na lista de propostas, com três autores. O agente trabalhou num checkpoint sem a linha da skill, só com o lint, e foi barrado pelo hook `PostToolUse` no momento em que escreveu `parseFloat`. O "júnior" trocou a conversão à mão por `parseFloat` e foi barrado pelo `npm run gates` local. O "sênior com pressa" pulou tudo e abriu o PR direto, e o CI ficou vermelho.

```bash
cd frontend && npm run gates
```

<imagem7: PR no GitHub com o check do CI vermelho apontando a regra de parseFloat>

Uma demo com IA ao vivo tem um problema óbvio: o agente pode não fazer a mesma coisa duas vezes. Por isso cada etapa da história existe como uma branch de checkpoint, de `demo/base` (jornada-base sem propostas) até `demo/prova` (barreiras completas, sem a linha da skill e com CI nos PRs para `demo/**`). O `ensaio.sh` abre cada checkpoint num git worktree (https://git-scm.com/docs/git-worktree) limpo, sobe a API real e exige o resultado esperado de cada etapa, inclusive os testes que precisam falhar.

```bash
./ensaio.sh                  # valida todos os checkpoints
./ensaio.sh integrado prova  # valida só os checkpoints citados
```

No checkpoint `demo/integrado`, por exemplo, o ensaio só aprova se o E2E com `1.500` falhar e o payload `1.5` for aceito pela API. Se alguém corrigir o bug ali sem querer, a história do palco quebra, e o ensaio avisa. O resumo de cada execução fica em `ensaio-results/`:

```text
● demo/integrado (807c77d)
  ✔ Gates
  ✔ E2E existentes contra a API real
  ✔ E2E: digitar 150 envia 150
  ✔ Bug latente: digitar 1.500 falha, com payload 1.5 aceito pela API
● demo/prova (e2a191a)
  ✔ Gates
  ✔ E2E existentes contra a API real
  ✔ E2E: digitar 150 envia 150
  ✔ E2E: digitar 1.500 envia 1500
  ✔ ESLint barra parseFloat e aponta parseMoneyBRL
  ✔ Hook bloqueia a edição com parseFloat e aponta parseMoneyBRL
  ✔ CI roda os gates
  ✔ Sem a linha do MoneyInput nas skills

Resultado: 28 aprovadas, 0 divergentes, 0 checkpoints pendentes.
VEREDITO: APROVADO
```

<imagem8: terminal com a saída completa do ensaio.sh e o veredito APROVADO>

Recapitulando: a IA acelerou a descoberta, a implementação, o teste e o diagnóstico, mas quem garante que o R$ 1,50 não volta é o que ficou gravado no repositório. Um tipo que separa centavos de número qualquer, uma regra de lint com mensagem que ensina, uma tabela de casos, um hook que roda o lint no loop do agente e um CI que executa o mesmo comando da máquina local. A instrução em texto continua útil para orientar, e as cinco barreiras antes dela são o que segura um autor que não leu a instrução. Nos próximos artigos vamos olhar como o relatório do Playwright e o harness de QA visual viram evidência para pessoas e agentes, e como organizamos o GitHub Copilot, MCPs, skills e agentes para trabalharem sobre a mesma base.

Você já pode baixar o projeto por esse link, e não esquece de me seguir no LinkedIn!
Até a próxima, abraços!
