// counts tendr-app downloads, then sends the visitor on to the installer.
// GET /download/<os> adds one to the key `<os>/<version>` in the Netlify Blobs
// store `downloads`, then answers 302 to the GitHub release asset named in
// src/lib/data/release.ts. the owner reads the counts in the Netlify UI: the
// project's Data & Storage > Blobs page, store `downloads`, one blob per key
// holding its count as a JSON number. a failed count is logged and the redirect
// still goes out. nothing about the visitor is stored. the read then write is
// not atomic, so two downloads in the same instant can lose one count.
import { getStore } from '@netlify/blobs';
import type { Store } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';
import { assetUrl, release } from '../../src/lib/data/release';
import type { Platform } from '../../src/lib/data/release';

const STORE_NAME: string = 'downloads';

export default async function download(req: Request, context: Context): Promise<Response> {
  const os: string | undefined = context.params.os;
  const platform: Platform | undefined = release.platforms.find((p: Platform): boolean => p.os === os);
  if (!platform || !platform.installer) {
    return new Response('no tendr installer for this platform', { status: 404 });
  }
  await addOne(`${platform.os}/${release.version}`);
  return new Response(null, {
    status: 302,
    headers: {
      'Location': assetUrl(platform.installer),
      'Cache-Control': 'no-store',
    },
  });
}

async function addOne(key: string): Promise<void> {
  try {
    const store: Store = getStore({ name: STORE_NAME, consistency: 'strong' });
    const current: unknown = await store.get(key, { type: 'json' });
    const count: number = currentCount(current, key);
    await store.set(key, JSON.stringify(count + 1));
  } catch (err: unknown) {
    // the download goes ahead; the miss shows in the function log
    console.error(`download count failed for ${STORE_NAME}/${key}:`, err);
  }
}

// a missing key is zero downloads; any stored value other than a number is corrupt
function currentCount(stored: unknown, key: string): number {
  if (stored === null) return 0;
  if (typeof stored === 'number') return stored;
  throw new Error(`blob ${STORE_NAME}/${key} holds ${JSON.stringify(stored)}, not a number`);
}

// Netlify reads the route statically at build time, so it is a literal: ROUTE_DOWNLOAD_OS + '/:os'
export const config: Config = {
  path: '/download/:os',
  method: 'GET',
};
