import { lore, loreNav } from '$lib/content';
import { entriesFor, loadDoc } from '$ui/content/route';

export const entries = entriesFor(lore);

export const load = (event: { params: { slug: string } }) => ({ ...loadDoc(lore)(event), nav: loreNav });
