<script setup lang="ts">
import type { Component } from 'vue'
import Tag from 'primevue/tag'
import { CARD_SURFACE } from '@/styles/cardStyles'

/** Indicador de resumo da página "Meus pedidos" (Figma `_resumo-card`, 2016:623). */
defineProps<{
  rotulo: string
  valor: number
  apoio: string
  icone: Component
  /** Tag de tendência ou alerta ao lado do valor; omitida quando não há o que destacar. */
  destaque?: { texto: string; severity: 'success' | 'warn' | 'danger' }
}>()
</script>

<template>
  <div :class="CARD_SURFACE" class="icon-motion flex min-w-0 items-center gap-4 p-6">
    <div class="flex size-12 shrink-0 items-center justify-center rounded-lg bg-highlight" aria-hidden="true">
      <component :is="icone" :size="24" :stroke-width="1.5" />
    </div>
    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <p class="truncate text-xs text-muted-color">{{ rotulo }}</p>
      <div class="flex items-center gap-2">
        <p class="text-[2rem] leading-10 font-semibold tracking-[-0.02em] text-color">{{ valor }}</p>
        <Tag v-if="destaque" :value="destaque.texto" :severity="destaque.severity" rounded />
      </div>
      <p class="truncate text-xs tracking-[0.02em] text-muted-color">{{ apoio }}</p>
    </div>
  </div>
</template>
