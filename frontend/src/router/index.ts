import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/pedidos' },
    { path: '/pedidos', name: 'pedidos', component: () => import('@/components/PedidosPage.vue') },
    { path: '/pedidos/:pedidoId', name: 'pedido', component: () => import('@/components/PedidoDetalhePage.vue') },
  ],
})
