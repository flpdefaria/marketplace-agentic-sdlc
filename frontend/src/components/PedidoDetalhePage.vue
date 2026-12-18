<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Button from 'primevue/button'
import Message from 'primevue/message'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { ArrowLeft, Calendar, MapPin, RotateCw, User } from '@lucide/vue'
import { usePedido } from '@/composables/usePedidos'
import { isNotFound } from '@/composables/useRequest'
import { formatarData } from '@/utils/format'
import PropostasPedido from './PropostasPedido.vue'

const route = useRoute()
const pedidoId = computed(() => String(route.params.pedidoId))
const { data: pedido, loading, error, reload } = usePedido(pedidoId)
</script>

<template>
  <section class="flex flex-col gap-6">
    <RouterLink to="/pedidos" class="icon-motion inline-flex w-fit items-center gap-1.5 text-sm text-muted-color hover:text-color">
      <ArrowLeft :size="16" aria-hidden="true" />Voltar para os pedidos
    </RouterLink>

    <div v-if="loading" aria-busy="true" aria-label="Carregando pedido" class="flex flex-col gap-3">
      <Skeleton width="50%" height="2rem" />
      <Skeleton width="30%" />
      <Skeleton height="5rem" />
    </div>

    <Message v-else-if="isNotFound(error)" severity="warn">Pedido não encontrado.</Message>

    <Message v-else-if="error" severity="error">
      <div class="flex flex-wrap items-center gap-3">
        <span>Não foi possível carregar o pedido.</span>
        <Button label="Tentar de novo" size="small" severity="secondary" outlined class="icon-motion" @click="reload">
          <template #icon><RotateCw :size="14" /></template>
        </Button>
      </div>
    </Message>

    <article
      v-else-if="pedido"
      class="flex flex-col gap-4 rounded-lg border border-surface-200 dark:border-surface-800 bg-surface-0 dark:bg-surface-900 p-6"
    >
      <header class="flex flex-wrap items-start justify-between gap-3">
        <h1 class="text-2xl font-semibold text-color">{{ pedido.titulo }}</h1>
        <Tag :value="pedido.categoria" severity="secondary" />
      </header>
      <div class="flex flex-wrap gap-4 text-sm text-muted-color">
        <span class="inline-flex items-center gap-1.5"><User :size="14" aria-hidden="true" />{{ pedido.cliente }}</span>
        <span class="inline-flex items-center gap-1.5"><MapPin :size="14" aria-hidden="true" />{{ pedido.cidade }}</span>
        <span class="inline-flex items-center gap-1.5"><Calendar :size="14" aria-hidden="true" />Publicado em {{ formatarData(pedido.criadoEm) }}</span>
      </div>
      <p class="whitespace-pre-line text-color">{{ pedido.descricao }}</p>
    </article>

    <PropostasPedido v-if="pedido" :pedido-id="pedido.id" />
  </section>
</template>
