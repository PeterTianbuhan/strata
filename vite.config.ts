import { defineConfig } from 'vite'

// Intentionally target a single, offline-capable file. No textures, fonts
// or runtime modules should have to be fetched by the exhibition.
export default defineConfig({
  base:'./',
  build:{
    target:'es2022',
    modulePreload:false,
    chunkSizeWarningLimit:1024,
    rollupOptions:{output:{inlineDynamicImports:true}}
  }
})
