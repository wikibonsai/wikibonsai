// the sites' origins, and the docs routes they link across
// (`yarn dev` at the repo root points the origins at the local dev servers)

export const URL_MAIN   : string = import.meta.env.VITE_URL_MAIN ?? 'https://wikibonsai.io';
export const URL_TEND   : string = import.meta.env.VITE_URL_TEND ?? 'https://tend.wikibonsai.io';
// main's lore docs: the overview and the knowledge bonsai
export const ROUTE_LORE : string = '/lore';
// tend's help docs: the app and the cli
export const ROUTE_HELP : string = '/help';
