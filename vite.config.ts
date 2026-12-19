import { defineConfig } from 'vite'
import { copyFileSync } from 'node:fs'

export default defineConfig(({ mode }) => ({
  build: {
    outDir: mode === 'admin' ? 'dist/admin' : 'dist/mobile',
    copyPublicDir: mode !== 'admin',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/@firebase/firestore')) return 'firestore'
          if (id.includes('node_modules/@firebase/')) return 'firebase'
          if (id.includes('node_modules/leaflet/')) return 'leaflet'
        },
      },
    },
  },
  esbuild: { jsx: 'automatic' },
  plugins: [
    {
      name: 'entry',
      transformIndexHtml: {
        order: 'pre',
        handler: (html) =>
          html.replace(
            'mobile.tsx',
            mode === 'admin' ? 'admin.tsx' : 'mobile.tsx',
          ),
      },
    },
    {
      name: 'admin-favicon',
      apply: 'build',
      closeBundle() {
        if (mode === 'admin') {
          copyFileSync(
            'public/favicon.svg',
            'dist/admin/favicon.svg',
          )
        }
      },
    },
  ],
}))