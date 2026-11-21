import type { Tree } from '$ui/data/trees';
import { loadTrees } from '$ui/data/trees';


// the trees render at the site root: '/' is the index tree, '/<slug>' each other tree
export const trees: Tree[] = loadTrees('./trees', '');
