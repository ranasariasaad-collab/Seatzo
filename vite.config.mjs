import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'

// Express owns HTML, authentication and the 3D scripts. Vite builds page styles only.
export default defineConfig({
  plugins: [tailwindcss()],
  publicDir: 'frontend/public',
  build: {
    outDir: 'frontend/public/ui',
    copyPublicDir: false,
    emptyOutDir: true,
    cssCodeSplit: true,
    rolldownOptions: {
      input: Object.fromEntries(['welcome', 'stadium', 'events', 'login'].map(name =>
        [name, resolve('frontend/styles', name + '.css')])),
      output: { assetFileNames: '[name][extname]' }
    }
  }
})
