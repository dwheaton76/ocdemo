import { defineConfig } from 'vite';

export default defineConfig({
  base: '/ocdemo/',
  server: {
    host: true,
  },
  assetsInclude: ['**/*.wasm'],
});
