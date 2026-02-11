import { fileURLToPath } from 'url';
import Aura from '@primevue/themes/aura';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  srcDir: 'app',
  serverDir: 'app/server',
  devtools: { enabled: true },
  ignore: ['../tmp/**/*', '../data/**/*'],
  app: {
    head: {
      htmlAttrs: {
        class: 'dark'
      }
    }
  },
  css: [
    'primeicons/primeicons.css'
  ],
  modules: [
    '@primevue/nuxt-module',
    '@nuxtjs/tailwindcss'
  ],
  primevue: {
    options: {
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: 'html.dark'
        }
      }
    }
  },
  alias: {
    '~': fileURLToPath(new URL('./app', import.meta.url)),
    '@': fileURLToPath(new URL('./app', import.meta.url)),
    '@services': fileURLToPath(new URL('./app/services', import.meta.url)),
    '@helpers': fileURLToPath(new URL('./app/helpers', import.meta.url)),
  },
  nitro: {
    imports: {
      dirs: ['./app/server/utils'],
    },
    esbuild: {
      options: {
        target: 'esnext'
      }
    },
    externals: {
      external: ['sqlite3']
    }
  }
})
