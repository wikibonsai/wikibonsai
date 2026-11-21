import type { Reroute } from '@sveltejs/kit';
import type { Tree } from '$ui/data/trees';
import { trees } from '$lib/data/trees';


// '/<concept>' renders the tree that holds the concept; tree pages themselves never reroute
export const reroute: Reroute = ({ url }) => {
  const treeRoutes: Set<string> = new Set(trees.map((tree: Tree): string => tree.route));
  const translated: Record<string, string> = {};
  trees.map((tree: Tree) => {
    tree.concepts.forEach((concept: string) => {
      const conceptPath: string = `/${concept}`;
      if (!treeRoutes.has(conceptPath)) {
        translated[conceptPath] = tree.route;
      }
    });
  });
  if (Object.keys(translated).includes(url.pathname)) {
    return translated[url.pathname];
  }
  return null;
};
