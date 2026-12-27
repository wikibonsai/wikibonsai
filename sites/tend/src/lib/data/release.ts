// tendr-app installers. each file is an asset of the GitHub release
// `wikibonsai/tendr-app` v<version>. a platform has one installer, which the
// pages link to through this site's counting route (netlify/functions/download.ts):
// the route adds one to the platform's count and then redirects to the asset.
// a platform's other formats link straight to the release and are not counted.

export type OS = 'macos' | 'windows' | 'linux';

export interface Installer {
  label: string;      // e.g. 'Universal .dmg'
  file: string;       // the asset's filename on the GitHub release
  sha256: string;     // hex digest of the file; '' hides the checksum line
}

export interface Platform {
  os: OS;
  name: string;
  yours: string;                 // tag on the visitor's own card, e.g. 'for your Mac'
  requirements: string;
  installer: Installer;          // the counted download
  otherFormats: Installer[];     // linked straight to the release asset
  note: string | null;           // a caution under the installer, followed by a link to URL_ISSUES; null renders none
}

export interface Release {
  version: string;
  stage: string | null;      // shown beside the version on the download page, e.g. 'Public beta'; null shows none
  notesUrl: string;
  checksumsUrl: string;      // SHA256SUMS.txt on the release: every asset's digest
  platforms: Platform[];     // data order: Linux, macOS, Windows; platformOrder() leads with the visitor's
}

export const VERSION: string = '0.1.0';
export const URL_RELEASE: string = `https://github.com/wikibonsai/tendr-app/releases/tag/v${VERSION}`;
export const URL_RELEASE_ASSETS: string = `https://github.com/wikibonsai/tendr-app/releases/download/v${VERSION}`;
export const URL_ISSUES: string = 'https://github.com/wikibonsai/tendr-app/issues';

// sha256 digests of the release assets, as listed in SHA256SUMS.txt on the release
export const SHA256_LINUX_APPIMAGE: string = '4e5610c249d16afaa863f8ae4916d49c8cbb07542e20bdcc60eee023061c2e00';
export const SHA256_LINUX_DEB: string = 'c84cbcd949b6d546af6c1869fb13d6cf6f4b3a47425da5799009ede2d761ecbc';
export const SHA256_LINUX_RPM: string = '8504e396ed7ef40b68f9d2a97a4c9a7466e5b315ddb7a97b7013a79b6d4e4a40';
export const SHA256_MACOS_DMG: string = 'c50d090a8c20561534daa8d90a093ee0963b7cecb8478edd8bf9509c092bbe37';
export const SHA256_WINDOWS_SETUP_EXE: string = '61aa3c8c436e45642db5e097b75b40466bd7b925a14ebebc094991bcaf901f76';
export const SHA256_WINDOWS_MSI: string = '4843d74a33ff7776cfeef765671baef0d45e82018dad927ed49f2288fa8c7af6';

const NOTE_NEW_PLATFORM: string = 'New on this platform: please report anything odd.';

export const release: Release = {
  version: VERSION,
  stage: 'Public beta',
  notesUrl: URL_RELEASE,
  checksumsUrl: `${URL_RELEASE_ASSETS}/SHA256SUMS.txt`,
  platforms: [
    {
      os: 'linux',
      name: 'Linux',
      yours: 'for your Linux machine',
      requirements: 'x86_64, needs webkit2gtk 4.1',
      installer: { label: 'AppImage (x86_64)', file: `tendr_${VERSION}_amd64.AppImage`, sha256: SHA256_LINUX_APPIMAGE },
      otherFormats: [
        { label: '.deb', file: `tendr_${VERSION}_amd64.deb`,    sha256: SHA256_LINUX_DEB },
        { label: '.rpm', file: `tendr-${VERSION}-1.x86_64.rpm`, sha256: SHA256_LINUX_RPM },
      ],
      note: NOTE_NEW_PLATFORM,
    },
    {
      os: 'macos',
      name: 'macOS',
      yours: 'for your Mac',
      requirements: 'Mac with Apple silicon or Intel (macOS 11 or later)',
      installer: { label: 'Universal .dmg', file: `tendr_${VERSION}_universal.dmg`, sha256: SHA256_MACOS_DMG },
      otherFormats: [],
      note: 'The dmg is universal and runs natively on Apple silicon and Intel Macs. Intel Macs are untested so far: please report anything odd.',
    },
    {
      os: 'windows',
      name: 'Windows',
      yours: 'for your PC',
      requirements: 'Windows 10 or 11, 64-bit (installs WebView2 if missing)',
      installer: { label: 'Installer (.exe, 64-bit)', file: `tendr_${VERSION}_x64-setup.exe`, sha256: SHA256_WINDOWS_SETUP_EXE },
      otherFormats: [
        { label: '.msi', file: `tendr_${VERSION}_x64_en-US.msi`, sha256: SHA256_WINDOWS_MSI },
      ],
      note: NOTE_NEW_PLATFORM,
    },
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

/** the platforms with the visitor's own first; null keeps the data order */
export function platformOrder(visitor: OS | null): Platform[] {
  const yours: Platform[] = release.platforms.filter((p: Platform): boolean => p.os === visitor);
  const others: Platform[] = release.platforms.filter((p: Platform): boolean => p.os !== visitor);
  return yours.concat(others);
}
