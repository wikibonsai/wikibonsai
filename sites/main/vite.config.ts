import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';
import Icons from 'unplugin-icons/vite';
import fs from 'node:fs';
import path from 'node:path';
import { mediaManifest, MIME, MEDIA_ROUTE } from './src/lib/content/media';

// serves content media (![[foo.png]]) from the collections' _media/ + bundle dirs:
// a dev middleware, plus asset emission into the static build output.
function contentMedia(): Plugin {
  const prefix = `${MEDIA_ROUTE}/`;
  return {
    name: 'content-media',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? '';
        if (!url.startsWith(prefix)) return next();
        const fname = decodeURIComponent(url.slice(prefix.length).split('?')[0]);
        const file = mediaManifest.get(fname);
        if (!file || !fs.existsSync(file)) return next();
        res.setHeader('Content-Type', MIME[path.extname(fname).toLowerCase()] ?? 'application/octet-stream');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        fs.createReadStream(file).pipe(res);
      });
    },
    generateBundle() {
      for (const [fname, file] of mediaManifest) {
        try {
          this.emitFile({ type: 'asset', fileName: `media/${fname}`, source: fs.readFileSync(file) });
        } catch {
          /* unreadable media -> skip (renders as a zombie link) */
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [
    contentMedia(),
    sveltekit(),
    Icons({
      compiler: 'svelte',
    })
  ],
  // allows vite access to the site's markdown dirs (./_content) and the shared ui package
  server: {
    port: 5191,
    strictPort: true,
    fs: {
      allow: ['./', '../../packages']
    }
  },
  // bundle the local wikibonsai packages in ssr: their cjs builds hide re-exported
  // names from node's esm lexer, so externalizing them breaks prerender
  ssr: {
    noExternal: [/^@wikibonsai\//, 'marked-wikirefs', 'marked-caml']
  },
});
