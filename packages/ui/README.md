# sites-ui

Shared pieces of the WikiBonsai sites (`sites/*`): the site header (each site passes its own brand and links) and footer (the same WikiBonsai logo, social bar, link columns, and copyright on every site), the theme toggle, logo, social links and icons, markmap, coming-soon placeholder page, stores, url helpers, global styles, and the trees loader.

Each site imports these from source through the `$ui` alias in its `svelte.config.js` (`$ui` → `../../packages/ui/src`).
