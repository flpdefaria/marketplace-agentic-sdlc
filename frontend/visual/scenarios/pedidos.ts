/**
 * "Meus pedidos" (Figma 2017:5277, perfil cliente, desktop 1440) e detalhe do pedido, com os mesmos dados
 * fictícios da API simulada (`mock-api/data.ts`, que já embute o resumo de propostas de cada pedido).
 *
 * - `pedidos-shell-figma-*`: App.vue (nav-rail) + PedidosPage montados juntos a 1x, comparados com o frame
 *   inteiro do Figma (o frame inclui o nav-rail). O dark não tem frame (Figma só light).
 * - `pedidos-lista-*`: só a página, a 2x, na largura real do <main> (1440 - 72 - 80).
 * - Estados: carregando, erro, vazio, filtro "Aguardando", filtro sem resultado, perfil profissional.
 */
import { defineComponent, h, onMounted, type Component } from 'vue'
import { useRouter } from 'vue-router'
import type { ScenarioAction, ScenarioMock, VisualScenario } from '../types'
import type { Pedido } from '../../src/api/contract'
import { PEDIDOS_INICIAIS } from '../../mock-api/data'
import { DESKTOP, jsonMock, pageWidth } from './fixtures'

type Theme = 'light' | 'dark'

const FIGMA_URL = 'https://www.figma.com/design/W9fWmL7sSedbldo1BbfGep/Poc-ResolveContoso-%E2%80%A2--M%C3%B3dulo-?node-id=2017-5277'
const FIGMA_NODE = { nodeId: '2017:5277', url: FIGMA_URL, name: 'Tela · Pedidos publicados · Proposta B' }

const LISTA = /\/api\/pedidos$/
const listaMock = (pedidos: readonly Pedido[]): ScenarioMock => jsonMock(LISTA, pedidos)
const CARDS = 'ul[aria-label="Pedidos"] > li'
const esperaCards = (n: number): ScenarioAction => ({ type: 'expect-count', selector: CARDS, count: n })

const filtro = (rotulo: string) => `.p-selectbutton[aria-label="Filtrar pedidos"] .p-togglebutton:has-text("${rotulo}")`

const pagina = (theme: Theme): Pick<VisualScenario, 'viewport' | 'mountWidth' | 'theme' | 'locale' | 'device' | 'captureSelector'> => ({
  viewport: DESKTOP,
  mountWidth: pageWidth(DESKTOP.width),
  theme,
  locale: 'pt-BR',
  device: 'desktop',
  captureSelector: '#preview-root > *',
})

const pedidosPage = () => import('../../src/components/PedidosPage.vue')

/** Checks de requisito da lista com os 4 pedidos iniciais (perfil cliente). */
const checksLista: NonNullable<VisualScenario['renderChecks']> = [
  { label: 'Título da área do cliente', selector: 'h1', text: 'Meus pedidos' },
  { label: 'Descrição do cabeçalho', selector: 'h1 + p', text: 'Compare as propostas recebidas e contrate o profissional certo para cada pedido.' },
  { label: 'Seletor de perfil com Cliente marcado', selector: '.p-selectbutton[aria-label="Perfil"] .p-togglebutton-checked', text: 'Cliente' },
  { label: 'Botão Novo pedido (sem ação, aria-disabled)', selector: 'button[aria-disabled="true"]:has-text("Novo pedido")', count: 1 },
  { label: 'Filtro Todos (4) marcado', selector: '.p-selectbutton[aria-label="Filtrar pedidos"] .p-togglebutton-checked', text: 'Todos (4)' },
  { label: 'Filtro Com propostas (3)', selector: filtro('Com propostas'), text: 'Com propostas (3)' },
  { label: 'Filtro Aguardando (1)', selector: filtro('Aguardando'), text: 'Aguardando (1)' },
  { label: 'Ordenação Mais recentes (sem ação)', selector: 'button[aria-disabled="true"]:has-text("Mais recentes")', count: 1 },
  { label: 'Três cards de resumo', selector: 'section[aria-label="Resumo"] > div', count: 3 },
  { label: 'Resumo: Pedidos ativos 4 + 1 urgente', selector: 'section[aria-label="Resumo"] > div:nth-child(1)', text: 'Pedidos ativos 4 1 urgente Em andamento ou aguardando propostas' },
  { label: 'Resumo: Propostas recebidas 9 + 3 hoje', selector: 'section[aria-label="Resumo"] > div:nth-child(2)', text: 'Propostas recebidas 9 +3 hoje Desde a publicação dos seus pedidos' },
  { label: 'Resumo: Aguardando sua resposta 3 + Responder', selector: 'section[aria-label="Resumo"] > div:nth-child(3)', text: 'Aguardando sua resposta 3 Responder Propostas que esperam sua decisão' },
  { label: 'Um card por pedido', selector: CARDS, count: PEDIDOS_INICIAIS.length },
  { label: 'Card 1: Pintura, 3 propostas a partir de R$ 1.850', selector: `${CARDS}:nth-child(1)`, text: '3 propostas a partir de R$ 1.850 Ver propostas' },
  { label: 'Card 1: data de publicação', selector: `${CARDS}:nth-child(1)`, text: 'Publicado em 12 de jan. de 2026' },
  { label: 'Card 2: tag Nova proposta e 1 proposta R$ 220', selector: `${CARDS}:nth-child(2)`, text: 'Nova proposta' },
  { label: 'Card 2: 1 proposta R$ 220 (sem "a partir de")', selector: `${CARDS}:nth-child(2) article > div:last-child`, text: '1 proposta R$ 220' },
  { label: 'Card 3: sem propostas + Editar pedido', selector: `${CARDS}:nth-child(3)`, text: 'Nenhuma proposta ainda Profissionais da região já podem ver seu pedido Editar pedido' },
  { label: 'Card 4: tag Urgente', selector: `${CARDS}:nth-child(4) .p-tag:has-text("Urgente")`, count: 1 },
  { label: 'Card 4: 3 avatares + "+2"', selector: `${CARDS}:nth-child(4) .p-avatar`, count: 4 },
  { label: 'Card 4: avatar +2', selector: `${CARDS}:nth-child(4) .p-avatar:last-child`, text: '+2' },
  { label: 'Card 4: 5 propostas a partir de R$ 150', selector: `${CARDS}:nth-child(4)`, text: '5 propostas a partir de R$ 150' },
  { label: 'Botões Ver propostas (3 cards com proposta)', selector: 'button:has-text("Ver propostas")', count: 3 },
  { label: 'Título do card é link para o detalhe', selector: `${CARDS}:nth-child(1) h2 a[href="/pedidos/${PEDIDOS_INICIAIS[0]!.id}"]`, count: 1 },
  { label: 'Botão Mais ações por card (aria-disabled)', selector: 'button[aria-disabled="true"][aria-label^="Mais ações"]', count: 4 },
]

function lista(theme: Theme): VisualScenario {
  return {
    ...pagina(theme),
    id: `pedidos-lista-${theme}`,
    label: `Meus pedidos (perfil cliente, só a página), ${theme}, desktop`,
    componentPath: 'src/components/PedidosPage.vue',
    component: pedidosPage,
    route: { path: '/pedidos' },
    mocks: [listaMock(PEDIDOS_INICIAIS)],
    actions: [esperaCards(PEDIDOS_INICIAIS.length)],
    renderChecks: checksLista,
    referenceNote: 'Comparação com o Figma no cenário pedidos-shell-figma-light (frame inteiro, com nav-rail, a 1x).',
  }
}

/**
 * Wrapper de cenário: monta o App.vue real (nav-rail + <main>) e registra a rota /pedidos com a PedidosPage
 * real no router de memória do preview, para o <RouterView /> do shell renderizar a página.
 */
async function shellComPedidos(): Promise<Component> {
  const [{ default: App }, { default: Page }] = await Promise.all([import('../../src/App.vue'), pedidosPage()])
  return defineComponent({
    name: 'VisualShellPedidos',
    setup() {
      const router = useRouter()
      router.addRoute({ path: '/pedidos', name: 'pedidos', component: Page })
      onMounted(() => void router.replace({ path: '/pedidos', force: true }))
      return () => h(App as Component)
    },
  })
}

const FIGMA_VIEWPORT = { width: 1440, height: 994, deviceScaleFactor: 1 }

function shellFigma(theme: Theme): VisualScenario {
  return {
    id: `pedidos-shell-figma-${theme}`,
    label: `Meus pedidos com nav-rail (App.vue + PedidosPage), ${theme}, desktop 1x`,
    componentPath: 'src/App.vue',
    component: shellComPedidos,
    route: { path: '/pedidos' },
    viewport: FIGMA_VIEWPORT,
    mountWidth: FIGMA_VIEWPORT.width,
    theme,
    locale: 'pt-BR',
    device: 'desktop',
    captureSelector: '#preview-root > div.min-h-screen',
    mocks: [listaMock(PEDIDOS_INICIAIS)],
    actions: [esperaCards(PEDIDOS_INICIAIS.length), { type: 'wait', ms: 300 }],
    renderChecks: [
      { label: 'Nav-rail com rótulo acessível', selector: 'nav[aria-label="Navegação principal"]', count: 1 },
      { label: 'Pedidos é o item ativo do nav-rail', selector: 'nav a[aria-current="page"][aria-label="Pedidos"]', count: 1 },
      { label: 'Itens sem tela: aria-disabled (Início, Mensagens, Profissionais, Pagamentos, Notificações, Ajustes)', selector: 'nav button[aria-disabled="true"]', count: 6 },
      { label: 'Botão de tema no rodapé do nav-rail', selector: theme === 'dark' ? 'nav button[aria-label="Tema claro"]' : 'nav button[aria-label="Tema escuro"]', count: 1 },
      { label: 'Avatar da conta no nav-rail', selector: 'nav .p-avatar', count: 1 },
      { label: 'Logo do nav-rail', selector: 'nav a[aria-label^="Marketplace"] img', count: 1 },
      { label: 'Título da página dentro do <main>', selector: 'main h1', text: 'Meus pedidos' },
      { label: 'Um card por pedido', selector: CARDS, count: PEDIDOS_INICIAIS.length },
    ],
    ...(theme === 'light'
      ? { figmaNode: FIGMA_NODE }
      : { referenceNote: 'O Figma 2017:5277 só tem o tema claro; o escuro é derivado (lacuna declarada) e julgado nas capturas.' }),
    notes: 'Wrapper do cenário: App.vue real com a rota /pedidos registrada no router de memória do preview. Capturado a 1x porque o export do Figma é 1x.',
  }
}

function estado(theme: Theme, id: string, state: string, extra: Partial<VisualScenario>): VisualScenario {
  return {
    ...pagina(theme),
    id: `${id}-${theme}`,
    label: `Meus pedidos: ${state}, ${theme}, desktop`,
    componentPath: 'src/components/PedidosPage.vue',
    component: pedidosPage,
    route: { path: '/pedidos' },
    state,
    referenceNote: 'O Figma 2017:5277 só desenha a lista com dados; estado julgado pelo texto dos requisitos.',
    ...extra,
  }
}

const SO_COM_PROPOSTAS = PEDIDOS_INICIAIS.filter((p) => (p.propostas?.total ?? 0) > 0)

const estados = (theme: Theme): VisualScenario[] => [
  estado(theme, 'pedidos-carregando', 'carregando', {
    mocks: [{ ...listaMock(PEDIDOS_INICIAIS), delayMs: 10_000 }],
    actions: [{ type: 'expect-count', selector: 'ul[aria-busy="true"] > li', count: 4 }],
    baselineActions: [],
    renderChecks: [
      { label: 'Lista em aria-busy com 4 cards esqueleto', selector: 'ul[aria-busy="true"][aria-label="Carregando pedidos"] > li', count: 4 },
      { label: '3 esqueletos de resumo', selector: 'div[aria-hidden="true"].grid > div', count: 3 },
      { label: 'Cabeçalho visível durante o carregamento', selector: 'h1', text: 'Meus pedidos' },
    ],
  }),
  estado(theme, 'pedidos-erro', 'erro', {
    mocks: [jsonMock(LISTA, { title: 'Erro interno', status: 500 }, 500)],
    actions: [{ type: 'expect-text', selector: '.p-message', value: 'Não foi possível carregar os pedidos.' }],
    baselineActions: [],
    renderChecks: [
      { label: 'Mensagem de erro', selector: '.p-message-error', text: 'Não foi possível carregar os pedidos.' },
      { label: 'Botão Tentar de novo', selector: '.p-message-error button:has-text("Tentar de novo")', count: 1 },
      { label: 'Sem cards nem resumo no erro', selector: 'section[aria-label="Resumo"]', count: 0 },
    ],
  }),
  estado(theme, 'pedidos-vazio', 'vazio', {
    mocks: [listaMock([])],
    actions: [{ type: 'expect-text', selector: '.p-message', value: 'Nenhum pedido publicado ainda.' }],
    baselineActions: [],
    renderChecks: [
      { label: 'Mensagem de lista vazia', selector: '.p-message', text: 'Nenhum pedido publicado ainda.' },
      { label: 'Filtros com contagem zero', selector: '.p-selectbutton[aria-label="Filtrar pedidos"]', text: 'Todos (0)' },
    ],
  }),
  estado(theme, 'pedidos-filtro-aguardando', 'filtro Aguardando', {
    mocks: [listaMock(PEDIDOS_INICIAIS)],
    actions: [esperaCards(4), { type: 'click', selector: filtro('Aguardando') }, esperaCards(1), { type: 'hover', selector: 'h1' }],
    baselineActions: [esperaCards(4)],
    renderChecks: [
      { label: 'Filtro Aguardando marcado', selector: '.p-selectbutton[aria-label="Filtrar pedidos"] .p-togglebutton-checked', text: 'Aguardando (1)' },
      { label: 'Só o pedido sem propostas', selector: CARDS, count: 1 },
      { label: 'Card filtrado é o de Montagem', selector: CARDS, text: 'Montagem de guarda-roupa de seis portas' },
      { label: 'Resumo continua sobre todos os pedidos', selector: 'section[aria-label="Resumo"] > div:nth-child(1)', text: 'Pedidos ativos 4' },
    ],
  }),
  estado(theme, 'pedidos-filtro-vazio', 'filtro sem resultado', {
    mocks: [listaMock(SO_COM_PROPOSTAS)],
    actions: [esperaCards(3), { type: 'click', selector: filtro('Aguardando') }, { type: 'expect-text', selector: '.p-message', value: 'Nenhum pedido neste filtro.' }, { type: 'hover', selector: 'h1' }],
    baselineActions: [esperaCards(3)],
    renderChecks: [
      { label: 'Mensagem de filtro vazio', selector: '.p-message', text: 'Nenhum pedido neste filtro.' },
      { label: 'Filtro Aguardando (0) marcado', selector: '.p-selectbutton[aria-label="Filtrar pedidos"] .p-togglebutton-checked', text: 'Aguardando (0)' },
      { label: 'Nenhum card', selector: CARDS, count: 0 },
    ],
  }),
  estado(theme, 'pedidos-filtro-com-propostas', 'filtro Com propostas', {
    mocks: [listaMock(PEDIDOS_INICIAIS)],
    actions: [esperaCards(4), { type: 'click', selector: filtro('Com propostas') }, esperaCards(3), { type: 'hover', selector: 'h1' }],
    baselineActions: [esperaCards(4)],
    renderChecks: [
      { label: 'Filtro Com propostas marcado', selector: '.p-selectbutton[aria-label="Filtrar pedidos"] .p-togglebutton-checked', text: 'Com propostas (3)' },
      { label: 'Três pedidos com propostas', selector: CARDS, count: 3 },
      { label: 'Sem o card sem propostas', selector: 'button:has-text("Editar pedido")', count: 0 },
    ],
  }),
  estado(theme, 'pedidos-perfil-profissional', 'perfil profissional', {
    localStorageSeed: { 'app-perfil': 'profissional' },
    mocks: [listaMock(PEDIDOS_INICIAIS)],
    actions: [esperaCards(4)],
    baselineActions: [esperaCards(4)],
    referenceNote: 'Perfil profissional não tem frame no Figma (lacuna declarada).',
    renderChecks: [
      { label: 'Título da área do profissional', selector: 'h1', text: 'Pedidos disponíveis' },
      { label: 'Seletor de perfil com Profissional marcado', selector: '.p-selectbutton[aria-label="Perfil"] .p-togglebutton-checked', text: 'Profissional' },
    ],
  }),
]

function detalhe(theme: Theme): VisualScenario {
  const pedido = PEDIDOS_INICIAIS[1]!
  return {
    ...pagina(theme),
    id: `pedido-detalhe-${theme}`,
    label: `Detalhe do pedido, ${theme}, desktop`,
    componentPath: 'src/components/PedidoDetalhePage.vue',
    component: () => import('../../src/components/PedidoDetalhePage.vue'),
    route: { path: `/pedidos/${pedido.id}`, params: { pedidoId: pedido.id } },
    mocks: [jsonMock(new RegExp(`/api/pedidos/${pedido.id}$`), pedido)],
    actions: [{ type: 'expect-text', selector: 'h1', value: pedido.titulo }],
    renderChecks: [{ label: 'Título do pedido', selector: 'h1', text: pedido.titulo }],
    referenceNote: 'Detalhe fora do escopo do frame 2017:5277; só regressão contra a base (agora na largura total do <main>).',
  }
}

export default [
  shellFigma('light'),
  shellFigma('dark'),
  lista('light'),
  lista('dark'),
  ...estados('light'),
  ...estados('dark'),
  detalhe('light'),
  detalhe('dark'),
]
