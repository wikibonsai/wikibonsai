// thin server-load helpers so each collection's +page.server.ts stays tiny.

import { error } from '@sveltejs/kit';
import type { Doc, DocMeta } from './types';
import { toMeta } from './index';

/** prerender entry generator: one entry per doc slug */
export function entriesFor(docs: Doc[]): () => { slug: string }[] {
  return () => docs.map((d) => ({ slug: d.slug }));
}

/** single-doc loader: 404 if the slug isn't found */
export function loadDoc(docs: Doc[]): (event: { params: { slug: string } }) => { doc: Doc } {
  return ({ params }) => {
    const doc: Doc | undefined = docs.find((d) => d.slug === params.slug);
    if (doc === undefined) {
      throw error(404, 'Not found');
    }
    return { doc };
  };
}

/** index loader: the collection's docs as lightweight metas */
export function loadList(docs: Doc[], label: string, route: string): () => { metas: DocMeta[]; label: string; route: string } {
  return () => ({ metas: docs.map(toMeta), label, route });
}
