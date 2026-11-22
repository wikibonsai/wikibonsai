import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import adapter from '@sveltejs/adapter-static';
import preprocess from 'svelte-preprocess';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: [
    preprocess({}),
    vitePreprocess({})
  ],

  kit: {
    adapter: adapter({
      pages: 'build',
      assets: 'build',
      fallback: undefined,
      precompress: false,
      strict: true
    }),
    // components, stores, and styles shared by the sites (packages/ui)
    alias: {
      $ui: '../../packages/ui/src',
    },
    // missing in-page anchors (links to unwritten sections) warn; broken pages
    // and assets still fail the build.
    prerender: {
      handleMissingId: 'warn'
    },
  }
};

export default config;
