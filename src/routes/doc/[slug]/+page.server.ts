import { error } from '@sveltejs/kit';
import { docs, toMeta } from '$lib/content';
import { entriesFor } from '$lib/content/route';

export const entries = entriesFor(docs);

export const load = ({ params }: { params: { slug: string } }) => {
  const doc = docs.find((d) => d.slug === params.slug);
  if (doc === undefined) {
    throw error(404, 'Not found');
  }
  return { doc, metas: docs.map(toMeta) };
};
