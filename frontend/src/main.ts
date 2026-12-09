import { createApp } from 'vue'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'

import './style.css'
import App from './App.vue'
import { router } from './router'
import { AppPreset, DARK_MODE_CLASS } from './plugins/primevue-preset'

createApp(App)
  .use(PrimeVue, { theme: { preset: AppPreset, options: { darkModeSelector: `.${DARK_MODE_CLASS}` } } })
  .use(ToastService)
  .use(router)
  .mount('#app')
