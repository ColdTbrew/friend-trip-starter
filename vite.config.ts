import { defineConfig } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'

// maplibre-gl only runs in the browser; keep its 1.4 MB out of the Worker bundle.
const stubMaplibreOnServer = (): Plugin => ({
  name: 'stub-maplibre-ssr',
  enforce: 'pre',
  resolveId(id) {
    if (id === 'maplibre-gl' && this.environment?.name !== 'client') return '\0maplibre-stub'
  },
  load(id) {
    if (id === '\0maplibre-stub') return 'export default {}'
  },
})

export default defineConfig({
  server: { port: 3000 },
  resolve: { tsconfigPaths: true },
  plugins: [
    stubMaplibreOnServer(),
    tailwindcss(),
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    tanstackStart(),
    viteReact(),
  ],
})
