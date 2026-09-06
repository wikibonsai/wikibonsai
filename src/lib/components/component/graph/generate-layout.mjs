#!/usr/bin/env node
// ======================================================================
// generate-layout.mjs — builds the frozen WikiBonsai graph layout.
//
//   node generate-layout.mjs > wikibonsai-graph.json
//
// Everything here is deterministic (seeded PRNG + hashed jitter), so the same
// inputs always produce byte-identical output. Run it once, commit the JSON,
// and the client never runs any of this — it just renders the coordinates.
// Change SEED or LAYOUT to explore a different shape.
// ======================================================================

const SEED = 20240905;

const LAYOUT = {
  // zones, top to bottom: tree (strict hierarchy) → web (network) → spurs (single links) → stars
  treeDepth: 4,                 // hierarchical levels 0..treeDepth
  fanout: [5, 3, 2, 2, 2],      // children per node at each tree level
  keepProb: [1, 1, 1, 1, 0.8],  // deterministic thinning per level
  webLevels: [26, 30, 34],      // web-zone nodes per level (levels treeDepth+1 …)
  webLinks: 2,                  // nearest-neighbour links per web node (also the minimum degree)
  webHubs: 5,                   // better-connected nodes so the network has structure
  webHubLinks: 6,               // links per hub
  leafBridges: 0.85,            // share of the tree's last level that connects down into the web
  spurs: 52,                    // single-link nodes under the web
  drips: 0.45,                  // share of the lowest web level that sprouts an extra thread
  molecules: [3, 5, 4, 6, 3, 4, 5],   // loose chained groups in the spur band (nodes each)
  isolates: 900,                // the star field
  starSpan: 16,                 // how many levelDists the field falls below the base
  starSpread: 3.4,              // horizontal spread × the cone's base radius
  levelDist: 60,                // world units per level
  treeSpacing: 1.55,            // vertical spacing of tree levels (× levelDist)
  webSpacing: 1.3,              // vertical spacing of web levels (× levelDist)
  dotSpacing: 7,                // world units between dots on dotted links
};

// ---------- deterministic randomness ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
function hash01(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

// ---------- 1. nodes ----------
const C = LAYOUT;
const treeDepth = C.treeDepth, maxDepth = treeDepth + C.webLevels.length;
const nodes = [], links = []; let idCounter = 0;
const root = { id: 'n' + idCounter++, treeDepth: 0, treeParent: null };
nodes.push(root);
{
  const queue = [root];
  while (queue.length) {
    const parent = queue.shift();
    if (parent.treeDepth >= treeDepth) continue;
    for (let i = 0; i < C.fanout[parent.treeDepth]; i++) {
      if (rand() > C.keepProb[parent.treeDepth]) continue;
      const child = { id: 'n' + idCounter++, treeDepth: parent.treeDepth + 1, treeParent: parent.id };
      nodes.push(child); links.push({ source: parent.id, target: child.id, type: 'tree' }); queue.push(child);
    }
  }
}
C.webLevels.forEach((count, li) => {
  for (let i = 0; i < count; i++) nodes.push({ id: 'n' + idCounter++, treeDepth: treeDepth + 1 + li, isWeb: true, idx: i, level: treeDepth + 1 + li });
});
for (let i = 0; i < C.spurs; i++) nodes.push({ id: 'n' + idCounter++, treeDepth: maxDepth + 1, isSpur: true, idx: i });
C.molecules.forEach((size, mi) => {
  for (let i = 0; i < size; i++) nodes.push({ id: 'n' + idCounter++, treeDepth: maxDepth + 2, isMol: true, mol: mi, idx: i, molSize: size });
});
const stars = [];
for (let i = 0; i < C.isolates; i++) stars.push({ idx: i, id: 's' + i });

const nodeMap = {}; nodes.forEach(n => { nodeMap[n.id] = n; });
const kids = {}; links.forEach(l => { (kids[l.source] = kids[l.source] || []).push(l.target); });

// ---------- 2. geometry of the cone ----------
const levelDist = C.levelDist, ringStep = levelDist * 0.9;
const R = d => ringStep * (d <= treeDepth ? d : treeDepth + (d - treeDepth) * 0.8);
const Y = d => d <= treeDepth ? d * levelDist * C.treeSpacing : (treeDepth * C.treeSpacing + (d - treeDepth) * C.webSpacing) * levelDist;
const golden = Math.PI * (3 - Math.sqrt(5));
const spurDepth = maxDepth + 1.3, isolateDepth = maxDepth + 2.5;

// sunburst wedges: each subtree owns an angular span proportional to its leaf count
const leafCount = {};
(function countLeaves(id) { const k = kids[id] || []; if (!k.length) return (leafCount[id] = 1); let s = 0; k.forEach(c => { s += countLeaves(c); }); return (leafCount[id] = s); })('n0');
const angle = {};
(function assign(id, a0, a1) {
  angle[id] = (a0 + a1) / 2;
  const k = kids[id] || []; const total = k.reduce((s, c) => s + leafCount[c], 0) || 1;
  let a = a0; k.forEach(c => { const span = (a1 - a0) * leafCount[c] / total; assign(c, a, a + span); a += span; });
})('n0', 0, Math.PI * 2);

// ---------- 3. placement ----------
const webNodes = nodes.filter(n => n.isWeb), spurs = nodes.filter(n => n.isSpur);
nodes.forEach(n => {
  if (n.isMol) {
    const M = C.molecules.length, mi = n.mol;
    const cd = spurDepth - 0.25 + (mi + 0.5) / M * (isolateDepth - spurDepth + 0.6);
    const cth = mi * (2 * Math.PI / M) + 0.9, cr = R(maxDepth) * (mi % 2 ? 0.68 : 0.36);
    const cx = cr * Math.cos(cth), cz = cr * Math.sin(cth), cy = -(Y(cd) + (hash01('moly' + mi) - 0.5) * 0.4 * levelDist);
    const t = (n.idx + 0.5) / n.molSize, phi = Math.acos(1 - 2 * t), th = n.idx * golden + mi + hash01(n.id + 'a') * 1.2;
    const rr = levelDist * (0.75 + 0.7 * hash01(n.id + 'r'));
    n.x = cx + rr * Math.sin(phi) * Math.cos(th); n.y = cy + rr * Math.cos(phi); n.z = cz + rr * Math.sin(phi) * Math.sin(th);
  } else if (n.isSpur) {
    const i = n.idx, N = spurs.length;
    n.lower = i % 3 === 2;
    const depth = n.lower ? isolateDepth : spurDepth;
    const th = i * golden + 1.1, rr = R(depth) * 0.95 * Math.sqrt((i + 0.5) / N);
    n.x = rr * Math.cos(th); n.z = rr * Math.sin(th); n.y = -(Y(depth) + (hash01(n.id + 'y') - 0.5) * 0.45 * levelDist);
  } else if (n.isWeb) {
    const i = n.idx, N = C.webLevels[n.level - treeDepth - 1];
    const th = i * golden + n.level * 0.7, rr = R(n.level) * Math.sqrt((i + 0.5) / N);
    n.x = rr * Math.cos(th); n.z = rr * Math.sin(th); n.y = -(Y(n.level) + (hash01(n.id + 'y') - 0.5) * levelDist * 0.6);
  } else {
    const d = n.treeDepth;
    if (d === 0) { n.x = 0; n.y = 0; n.z = 0; return; }
    const th = angle[n.id] + (hash01(n.id) - 0.5) * 0.3;
    const rr = R(d) * (0.18 + 0.82 * Math.sqrt(hash01(n.id + 'r')));
    n.x = rr * Math.cos(th); n.z = rr * Math.sin(th); n.y = -(Y(d) + (hash01(n.id + 'y') - 0.5) * levelDist * 0.4);
  }
});
// stars: a deep field below the base (thinning with depth) plus a quarter strewn around the structure
stars.forEach(s => {
  const i = s.idx, N = stars.length, around = i % 4 === 3, th = i * golden + 0.4;
  const baseR = R(isolateDepth) * C.starSpread;
  if (around) {
    const t = hash01(s.id + 'h'); s.t = 0.6 * t;
    const rr = baseR * (0.55 + 0.45 * hash01(s.id + 'r'));
    s.x = rr * Math.cos(th); s.z = rr * Math.sin(th) * 1.4; s.y = -(t * (Y(isolateDepth) + C.starSpan * levelDist * 0.5));
  } else {
    const t = Math.pow((i + 0.5) / N, 1.25); s.t = t;
    const rr = baseR * (0.25 + 0.75 * t) * Math.sqrt(hash01(s.id + 'r'));
    s.x = rr * Math.cos(th); s.z = rr * Math.sin(th) * 1.3; s.y = -(Y(isolateDepth) + t * C.starSpan * levelDist + (hash01(s.id + 'y') - 0.5) * 0.6 * levelDist);
  }
  s.mag = hash01(s.id + 'm');
});

// ---------- 4. wiring ----------
const seen = new Set(links.map(l => l.source + '|' + l.target));
const addLink = (a, b, extra) => {
  if (a === b || seen.has(a + '|' + b) || seen.has(b + '|' + a)) return false;
  seen.add(a + '|' + b); links.push({ source: a, target: b, type: 'web', ...extra }); return true;
};
const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const nearest = (n, pool, k) => pool.filter(m => m !== n).sort((a, b) => dist3(a, n) - dist3(b, n)).slice(0, k);
// web mesh: k nearest across the zone, one link to the level below, a few hubs, minimum degree
webNodes.forEach(n => nearest(n, webNodes, C.webLinks).forEach(m => addLink(n.id, m.id, { zone: 'web' })));
webNodes.forEach(n => { const below = webNodes.filter(m => m.level === n.level + 1); if (below.length) addLink(n.id, nearest(n, below, 1)[0].id, { zone: 'web' }); });
{
  const hubStride = Math.floor(webNodes.length / C.webHubs);
  for (let h = 0; h < C.webHubs; h++) {
    const hub = webNodes[h * hubStride + Math.floor(hubStride / 2)];
    hub.isHub = true;
    nearest(hub, webNodes, C.webHubLinks).forEach(m => addLink(hub.id, m.id, { zone: 'web' }));
  }
  const degree = {};
  links.forEach(l => { if (l.zone === 'web') { degree[l.source] = (degree[l.source] || 0) + 1; degree[l.target] = (degree[l.target] || 0) + 1; } });
  webNodes.forEach(n => {
    let need = C.webLinks - (degree[n.id] || 0);
    for (const m of nearest(n, webNodes, C.webLinks * 3)) {
      if (need <= 0) break;
      if (addLink(n.id, m.id, { zone: 'web' })) { need--; }
    }
  });
}
// bridges: the whole first web level hangs off tree leaves, and most leaves reach down too
const leaves = nodes.filter(n => !n.isWeb && !n.isSpur && !n.isMol && n.treeDepth === treeDepth);
const upperWeb = webNodes.filter(n => n.level === treeDepth + 1);
upperWeb.forEach(n => addLink(n.id, nearest(n, leaves, 1)[0].id, { zone: 'bridge' }));
{
  const bridged = new Set(links.filter(l => l.zone === 'bridge').flatMap(l => [l.source, l.target]));
  leaves.forEach(n => { if (!bridged.has(n.id) && hash01(n.id + 'lb') <= C.leafBridges) addLink(n.id, nearest(n, upperWeb, 1)[0].id, { zone: 'bridge' }); });
}
// molecules: open chains in nearest-neighbour order
C.molecules.forEach((size, mi) => {
  const mem = nodes.filter(n => n.isMol && n.mol === mi);
  const order = [mem[0]]; const rest = mem.slice(1);
  while (rest.length) { const last = order[order.length - 1]; rest.sort((a, b) => dist3(a, last) - dist3(b, last)); order.push(rest.shift()); }
  for (let i = 1; i < order.length; i++) addLink(order[i - 1].id, order[i].id, { zone: 'spur' });
});
// spurs: single threads hanging off the web (some two long), lower ones chained off upper ones
const lowerWeb = webNodes.filter(n => n.level === maxDepth);
const upperSpurs = spurs.filter(n => !n.lower), lowerSpurs = spurs.filter(n => n.lower);
upperSpurs.forEach((n, i) => {
  if (i % 5 === 4) addLink(n.id, nearest(n, upperSpurs.filter(m => m !== n), 1)[0].id, { zone: 'spur' });
  else addLink(n.id, nearest(n, lowerWeb, 1)[0].id, { zone: 'spur' });
});
lowerSpurs.forEach((n, i) => {
  if (i % 4 === 3) { addLink(n.id, lowerSpurs[i - 1].id, { zone: 'spur' }); return; }
  if (i % 4 === 2) return;
  addLink(n.id, nearest(n, upperSpurs, 1)[0].id, { zone: 'spur' });
});
// drips: the web's underside frays into extra threads
lowerWeb.forEach(n => {
  if (hash01(n.id + 'drip') > C.drips) return;
  const cands = nearest(n, upperSpurs, 3);
  addLink(n.id, cands[cands.length - 1].id, { zone: 'spur' });
});
// a couple of molecules tethered by a single thread
[1, 4].forEach(mi => {
  const mem = nodes.filter(n => n.isMol && n.mol === mi);
  if (mem.length) addLink(mem[0].id, nearest(mem[0], upperSpurs, 1)[0].id, { zone: 'spur' });
});
// per-node web-link count (drives node size) and per-link dot count (drives dotted rendering)
{
  const webCount = {};
  links.forEach(l => { if (l.type === 'web') { webCount[l.source] = (webCount[l.source] || 0) + 1; webCount[l.target] = (webCount[l.target] || 0) + 1; } });
  nodes.forEach(n => { n.webLinkCount = webCount[n.id] || 0; });
  links.forEach(l => {
    if (l.zone !== 'web' && l.zone !== 'spur') return;
    const len = dist3(nodeMap[l.source], nodeMap[l.target]) * 1.08;
    l.dots = Math.max(3, Math.min(18, Math.round(len / C.dotSpacing)));
  });
}

// ---------- 5. output ----------
const r1 = v => Math.round(v * 10) / 10;
let minY = Infinity, maxY = -Infinity, maxR = 0;
nodes.forEach(n => { if (n.isMol) return; minY = Math.min(minY, n.y); maxY = Math.max(maxY, n.y); maxR = Math.max(maxR, Math.hypot(n.x, n.z)); });
const out = {
  meta: {
    seed: SEED,
    treeDepth, maxDepth,
    webFloorY: r1(Y(maxDepth)),           // y of the lowest web level (positive = depth below root)
    isolateY: r1(Y(isolateDepth)),        // y of the spur/isolate floor
    starDepth: r1(C.starSpan * levelDist),  // how far the star field falls below that floor
    frame: { minY: r1(minY), maxY: r1(maxY), maxR: r1(maxR) },   // extents of the connected graph (stars excluded)
    counts: { nodes: nodes.length, links: links.length, stars: stars.length },
  },
  nodes: nodes.map(n => {
    const o = { id: n.id, x: r1(n.x), y: r1(n.y), z: r1(n.z), d: n.treeDepth };
    if (n.isWeb) { o.web = 1; o.level = n.level; if (n.isHub) o.hub = 1; }
    if (n.isSpur) { o.spur = 1; if (n.lower) o.lower = 1; }
    if (n.isMol) { o.mol = n.mol; }
    if (n.webLinkCount) o.wl = n.webLinkCount;
    return o;
  }),
  links: links.map(l => {
    const o = { s: l.source, t: l.target, type: l.type };
    if (l.zone) o.zone = l.zone;
    if (l.dots) o.dots = l.dots;
    return o;
  }),
  stars: stars.map(s => [r1(s.x), r1(s.y), r1(s.z), Math.round(s.t * 1000) / 1000, Math.round(s.mag * 1000) / 1000]),
};
process.stdout.write(JSON.stringify(out));
