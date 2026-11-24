// generates llms-full.txt (all project docs concatenated) into the build output
// runs via postbuild; see https://llmstxt.org for the llms.txt convention

import { existsSync, readFileSync, writeFileSync } from 'fs';

// doc paths are relative to the repo root (this site lives in sites/main)
const repoRoot = '../..';
const docs = [
  'README.md',
  '_content/lore/PHILOSOPHY.md',
  '_content/lore/USE.md',
  '_content/lore/TERMS.md',
  '_content/lore/DESIGN.md',
  'docs/INTEROP.md',
  '_content/lore/SECURE.md',
  '_content/lore/STORY.md',
  '_content/lore/CITE.md',
  '_content/lore/Q.md',
];

const outDir = 'build';
if (!existsSync(outDir)) {
  throw new Error(`build output '${outDir}' not found; run the site build first`);
}

const full = docs
  .map((path) => `<!-- source: ${path} -->\n\n${readFileSync(`${repoRoot}/${path}`, 'utf8').trim()}`)
  .join('\n\n---\n\n');

writeFileSync(`${outDir}/llms-full.txt`, full + '\n');
console.log(`llms-full.txt generated successfully. (${docs.length} docs)`);
