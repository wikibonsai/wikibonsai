// tendr-app installers served from this site's static/download/ folder.
// a platform with no files yet renders as "coming soon" instead of a link.

export type OS = 'macos' | 'windows' | 'linux';

export interface Installer {
  label: string;      // e.g. 'Universal .dmg'
  file: string;       // filename under static/download/
  sha256: string;
}

export interface Platform {
  os: OS;
  name: string;
  requirements: string;
  installers: Installer[];   // first one is the recommended download
}

export interface Release {
  version: string | null;    // null until the first public build ships
  notesUrl: string | null;
  platforms: Platform[];     // display order: Linux, macOS, Windows
}

export const release: Release = {
  version: null,
  notesUrl: null,
  platforms: [
    { os: 'linux',   name: 'Linux',   requirements: 'needs webkit2gtk 4.1', installers: [] },
    { os: 'macos',   name: 'macOS',   requirements: 'minimum version TBD', installers: [] },
    { os: 'windows', name: 'Windows', requirements: 'needs WebView2; minimum version TBD', installers: [] },
  ],
};

export function downloadHref(installer: Installer): string {
  return `/download/${installer.file}`;
}

export function detectOS(userAgent: string): OS | null {
  if (/Mac OS X|Macintosh/.test(userAgent) && !/iPhone|iPad/.test(userAgent)) return 'macos';
  if (/Windows/.test(userAgent)) return 'windows';
  if (/Linux/.test(userAgent) && !/Android/.test(userAgent)) return 'linux';
  return null;
}
