import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Builds what other projects get when they install this package: the
 * bnb-spellbook command and the library behind it, in dist-cli/. Every
 * dependency, the spell data, and the app's CSS are bundled in, so the
 * output runs on Node with nothing else installed.
 */
export default defineConfig({
  plugins: [react()],
  ssr: { noExternal: true },
  build: {
    ssr: true,
    outDir: 'dist-cli',
    emptyOutDir: true,
    target: 'node20',
    minify: false,
    rollupOptions: {
      input: {
        index: 'src/standalone.tsx',
        'bnb-spellbook': 'scripts/bnbSpellbook.mjs',
      },
      output: {
        format: 'es',
        entryFileNames: '[name].mjs',
        chunkFileNames: 'chunks/[name]-[hash].mjs',
      },
    },
  },
})
