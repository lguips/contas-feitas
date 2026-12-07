import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages serves 404.html for any path without a file. Making it a copy of the app
// lets the router open /financiamento on a reload or from a shared link.
function spaFallback(): Plugin {
  return {
    name: 'spa-fallback',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html']
      if (index?.type !== 'asset') return this.error('index.html is not in the bundle')

      this.emitFile({ type: 'asset', fileName: '404.html', source: index.source })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // The deploy workflow sets BASE_PATH to where GitHub Pages serves the site. It is empty
  // when that is the domain root, and Vite reads an empty base as relative: `||`, not `??`.
  base: process.env.BASE_PATH || '/',
  plugins: [vue(), vueDevTools(), tailwindcss(), spaFallback()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
