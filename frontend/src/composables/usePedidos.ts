import { toValue, type MaybeRefOrGetter } from 'vue'
import { api } from '@/api/client'
import type { PedidoId } from '@/api/contract'
import { useRequest } from './useRequest'

export function usePedidos() {
  return useRequest(() => api.listarPedidos())
}

export function usePedido(pedidoId: MaybeRefOrGetter<PedidoId>) {
  return useRequest(() => api.obterPedido(toValue(pedidoId)), () => toValue(pedidoId))
}
