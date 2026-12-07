import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

import { toolPaths } from './src/router/paths.ts'

// GitHub Pages only knows files. It serves financiamento.html for /financiamento, so a copy
// of the app per tool makes a reload or a shared link answer 200. Any other path gets
// 404.html, also a copy, and the router shows the not found page.
function htmlPerRoute(): Plugin {
  return {
    name: 'html-per-route',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html']
      if (index?.type !== 'asset') return this.error('index.html is not in the bundle')

      const pages = ['404', ...Object.values(toolPaths).map((path) => path.slice(1))]
      for (const page of pages) {
        this.emitFile({ type: 'asset', fileName: `${page}.html`, source: index.source })
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // The deploy workflow sets BASE_PATH to where GitHub Pages serves the site. It is empty
  // when that is the domain root, and Vite reads an empty base as relative: `||`, not `??`.
  base: process.env.BASE_PATH || '/',
  plugins: [vue(), vueDevTools(), tailwindcss(), htmlPerRoute()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
