// media manifest: maps a bare media filename to its source path, scanning a site's
// content dirs (both shared `_media/` folders and post-bundle dirs). Wikiembeds
// reference media by bare filename (![[foo.png]]), so a flat filename->path map
// matches that model. Served at /media/<filename> (see contentMedia).
//
// Plain Node module (no SvelteKit imports) so a site's vite config can import it.

import fs from 'fs';
import path from 'path';
import type { Plugin } from 'vite';
import * as wikirefs from '@wikibonsai/wikirefs';

export const MEDIA_ROUTE: string = '/media';

export const MIME: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.pdf': 'application/pdf',
};

function scan(dir: string, out: Map<string, string>): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (e.name.startsWith('.') || e.name === '_drafts') continue; // keep _media, skip drafts/hidden
    const full: string = path.join(dir, e.name);
    if (e.isDirectory()) {
      scan(full, out);
    } else if (wikirefs.isMedia(e.name) && !out.has(e.name)) {
      out.set(e.name, full); // first occurrence wins on filename collision
    }
  }
}

/** every media file under the given dirs, by filename */
export function buildMediaManifest(dirs: string[]): Map<string, string> {
  const out: Map<string, string> = new Map();
  for (const dir of [...new Set(dirs)]) scan(dir, out);
  return out;
}

/** served url for a media filename, or null if unknown (renders as a zombie link) */
export const mediaUrl = (manifest: Map<string, string>, fname: string): string | null =>
  manifest.has(fname) ? `${MEDIA_ROUTE}/${encodeURIComponent(fname)}` : null;

export const isMediaName = (fname: string): boolean => wikirefs.isMedia(fname);

/** vite plugin serving the manifest's media: a dev middleware, plus asset
 *  emission into the static build output */
export function contentMedia(manifest: Map<string, string>): Plugin {
  const prefix: string = `${MEDIA_ROUTE}/`;
  return {
    name: 'content-media',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url: string = req.url ?? '';
        if (!url.startsWith(prefix)) return next();
        const fname: string = decodeURIComponent(url.slice(prefix.length).split('?')[0]);
        const file: string | undefined = manifest.get(fname);
        if (!file || !fs.existsSync(file)) return next();
        res.setHeader('Content-Type', MIME[path.extname(fname).toLowerCase()] ?? 'application/octet-stream');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        fs.createReadStream(file).pipe(res);
      });
    },
    generateBundle() {
      for (const [fname, file] of manifest) {
        try {
          this.emitFile({ type: 'asset', fileName: `media/${fname}`, source: fs.readFileSync(file) });
        } catch {
          /* unreadable media -> skip (renders as a zombie link) */
        }
      }
    },
  };
}
