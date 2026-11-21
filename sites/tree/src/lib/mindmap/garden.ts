import type { GardenNode } from './adapter';
import * as wikirefs from '@wikibonsai/wikirefs';


// one tree item as the map names and links it
export interface TreeItem {
  ref: string;           // unique key in the garden (see `uniqueRef`)
  name: string;          // the concept as written: the wikilink filename, else the plain text
  url: string | null;    // the markdown link target, if the item has one
}

export interface TreeGarden {
  garden: GardenNode;
  items: Map<string, TreeItem>;
}

const BULLET_RGX: RegExp = /^( *)- (.+)$/;

// a tree file's nested markdown list as a garden: an item with children is
// an index file, a childless item a note (memory-den's GardenNode shape)
export function treeGarden(markdown: string): TreeGarden {
  const items: Map<string, TreeItem> = new Map();
  const seen: Map<string, number> = new Map();
  const roots: GardenNode[] = [];
  const stack: GardenNode[] = [];
  let unit: number = 0;
  markdown.split('\n').forEach((line: string, i: number): void => {
    if (line.trim().length === 0) { return; }
    const m: RegExpMatchArray | null = line.match(BULLET_RGX);
    if (m === null) { throw new Error(`tree garden: line ${i + 1} is not a list item: "${line}"`); }
    const indent: number = m[1].length;
    if (indent > 0 && unit === 0) { unit = indent; }
    const depth: number = (unit === 0) ? 0 : indent / unit;
    if (!Number.isInteger(depth) || depth > stack.length) {
      throw new Error(`tree garden: line ${i + 1} is indented ${indent} spaces, not a child of the line above`);
    }
    const item: TreeItem = parseItem(m[2], seen);
    items.set(item.ref, item);
    const node: GardenNode = { ref: item.ref, children: [] };
    stack.length = depth;
    if (depth === 0) { roots.push(node); } else { stack[depth - 1].children.push(node); }
    stack.push(node);
  });
  if (roots.length === 0) { throw new Error('tree garden: the tree has no items'); }
  if (roots.length === 1) { return { garden: roots[0], items }; }
  const root: TreeItem = { ref: uniqueRef('tree', seen), name: 'tree', url: null };
  items.set(root.ref, root);
  return { garden: { ref: root.ref, children: roots }, items };
}

// '[[[name]]](url)', '[[name]]', or plain text
function parseItem(text: string, seen: Map<string, number>): TreeItem {
  const found: wikirefs.ScanResult = wikirefs.scan(text, { kind: 'wikilink' });
  const link: wikirefs.ScanLink | undefined = found.wikirefs.find((ref: wikirefs.ScanRef): ref is wikirefs.ScanLink => ref.kind === 'wikilink');
  if (link === undefined) {
    const name: string = text.trim();
    return { ref: uniqueRef(name, seen), name, url: null };
  }
  const name: string = link.filename.text;
  const rest: string = text.slice(link.start + link.match.length);
  const url: string | null = (rest.startsWith('](') && rest.endsWith(')')) ? rest.slice(2, -1) : null;
  return { ref: uniqueRef(name, seen), name, url };
}

// a concept cited twice keeps its name; each citation after the first gets
// zero width spaces so the map (which keys and labels by ref) draws both
function uniqueRef(name: string, seen: Map<string, number>): string {
  const n: number = seen.get(name) ?? 0;
  seen.set(name, n + 1);
  return name + '​'.repeat(n);
}
