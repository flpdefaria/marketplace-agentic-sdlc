# Skills de Matt Pocock: origem e recorte

- Fonte: <https://github.com/mattpocock/skills>
- Revisão fixada: `5863806dd4e15c63174bee4e7515a4256792ecfa`
- Árvore dessa revisão: <https://github.com/mattpocock/skills/tree/5863806dd4e15c63174bee4e7515a4256792ecfa/skills>
- Licença: MIT, copyright 2026 Matt Pocock; [texto integral preservado](LICENSE).
- Destino neste projeto: [`.claude/skills/`](../../.claude/skills/).

São **14 diretórios copiados integralmente, sem alterações**, incluindo
recursos Markdown, metadados `agents/openai.yaml` e o template de diagnóstico.
Os metadados de outros clientes são preservados como parte do upstream; isso
não garante que Copilot ou Claude usem todos esses campos.

## Catálogo

| Skill | Origem sob `skills/` | Uso na preparação/apresentação |
|---|---|---|
| `setup-matt-pocock-skills` | `engineering/` | Configurar tracker e documentos por projeto |
| `grill-with-docs` | `engineering/` | Descoberta com decisões e linguagem compartilhada |
| `grilling` | `productivity/` | Disciplina de entrevista usada pela descoberta |
| `domain-modeling` | `engineering/` | Termos e decisões do domínio |
| `to-spec` | `engineering/` | Sintetizar conversa em spec |
| `to-tickets` | `engineering/` | Decompor em fatias verticais com bloqueios |
| `codebase-design` | `engineering/` | Fronteiras públicas e módulos, apoio a TDD |
| `tdd` | `engineering/` | Feedback red → green por comportamento |
| `implement` | `engineering/` | Implementação delimitada, TDD, revisão e commit |
| `code-review` | `engineering/` | Revisão separada de padrões e spec |
| `diagnosing-bugs` | `engineering/` | Contingência de diagnóstico durante o preparo |
| `retro` | `engineering/` | Melhorar ambiente e barreiras após a sessão |
| `writing-for-agents` | `productivity/` | Disciplina de escrita usada pela retro |
| `handoff` | `productivity/` | Retomar trabalho em contexto novo |

Não foi importada a biblioteca completa: ficam de fora orquestração de uma
spec inteira, triagem e outras rotinas que não são necessárias ao recorte.
Isso reduz instalação e explicação sem remover os arquivos de apoio das
skills escolhidas.

## Composição que precisa ser testada no cliente real

```text
grill-with-docs → grilling + domain-modeling
implement → tdd → codebase-design (quando necessário)
implement → code-review
retro → writing-for-agents
to-spec / to-tickets / code-review → configuração criada pelo setup
```

As skills são instruções, não executáveis portáveis com resultado garantido.
Há orientações específicas como chamar a ferramenta `Skill`, executar
subagentes e criar commits. Cada apresentador deve verificar o comportamento
no próprio assistente; adaptações precisam ser explícitas.

Não editar os arquivos upstream para adequar silenciosamente a demo. Orientações
do evento ficam em `docs/`. Se uma adaptação permanente se tornar necessária,
registrar o arquivo alterado, motivo e diferença em relação à revisão fixada.

## Atualização deliberada

Não há atualização automática nem dependência de plugin. Para atualizar:

1. Escolher um commit upstream e ler mudanças nas 14 skills e dependências.
2. Substituir cada diretório por sua cópia integral nessa revisão; não misturar
   recursos antigos com instruções novas.
3. Preservar a licença e atualizar o SHA neste arquivo.
4. Comparar conteúdo e caminhos com a origem e repetir o smoke test nos
   assistentes reais.
5. Revisar a documentação e só então aprovar o novo conjunto.

Não atualizar perto da apresentação sem repetir o ensaio.
