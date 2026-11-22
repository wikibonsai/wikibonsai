import { help, helpNav } from '$lib/content';
import { entriesFor, loadDoc } from '$ui/content/route';

export const entries = entriesFor(help);

export const load = (event: { params: { slug: string } }) => ({ ...loadDoc(help)(event), nav: helpNav });
