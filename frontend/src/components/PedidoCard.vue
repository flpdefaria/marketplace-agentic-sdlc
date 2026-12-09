<script setup lang="ts">
import { computed, type Component } from 'vue'
import Avatar from 'primevue/avatar'
import AvatarGroup from 'primevue/avatargroup'
import Button from 'primevue/button'
import Divider from 'primevue/divider'
import Tag from 'primevue/tag'
import Tooltip from 'primevue/tooltip'
import { ArrowRight, Calendar, Droplets, EllipsisVertical, Hammer, MapPin, PaintRoller, Wrench, Zap } from '@lucide/vue'
import type { Pedido } from '@/api/contract'
import { CARD_SURFACE } from '@/styles/cardStyles'
import { formatarData, formatarMoedaCompacta } from '@/utils/format'
import { iniciais } from '@/utils/pedidos'

/** Card de pedido da lista do cliente (Figma `_pedido-card-v2`, 2016:562). */
const props = defineProps<{ pedido: Pedido }>()

const vTooltip = Tooltip

type Severidade = 'info' | 'warn' | 'contrast' | 'secondary' | undefined

/** Cor e ícone da tag de categoria, como no Figma. `undefined` = severidade primary (padrão da Tag). */
const CATEGORIAS: Record<string, { severity: Severidade; icone: Component }> = {
  Pintura: { severity: undefined, icone: PaintRoller },
  Elétrica: { severity: 'warn', icone: Zap },
  'Montagem de móveis': { severity: 'contrast', icone: Hammer },
  Hidráulica: { severity: 'info', icone: Droplets },
}
const OUTRA_CATEGORIA = { severity: 'secondary' as Severidade, icone: Wrench }

const categoria = computed(() => CATEGORIAS[props.pedido.categoria] ?? OUTRA_CATEGORIA)
const resumo = computed(() => props.pedido.propostas)
const restantes = computed(() => resumo.value.total - resumo.value.profissionais.length)

const totalTexto = computed(() => (resumo.value.total === 1 ? '1 proposta' : `${resumo.value.total} propostas`))
const valorTexto = computed(() => {
  const menor = resumo.value.menorValor
  if (menor === null) return ''
  return resumo.value.total === 1 ? formatarMoedaCompacta(menor) : `a partir de ${formatarMoedaCompacta(menor)}`
})

/** Ações sem tela nem fluxo ainda: aparecem como no Figma, sem ação (aria-disabled mantém o foco). */
const EM_BREVE = 'Disponível em breve'
</script>

<template>
  <article :class="CARD_SURFACE" class="flex min-w-0 flex-col gap-4 p-6">
    <div class="flex items-center gap-2">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <Tag :value="pedido.categoria" :severity="categoria.severity" rounded class="icon-motion">
          <template #icon><component :is="categoria.icone" :size="12" aria-hidden="true" /></template>
        </Tag>
        <Tag v-if="resumo.novas > 0" value="Nova proposta" severity="success" rounded />
        <Tag v-if="pedido.urgente" value="Urgente" severity="danger" rounded />
      </div>
      <Button
        v-tooltip.top="EM_BREVE"
        text
        rounded
        severity="secondary"
        class="icon-motion"
        :aria-label="`Mais ações: ${pedido.titulo}`"
        aria-disabled="true"
      >
        <template #icon><EllipsisVertical :size="16" /></template>
      </Button>
    </div>

    <div class="flex flex-col gap-2">
      <h2 class="truncate text-lg leading-6 font-semibold text-color">
        <RouterLink :to="`/pedidos/${pedido.id}`" class="hover:underline focus-visible:outline-2 focus-visible:outline-primary">
          {{ pedido.titulo }}
        </RouterLink>
      </h2>
      <p class="line-clamp-2 text-sm text-muted-color">{{ pedido.descricao }}</p>
    </div>

    <div class="flex items-center gap-4 text-xs tracking-[0.02em] text-muted-color">
      <span class="inline-flex min-w-0 items-center gap-2"><MapPin :size="16" class="shrink-0" aria-hidden="true" /><span class="truncate">{{ pedido.cidade }}</span></span>
      <span class="inline-flex min-w-0 items-center gap-2"><Calendar :size="16" class="shrink-0" aria-hidden="true" /><span class="truncate">Publicado em {{ formatarData(pedido.criadoEm) }}</span></span>
    </div>

    <Divider />

    <div class="flex items-center gap-4">
      <AvatarGroup v-if="resumo.total > 0" aria-hidden="true">
        <!-- O avatar da esquerda fica por cima: mantém o recuo de -10px do Figma sem cobrir a 2ª inicial. -->
        <Avatar
          v-for="(nome, i) in resumo.profissionais"
          :key="nome"
          :label="iniciais(nome)"
          shape="circle"
          :title="nome"
          class="relative"
          :style="{ zIndex: resumo.profissionais.length + 1 - i }"
        />
        <Avatar v-if="restantes > 0" :label="`+${restantes}`" shape="circle" class="relative" :style="{ zIndex: 0 }" />
      </AvatarGroup>

      <div class="flex min-w-0 flex-1 flex-col gap-1 text-xs">
        <template v-if="resumo.total > 0">
          <p class="truncate font-semibold text-color">{{ totalTexto }}</p>
          <p class="truncate tracking-[0.02em] text-muted-color">{{ valorTexto }}</p>
        </template>
        <template v-else>
          <p class="truncate font-semibold text-color">Nenhuma proposta ainda</p>
          <p class="truncate tracking-[0.02em] text-muted-color">Profissionais da região já podem ver seu pedido</p>
        </template>
      </div>

      <Button v-if="resumo.total > 0" v-tooltip.top="EM_BREVE" label="Ver propostas" icon-pos="right" class="icon-motion" aria-disabled="true">
        <template #icon="{ class: classe }"><ArrowRight :size="16" :class="classe" /></template>
      </Button>
      <Button v-else v-tooltip.top="EM_BREVE" label="Editar pedido" severity="secondary" outlined aria-disabled="true" />
    </div>
  </article>
</template>
