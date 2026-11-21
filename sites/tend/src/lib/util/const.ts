// urls

////
// local routes
export const ROUTE_ROOT          : string = '/';
export const ROUTE_DOWNLOAD      : string = '/download';
////
// external urls
// sites
// (`yarn dev` at the repo root points these at the local dev servers)
export const URL_ROOT            : string = import.meta.env.VITE_URL_MAIN ?? 'https://wikibonsai.io';
export const URL_DOCS_APP        : string = `${URL_ROOT}/doc`;
// distribution
export const URL_NPM_CLI         : string = 'https://www.npmjs.com/package/tendr-cli';
export const URL_VSCODE_PLUGIN   : string = 'https://marketplace.visualstudio.com/items?itemName=manunamz.vscode-tendr';
// repos
export const URL_REPO_SKILL      : string = 'https://github.com/wikibonsai/tendr-skill';
export const URL_REPO_WIKIBONSAI : string = 'https://github.com/wikibonsai/wikibonsai';
export const URL_GITHUB_ORG      : string = 'https://github.com/wikibonsai';
////
// licensing (null until ruled: no license name renders)
export const LICENSE_NAME        : string | null = null;
