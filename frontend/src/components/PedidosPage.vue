<script setup lang="ts">
import { computed, ref } from 'vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import Skeleton from 'primevue/skeleton'
import Tooltip from 'primevue/tooltip'
import { ArrowUpDown, ClipboardList, Hourglass, Inbox, Plus, RotateCw } from '@lucide/vue'
import PedidoCard from './PedidoCard.vue'
import ResumoCard from './ResumoCard.vue'
import { usePedidos } from '@/composables/usePedidos'
import { PERFIS, usePerfil, type Perfil } from '@/composables/usePerfil'
import { CARD_SURFACE } from '@/styles/cardStyles'
import { filtrarPedidos, opcoesDeFiltro, resumirPedidos, type FiltroPedidos } from '@/utils/pedidos'

const { data: pedidos, loading, error, reload } = usePedidos()
const { perfil, setPerfil } = usePerfil()

const vTooltip = Tooltip
const EM_BREVE = 'Disponível em breve'

const titulo = computed(() => (perfil.value === 'cliente' ? 'Meus pedidos' : 'Pedidos disponíveis'))
const subtitulo = computed(() =>
  perfil.value === 'cliente'
    ? 'Compare as propostas recebidas e contrate o profissional certo para cada pedido.'
    : 'Escolha um pedido para ver os detalhes e enviar uma proposta.',
)

function onPerfil(value: Perfil | null) {
  // SelectButton desmarca ao clicar na opção ativa; o perfil é sempre obrigatório.
  if (value) setPerfil(value)
}

const filtro = ref<FiltroPedidos>('todos')
function onFiltro(value: FiltroPedidos | null) {
  if (value) filtro.value = value
}

const lista = computed(() => pedidos.value ?? [])
const opcoes = computed(() => opcoesDeFiltro(pedidos.value))
const visiveis = computed(() => filtrarPedidos(lista.value, filtro.value))
const resumo = computed(() => resumirPedidos(lista.value))
</script>

<template>
  <section class="flex flex-col gap-6">
    <header class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <h1 class="truncate text-2xl font-semibold text-color">{{ titulo }}</h1>
          <p class="truncate text-sm text-muted-color">{{ subtitulo }}</p>
        </div>
        <div class="flex min-h-10 items-center gap-2">
          <SelectButton
            :model-value="perfil"
            :options="PERFIS"
            option-label="label"
            option-value="value"
            :allow-empty="false"
            aria-label="Perfil"
            @update:model-value="onPerfil"
          />
          <Button v-tooltip.bottom="EM_BREVE" label="Novo pedido" class="icon-motion" aria-disabled="true">
            <template #icon><Plus :size="16" /></template>
          </Button>
        </div>
      </div>

      <div class="flex items-center gap-6 rounded-md bg-surface-50 p-4 dark:bg-surface-900">
        <div class="flex min-h-10 min-w-0 flex-1 flex-wrap items-center gap-2">
          <SelectButton
            :model-value="filtro"
            :options="opcoes"
            option-label="label"
            option-value="value"
            :allow-empty="false"
            aria-label="Filtrar pedidos"
            @update:model-value="onFiltro"
          />
        </div>
        <div class="flex min-h-10 items-center justify-end gap-2">
          <Button v-tooltip.bottom="EM_BREVE" label="Mais recentes" severity="secondary" outlined class="icon-motion" aria-disabled="true">
            <template #icon><ArrowUpDown :size="16" /></template>
          </Button>
        </div>
      </div>
    </header>

    <template v-if="loading">
      <div class="grid grid-cols-3 gap-6" aria-hidden="true">
        <div v-for="n in 3" :key="n" :class="CARD_SURFACE" class="flex items-center gap-4 p-6">
          <Skeleton size="3rem" />
          <div class="flex flex-1 flex-col gap-2"><Skeleton width="50%" /><Skeleton width="30%" height="2rem" /><Skeleton width="70%" /></div>
        </div>
      </div>
      <ul class="grid grid-cols-2 items-start gap-6" aria-busy="true" aria-label="Carregando pedidos">
        <li v-for="n in 4" :key="n" :class="CARD_SURFACE" class="flex flex-col gap-4 p-6">
          <Skeleton width="25%" />
          <Skeleton width="60%" height="1.5rem" />
          <Skeleton width="90%" />
          <Skeleton width="40%" />
        </li>
      </ul>
    </template>

    <Message v-else-if="error" severity="error">
      <div class="flex flex-wrap items-center gap-3">
        <span>Não foi possível carregar os pedidos.</span>
        <Button label="Tentar de novo" size="small" severity="secondary" outlined class="icon-motion" @click="reload">
          <template #icon><RotateCw :size="14" /></template>
        </Button>
      </div>
    </Message>

    <Message v-else-if="!lista.length" severity="secondary">Nenhum pedido publicado ainda.</Message>

    <div v-else class="flex flex-col gap-8">
      <section class="grid grid-cols-3 gap-6" aria-label="Resumo">
        <ResumoCard
          rotulo="Pedidos ativos"
          :valor="resumo.ativos"
          apoio="Em andamento ou aguardando propostas"
          :icone="ClipboardList"
          :destaque="resumo.urgentes ? { texto: resumo.urgentes === 1 ? '1 urgente' : `${resumo.urgentes} urgentes`, severity: 'danger' } : undefined"
        />
        <ResumoCard
          rotulo="Propostas recebidas"
          :valor="resumo.propostasRecebidas"
          apoio="Desde a publicação dos seus pedidos"
          :icone="Inbox"
          :destaque="resumo.propostasHoje ? { texto: `+${resumo.propostasHoje} hoje`, severity: 'success' } : undefined"
        />
        <ResumoCard
          rotulo="Aguardando sua resposta"
          :valor="resumo.aguardandoResposta"
          apoio="Propostas que esperam sua decisão"
          :icone="Hourglass"
          :destaque="resumo.aguardandoResposta ? { texto: 'Responder', severity: 'warn' } : undefined"
        />
      </section>

      <Message v-if="!visiveis.length" severity="secondary">Nenhum pedido neste filtro.</Message>

      <ul v-else class="grid grid-cols-2 items-start gap-6" aria-label="Pedidos">
        <li v-for="pedido in visiveis" :key="pedido.id" class="min-w-0">
          <PedidoCard :pedido="pedido" />
        </li>
      </ul>
    </div>
  </section>
</template>
