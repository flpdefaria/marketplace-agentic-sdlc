import { ref } from 'vue'
import { DARK_MODE_CLASS, THEME_STORAGE_KEY } from '@/plugins/primevue-preset'

export type Theme = 'light' | 'dark'

function readTheme(): Theme {
  return document.documentElement.classList.contains(DARK_MODE_CLASS) ? 'dark' : 'light'
}

const theme = ref<Theme>(readTheme())

export function useTheme() {
  function setTheme(next: Theme) {
    theme.value = next
    document.documentElement.classList.toggle(DARK_MODE_CLASS, next === 'dark')
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      /* storage bloqueado: a classe já foi aplicada */
    }
  }

  function toggleTheme() {
    setTheme(theme.value === 'dark' ? 'light' : 'dark')
  }

  return { theme, setTheme, toggleTheme }
}
