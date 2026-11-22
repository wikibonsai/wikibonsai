// the repo's content dir (_content/, next to sites/ and packages/), relative to a
// site's dir. Every site's collections live under it; WB_CONTENT_DIR moves it.
//
// Plain Node module (no SvelteKit imports) so a site's vite config can import it.

export const CONTENT_DIR: string = process.env.WB_CONTENT_DIR ?? '../../_content';
