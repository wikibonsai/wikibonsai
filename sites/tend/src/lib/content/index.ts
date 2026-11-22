// tend's content: the help docs, rendered by the shared loader ($ui/content/load).
// Wikirefs also resolve to main's lore docs, as absolute urls.

import type { Content } from '$ui/content/load';
import { loadContent } from '$ui/content/load';
import type { Doc, NavGroup } from '$ui/content/types';
import { collections } from './config';

const content: Content = await loadContent({ collections, trees: [] });

export const help: Doc[] = content.collection('help');
export const helpNav: NavGroup[] = content.nav('help');
