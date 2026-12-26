// tendr-app installers. each file is an asset of the GitHub release
// `wikibonsai/tendr-app` v<version>. the pages link to this site's counting
// route (netlify/functions/download.ts), which adds one to the platform's
// count and then redirects to the asset. a platform with no installer yet
// renders as "coming soon" instead of a link.

export type OS = 'macos' | 'windows' | 'linux';

export interface Installer {
  label: string;      // e.g. 'Apple silicon .dmg'
  file: string;       // the asset's filename on the GitHub release
  sha256: string;     // hex digest of the file; '' hides the checksum line
}

export interface Platform {
  os: OS;
  name: string;
  requirements: string;
  installer: Installer | null;   // null renders "coming soon"
}

export interface Release {
  version: string;
  notesUrl: string;
  platforms: Platform[];     // display order: Linux, macOS, Windows
}

export const VERSION: string = '0.1.0';
export const URL_RELEASE: string = `https://github.com/wikibonsai/tendr-app/releases/tag/v${VERSION}`;
export const URL_RELEASE_ASSETS: string = `https://github.com/wikibonsai/tendr-app/releases/download/v${VERSION}`;
// the release lead fills this from `shasum -a 256 tendr_0.1.0_aarch64.dmg`
export const SHA256_MACOS_AARCH64_DMG: string = '60cdedd3a5b56a43156a4d310a1fc321ebe9cf793cd566574eebcc1e478f3661';

export const release: Release = {
  version: VERSION,
  notesUrl: URL_RELEASE,
  platforms: [
    { os: 'linux',   name: 'Linux',   requirements: 'needs webkit2gtk 4.1', installer: null },
    { os: 'macos',   name: 'macOS',   requirements: 'Mac with Apple silicon (macOS 11 or later)',
      installer: { label: 'Apple silicon .dmg', file: `tendr_${VERSION}_aarch64.dmg`, sha256: SHA256_MACOS_AARCH64_DMG } },
    { os: 'windows', name: 'Windows', requirements: 'needs WebView2; minimum version TBD', installer: null },
  ],
};

// the counting route, `/download/<os>`, answered by netlify/functions/download.ts
export const ROUTE_DOWNLOAD_OS: '/download' = '/download';

/** this site's counting route for a platform's installer */
export function downloadHref(platform: Platform): string {
  return `${ROUTE_DOWNLOAD_OS}/${platform.os}`;
}

/** the GitHub release asset an installer is served from */
export function assetUrl(installer: Installer): string {
  return `${URL_RELEASE_ASSETS}/${installer.file}`;
}

export function detectOS(userAgent: string): OS | null {
  if (/Mac OS X|Macintosh/.test(userAgent) && !/iPhone|iPad/.test(userAgent)) return 'macos';
  if (/Windows/.test(userAgent)) return 'windows';
  if (/Linux/.test(userAgent) && !/Android/.test(userAgent)) return 'linux';
  return null;
}
