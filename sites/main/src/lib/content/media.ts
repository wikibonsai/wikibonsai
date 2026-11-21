// media manifest — maps a bare media filename to its source path, scanning every
// collection dir (both shared `_media/` folders and post-bundle dirs). Wikiembeds
// reference media by bare filename (![[foo.png]]), so a flat filename->path map
// matches that model. Served at /media/<filename> (see the Vite plugin).
//
// Plain Node module (no SvelteKit imports) so the Vite plugin can import it too.

import fs from 'fs';
import path from 'path';
import * as wikirefs from '@wikibonsai/wikirefs';
import { collections } from './config';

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

export const mediaManifest: Map<string, string> = (() => {
  const out = new Map<string, string>();
  for (const dir of [...new Set(collections.map((c) => c.dir))]) scan(dir, out);
  return out;
})();

/** served url for a media filename, or null if unknown (renders as a zombie link) */
export const mediaUrl = (fname: string): string | null =>
  mediaManifest.has(fname) ? `${MEDIA_ROUTE}/${encodeURIComponent(fname)}` : null;

export const isMediaName = (fname: string): boolean => wikirefs.isMedia(fname);
