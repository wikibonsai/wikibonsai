import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    sveltekit(),
  ],
  // allows vite access to the shared ui package
  server: {
    port: 5193,
    strictPort: true,
    fs: {
      allow: ['./', '../../packages']
    }
  },
});
