import { sveltekit } from '@sveltejs/kit/vite';
import path from 'path';
import { defineConfig } from 'vite';
import { CONTENT_DIR } from '../../packages/ui/src/content/dir';
import { buildMediaManifest, contentMedia } from '../../packages/ui/src/content/media';

export default defineConfig({
  plugins: [
    // serves the help docs' media (![[foo.png]]) from their _media/ + bundle dirs
    contentMedia(buildMediaManifest([path.join(CONTENT_DIR, 'help')])),
    sveltekit(),
  ],
  // allows vite access to the repo's markdown dirs (../../_content) and the shared ui package
  server: {
    port: 5193,
    strictPort: true,
    fs: {
      allow: ['./', '../../_content', '../../packages']
    }
  },
  // bundle the local wikibonsai packages in ssr: their cjs builds hide re-exported
  // names from node's esm lexer, so externalizing them breaks prerender
  ssr: {
    noExternal: [/^@wikibonsai\//]
  },
});
