import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    sveltekit(),
  ],
  // allows vite access to the trees dir and the shared ui package
  server: {
    port: 5192,
    strictPort: true,
    fs: {
      allow: ['./', '../../packages']
    }
  },
});
