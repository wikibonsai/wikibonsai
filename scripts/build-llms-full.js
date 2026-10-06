// generates llms-full.txt (all project docs concatenated) into the build output
// runs via postbuild; see https://llmstxt.org for the llms.txt convention

import { existsSync, readFileSync, writeFileSync } from 'fs';

const docs = [
  'README.md',
  'docs/PHILOSOPHY.md',
  'docs/USE.md',
  'docs/TERMS.md',
  'docs/DESIGN.md',
  'docs/INTEROP.md',
  'docs/SECURE.md',
  'docs/STORY.md',
  'docs/CITE.md',
  'docs/Q.md',
];

const outDir = 'build';
if (!existsSync(outDir)) {
  throw new Error(`build output '${outDir}' not found; run the site build first`);
}

const full = docs
  .map((path) => `<!-- source: ${path} -->\n\n${readFileSync(path, 'utf8').trim()}`)
  .join('\n\n---\n\n');

writeFileSync(`${outDir}/llms-full.txt`, full + '\n');
console.log(`llms-full.txt generated successfully. (${docs.length} docs)`);
