import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import adapter from '@sveltejs/adapter-static';
import preprocess from 'svelte-preprocess';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  extensions: ['.svelte', '.md'],

  // Consult https://kit.svelte.dev/docs/integrations#preprocessors
  // for more information about preprocessors
  preprocess: [
    preprocess({
      // this is for things like tailwind..
      // postcss: true,
    }),
    vitePreprocess({})
  ],

  kit: {
    // from: https://kit.svelte.dev/docs/adapter-static#usage
    adapter: adapter({
      // default options are shown. On some platforms
      // these options are set automatically — see below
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
    // missing in-page anchors (links to unwritten sections, like placeholder
    // citations) warn; broken pages and assets still fail the build.
    prerender: {
      handleMissingId: 'warn'
    },
  }
};

export default config;
