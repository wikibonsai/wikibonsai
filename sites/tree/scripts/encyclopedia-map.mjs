// generates src/lib/data/concept-map.json: wikipedia title token → per-encyclopedia coverage
// (wikidata-derived); rerun when _content/tree/ gains new concepts: node scripts/encyclopedia-map.mjs

import { readdirSync, readFileSync, writeFileSync } from 'fs';

const TREES_DIR = '../../_content/tree';
const OUT = './src/lib/data/concept-map.json';
const WIKIPEDIA_URL_RGX = /https:\/\/en\.wikipedia\.org\/wiki\/([^()\s]*(?:\([^()\s]*\))?[^()\s]*)/g;
const BATCH_SIZE = 50;

// wikidata property → coverage field
const PROPERTIES = {
  P7554: 'eom',        // Encyclopedia of Mathematics article ID    ('Set_theory')
  P2812: 'mathworld',  // MathWorld ID                              ('SetTheory')
  P1417: 'britannica', // Encyclopædia Britannica Online ID         ('topic/set-theory')
  P3123: 'sep',        // Stanford Encyclopedia of Philosophy ID    ('set-theory')
};

const tokens = new Set();
for (const fname of readdirSync(TREES_DIR)) {
  if (!fname.endsWith('.md')) { continue; }
  const markdown = readFileSync(`${TREES_DIR}/${fname}`, 'utf8');
  for (const match of markdown.matchAll(WIKIPEDIA_URL_RGX)) {
    tokens.add(match[1]);
  }
}

const allTokens = [...tokens].sort();
const map = {};
const tally = { simple: 0, eom: 0, mathworld: 0, britannica: 0, sep: 0 };

for (let i = 0; i < allTokens.length; i += BATCH_SIZE) {
  const batch = allTokens.slice(i, i + BATCH_SIZE);
  const byNormTitle = new Map();
  for (const token of batch) {
    byNormTitle.set(decodeURIComponent(token).replace(/_/g, ' ').toLowerCase(), token);
  }
  const titlesParam = encodeURIComponent(batch.map((token) => decodeURIComponent(token).replace(/_/g, ' ')).join('|'));
  const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&sites=enwiki&titles=${titlesParam}&props=claims%7Csitelinks&sitefilter=enwiki%7Csimplewiki&format=json`;
  const res = await fetch(url, { headers: { 'user-agent': 'wikibonsai-encyclopedia-map (https://wikibonsai.io)' } });
  if (!res.ok) {
    throw new Error(`wikidata request failed: ${res.status} ${res.statusText}`);
  }
  const json = await res.json();
  if (json.error) {
    throw new Error(`wikidata api error: ${json.error.info}`);
  }
  for (const entity of Object.values(json.entities ?? {})) {
    const enTitle = entity.sitelinks?.enwiki?.title;
    const token = (enTitle !== undefined) ? byNormTitle.get(enTitle.toLowerCase()) : undefined;
    if (token === undefined) { continue; }
    const coverage = {};
    const simpleTitle = entity.sitelinks?.simplewiki?.title;
    if (simpleTitle !== undefined) {
      coverage.simple = simpleTitle;
      tally.simple++;
    }
    for (const [property, field] of Object.entries(PROPERTIES)) {
      const value = entity.claims?.[property]?.[0]?.mainsnak?.datavalue?.value;
      if (value !== undefined) {
        coverage[field] = value;
        tally[field]++;
      }
    }
    if (Object.keys(coverage).length > 0) {
      map[token] = coverage;
    }
  }
  console.log(`batch ${i / BATCH_SIZE + 1}/${Math.ceil(allTokens.length / BATCH_SIZE)}...`);
}

const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(OUT, JSON.stringify(sorted, null, 2) + '\n');
console.log(`concept-map.json generated: ${Object.keys(sorted).length}/${allTokens.length} concepts have coverage beyond wikipedia`);
console.log(Object.entries(tally).map(([k, v]) => `${k}=${v}`).join(' '));
