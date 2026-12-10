import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' hace que la app funcione en GitHub Pages (https://USUARIO.github.io/rioalerta-sd/)
// sin importar el nombre del repositorio.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { chunkSizeWarningLimit: 1000 }
});
