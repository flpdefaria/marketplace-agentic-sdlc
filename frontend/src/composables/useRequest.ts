import { shallowRef, watch, type WatchSource } from 'vue'
import { ApiError } from '@/api/client'

/**
 * Estado de uma leitura da API: `data`, `loading`, `error` e `reload`.
 * Com `source`, refaz a chamada quando ela muda (ex.: o `pedidoId` da rota).
 */
export function useRequest<T>(load: () => Promise<T>, source?: WatchSource<unknown>) {
  const data = shallowRef<T | null>(null)
  const loading = shallowRef(true)
  const error = shallowRef<ApiError | Error | null>(null)
  let current = 0

  async function reload() {
    const call = ++current
    loading.value = true
    error.value = null
    try {
      const result = await load()
      if (call === current) data.value = result
    } catch (e) {
      if (call === current) {
        data.value = null
        error.value = e instanceof Error ? e : new Error(String(e))
      }
    } finally {
      if (call === current) loading.value = false
    }
  }

  if (source) watch(source, reload, { immediate: true })
  else void reload()

  return { data, loading, error, reload }
}

/** `true` quando o erro é um 404 da API. */
export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}
