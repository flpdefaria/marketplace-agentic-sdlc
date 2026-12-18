<script setup lang="ts">
import { computed, ref } from 'vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import { Send } from '@lucide/vue'
import { api } from '@/api/client'
import type { PedidoId } from '@/api/contract'
import { usePerfil } from '@/composables/usePerfil'
import { useRequest } from '@/composables/useRequest'
import { formatarMoeda } from '@/utils/format'

const props = defineProps<{ pedidoId: PedidoId }>()
const { perfil, nome } = usePerfil()
const { data: propostas, reload } = useRequest(() => api.listarPropostas(props.pedidoId), () => props.pedidoId)

const valor = ref('')
const mensagem = ref('')
const enviando = ref(false)

const ordenadas = computed(() => [...(propostas.value ?? [])].sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)))

function iniciais(n: string) {
  return n
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
}

async function enviar() {
  enviando.value = true
  try {
    // DEMO do artigo 2: bug proposital, "1.500" vira 1.5
    await api.enviarProposta(props.pedidoId, { valor: parseFloat(valor.value), mensagem: mensagem.value, profissional: nome.value })
    valor.value = ''
    mensagem.value = ''
    await reload()
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <section
    v-if="perfil === 'profissional'"
    aria-labelledby="titulo-enviar"
    class="flex flex-col gap-4 rounded-lg border border-surface-200 dark:border-surface-800 bg-surface-0 dark:bg-surface-900 p-6"
  >
    <h2 id="titulo-enviar" class="text-lg font-semibold text-color">Enviar proposta</h2>
    <form class="flex flex-col gap-4" @submit.prevent="enviar">
      <label class="flex flex-col gap-1.5 text-sm text-color">Valor (R$)
        <InputText v-model="valor" inputmode="decimal" placeholder="0,00" class="max-w-48" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm text-color">Mensagem
        <Textarea v-model="mensagem" rows="3" auto-resize />
      </label>
      <Button type="submit" label="Enviar proposta" :loading="enviando" class="w-fit">
        <template #icon><Send :size="16" /></template>
      </Button>
    </form>
  </section>

  <section
    v-else
    aria-labelledby="titulo-recebidas"
    class="flex flex-col gap-4 rounded-lg border border-surface-200 dark:border-surface-800 bg-surface-0 dark:bg-surface-900 p-6"
  >
    <h2 id="titulo-recebidas" class="text-lg font-semibold text-color">Propostas recebidas</h2>
    <ul aria-label="Propostas recebidas" class="flex flex-col divide-y divide-surface-200 dark:divide-surface-800">
      <li v-for="p in ordenadas" :key="p.id" class="flex gap-3 py-3">
        <Avatar :label="iniciais(p.profissional)" shape="circle" />
        <div class="flex flex-1 flex-col gap-1">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <span class="font-medium text-color">{{ p.profissional }}</span>
            <span class="font-semibold text-color">{{ formatarMoeda(p.valor) }}</span>
          </div>
          <span class="text-xs text-muted-color"> Enviada agora</span>
          <p class="text-sm text-color">{{ p.mensagem }}</p>
        </div>
      </li>
    </ul>
  </section>
</template>
