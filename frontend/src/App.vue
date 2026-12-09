<script setup lang="ts">
import { computed, type Component } from 'vue'
import { useRoute } from 'vue-router'
import Avatar from 'primevue/avatar'
import Toast from 'primevue/toast'
import Tooltip from 'primevue/tooltip'
import { Bell, ClipboardList, House, MessageCircle, Moon, Settings, Sun, Users, Wallet } from '@lucide/vue'
import { useTheme } from '@/composables/useTheme'
import { usePerfil } from '@/composables/usePerfil'
import { iniciais } from '@/utils/pedidos'

/** Shell do app: nav-rail do Figma (2017:3691, layout IconOnly de 72px) + área principal. */
const vTooltip = Tooltip

const route = useRoute()
const { theme, toggleTheme } = useTheme()
const { nome } = usePerfil()

/** Destinos sem tela ainda: aparecem como no Figma, sem ação (aria-disabled mantém o foco e o tooltip). */
const DESTINOS_EM_BREVE: { label: string; icone: Component }[] = [
  { label: 'Mensagens', icone: MessageCircle },
  { label: 'Profissionais', icone: Users },
  { label: 'Pagamentos', icone: Wallet },
]
const RODAPE_EM_BREVE: { label: string; icone: Component }[] = [
  { label: 'Notificações', icone: Bell },
  { label: 'Ajustes', icone: Settings },
]

const emPedidos = computed(() => route.path.startsWith('/pedidos'))
const rotuloTema = computed(() => (theme.value === 'dark' ? 'Tema claro' : 'Tema escuro'))

const ITEM = 'icon-motion flex size-12 items-center justify-center rounded-md text-color transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
const ITEM_HOVER = 'hover:bg-surface-200 dark:hover:bg-surface-800'
const ITEM_SELECIONADO = 'bg-primary text-primary-contrast hover:bg-primary-emphasis'
const ITEM_EM_BREVE = `${ITEM} ${ITEM_HOVER} cursor-not-allowed`
</script>

<template>
  <div class="flex min-h-screen bg-surface-0 text-color dark:bg-surface-950">
    <nav
      aria-label="Navegação principal"
      class="sticky top-0 flex h-screen w-[72px] shrink-0 flex-col items-center gap-2 bg-surface-50 pb-3 dark:bg-surface-900"
    >
      <div class="flex h-16 w-full items-center justify-center px-3">
        <RouterLink to="/" aria-label="Marketplace – início" class="flex size-12 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-primary">
          <img src="/images/shell/logomark.svg" alt="" width="32" height="32" />
        </RouterLink>
      </div>

      <ul class="flex w-full min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-0.5">
        <li>
          <button v-tooltip.right="'Início (em breve)'" type="button" aria-label="Início" aria-disabled="true" :class="ITEM_EM_BREVE">
            <House :size="24" :stroke-width="1.5" />
          </button>
        </li>
        <li>
          <RouterLink
            v-tooltip.right="'Pedidos'"
            to="/pedidos"
            aria-label="Pedidos"
            :aria-current="emPedidos ? 'page' : undefined"
            :class="[ITEM, emPedidos ? ITEM_SELECIONADO : ITEM_HOVER]"
          >
            <ClipboardList :size="24" :stroke-width="1.5" />
          </RouterLink>
        </li>
        <li v-for="item in DESTINOS_EM_BREVE" :key="item.label">
          <button v-tooltip.right="`${item.label} (em breve)`" type="button" :aria-label="item.label" aria-disabled="true" :class="ITEM_EM_BREVE">
            <component :is="item.icone" :size="24" :stroke-width="1.5" />
          </button>
        </li>
      </ul>

      <ul class="flex w-full flex-col gap-2 px-3">
        <li>
          <button v-tooltip.right="rotuloTema" type="button" :aria-label="rotuloTema" :class="[ITEM, ITEM_HOVER]" @click="toggleTheme">
            <Sun v-if="theme === 'dark'" :size="24" :stroke-width="1.5" />
            <Moon v-else :size="24" :stroke-width="1.5" />
          </button>
        </li>
        <li v-for="item in RODAPE_EM_BREVE" :key="item.label">
          <button v-tooltip.right="`${item.label} (em breve)`" type="button" :aria-label="item.label" aria-disabled="true" :class="ITEM_EM_BREVE">
            <component :is="item.icone" :size="24" :stroke-width="1.5" />
          </button>
        </li>
      </ul>

      <div class="w-full px-4"><div class="h-px bg-surface-200 dark:bg-surface-700"></div></div>

      <div class="flex size-12 items-center justify-center">
        <Avatar v-tooltip.right="nome" :label="iniciais(nome)" shape="circle" :aria-label="`Perfil de demonstração: ${nome}`" />
      </div>
    </nav>

    <main class="min-w-0 flex-1 px-10 py-8">
      <RouterView />
    </main>
    <Toast position="bottom-right" />
  </div>
</template>
