import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import Icons from 'unplugin-icons/vite';
import { CONTENT_DIR } from '../../packages/ui/src/content/dir';
import { buildMediaManifest, contentMedia } from '../../packages/ui/src/content/media';

export default defineConfig({
  plugins: [
    // serves content media (![[foo.png]]) from the content's _media/ + bundle dirs
    contentMedia(buildMediaManifest([CONTENT_DIR])),
    sveltekit(),
    Icons({
      compiler: 'svelte',
    })
  ],
  // allows vite access to the repo's markdown dirs (../../_content) and the shared ui package
  server: {
    port: 5191,
    strictPort: true,
    fs: {
      allow: ['./', '../../_content', '../../packages']
    }
  },
  // bundle the local wikibonsai packages in ssr: their cjs builds hide re-exported
  // names from node's esm lexer, so externalizing them breaks prerender
  ssr: {
    noExternal: [/^@wikibonsai\//, 'marked-wikirefs', 'marked-caml']
  },
});
