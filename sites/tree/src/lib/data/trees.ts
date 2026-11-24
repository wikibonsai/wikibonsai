import type { Tree } from '$ui/data/trees';
import { loadTrees } from '$ui/data/trees';


// an index line linking to another tree on this site: '<indent>- [[[name]]](/<slug>)'
const RGX_TREE_LINK: RegExp = /^(\s*)- \[\[\[([^\]]+)\]\]\]\(\/([^)]+)\)\s*$/;
// a tree's root line names its concept: '- [[name]]' or '- [[[name]]](url)'
const RGX_ROOT_NAME: RegExp = /^- \[\[\[?([^\]]+)\]\]/;

// the index with every tree it links to grafted in place, so the whole tree reads on one page and every
// leaf opens an encyclopedia: a tree whose root is the linked concept replaces the line, any other nests under it
export function graftTrees(index: Tree, all: Tree[]): Tree {
  const lines: string[] = index.markdown.split('\n').flatMap((line: string): string[] => {
    const link: RegExpMatchArray | null = line.match(RGX_TREE_LINK);
    if (link === null) { return [line]; }
    const [, indent, name, slug] = link;
    const tree: Tree | undefined = all.find((t: Tree): boolean => t.slug === slug);
    if (tree === undefined) { throw new Error(`trees: the index links '${name}' to '/${slug}', which is no tree`); }
    const body: string[] = tree.markdown.trimEnd().split('\n');
    const root: string | undefined = body[0].match(RGX_ROOT_NAME)?.[1];
    if (root === name) { return body.map((l: string): string => indent + l); }
    return [`${indent}- [[${name}]]`, ...body.map((l: string): string => `${indent}  ${l}`)];
  });
  return { ...index, markdown: lines.join('\n') };
}

// the trees render at the site root: '/' is the index tree (every tree grafted in), '/<slug>' each other tree
const loaded: Tree[] = loadTrees('../../_content/tree', '');
export const trees: Tree[] = loaded.map((tree: Tree): Tree => (tree.slug === '') ? graftTrees(tree, loaded) : tree);
