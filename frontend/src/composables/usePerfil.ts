import { computed, ref } from 'vue'

/**
 * Perfil de demonstração (não é autenticação): escolhe a área do app.
 * Os nomes são personagens fictícios usados como autor das ações.
 */
export type Perfil = 'cliente' | 'profissional'

export const PERFIL_STORAGE_KEY = 'app-perfil'

export const PERFIS: { value: Perfil; label: string; nome: string }[] = [
  { value: 'cliente', label: 'Cliente', nome: 'Ana Ribeiro' },
  { value: 'profissional', label: 'Profissional', nome: 'Eduardo Lima' },
]

function lerPerfil(): Perfil {
  try {
    const salvo = localStorage.getItem(PERFIL_STORAGE_KEY)
    if (salvo === 'cliente' || salvo === 'profissional') return salvo
  } catch {
    /* storage bloqueado */
  }
  return 'cliente'
}

const perfil = ref<Perfil>(lerPerfil())

export function usePerfil() {
  function setPerfil(next: Perfil) {
    perfil.value = next
    try {
      localStorage.setItem(PERFIL_STORAGE_KEY, next)
    } catch {
      /* storage bloqueado: vale só nesta aba */
    }
  }

  const nome = computed(() => PERFIS.find((p) => p.value === perfil.value)!.nome)

  return { perfil, nome, setPerfil }
}
