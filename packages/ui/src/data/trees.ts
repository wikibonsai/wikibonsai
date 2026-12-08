import fs from 'fs';
import path from 'path';
import { browser } from '$app/environment';


// trees are read with fs at build time, so this module is server-only
if (browser) {
  throw new Error(`trees can only be imported server-side`);
}

// a 'bonsai tree' / 'knowledge tree': one markdown file in a trees dir
export interface Tree {
  fname: string;      // the filename (basename) of the markdown file ('_index' for the index tree)
  route: string;      // where the tree renders: `${baseUrl}/` for the index, else `${baseUrl}/${slug}`
  slug: string;       // '' for the index tree, else the fname
  title: string;      // 'index' for the index tree, else the fname
  markdown: string;   // the file content
  concepts: string[]; // the [[wikitext]] link targets
}

// reads every markdown file in 'dir' as a tree; 'baseUrl' prefixes each route
// ('' on the tree site itself, the tree site's origin for other sites)
export function loadTrees(dir: string, baseUrl: string): Tree[] {
  return fs.readdirSync(dir)
           .filter((file: string): boolean => path.extname(file) === '.md')
           .sort()
           .map((file: string): Tree => {
             const fname: string = path.basename(file, '.md');
             const isIndex: boolean = (fname === '_index');
             const slug: string = isIndex ? '' : fname;
             const markdown: string = fs.readFileSync(path.join(dir, file), 'utf-8');
             const concepts: string[] = (markdown.match(/\[\[([^[\]]+?)\]\]/g) || [])
                                          .map((concept: string): string => concept.slice(2, -2));
             return {
               fname,
               route: isIndex ? `${baseUrl}/` : `${baseUrl}/${slug}`,
               slug,
               title: isIndex ? 'index' : fname,
               markdown,
               concepts,
             };
           });
}
