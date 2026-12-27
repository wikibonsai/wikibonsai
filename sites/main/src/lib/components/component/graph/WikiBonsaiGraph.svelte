<script>
  // WikiBonsaiGraph.svelte — the ambient 3D graph for the landing page (drop-in
  // replacement for <BonsaiJungleGymSVG />): a hierarchical cone melting into a
  // network, loose threads, and a star field; twinkling, slowly orbiting,
  // grab-to-inspect. Renders the frozen layout in wikibonsai-graph.json.
  //
  //   <WikiBonsaiGraph />
  //
  // Self-contained: this file + wikibonsai-graph.json (and the two npm packages,
  // 3d-force-graph + three). Mount it where the SVG was. It takes `height` of
  // in-flow space — the connected graph (tree → web → threads) is fitted into that
  // box — while the drawing itself happens on a fixed, viewport-sized canvas behind
  // the whole page (z-index -1) whose camera scrolls with the document. The star
  // field is tiled down to the bottom of the page, so every section sits on the same
  // starry backdrop, and the hero above gets a few stars too. Only the slot catches
  // the pointer (grab-to-orbit); everything else on the page stays fully clickable. On a
  // touch-first device (coarse primary pointer: phones, tablets) the graph is look-only: the
  // slot ignores the pointer entirely, so swipes and pinches over it reach the page.
  //
  // Colours come from CSS custom properties on <html> (the site's own tokens, plus
  // optional --graph-* overrides) and follow data-theme changes live.
  import { onMount } from 'svelte';
  import layout from './wikibonsai-graph.json';

  /** in-flow height of the slot the connected graph is fitted into */
  export let height = '120vh';
  /** runtime options — see DEFAULTS below (e.g. { coverPage: false } to stop the stars at the slot) */
  export let options = {};

  let canvas, fitEl, grabEl;

  onMount(() => {
    let instance;
    // three.js / 3d-force-graph touch `window` at import time → client-only, dynamic import
    Promise.all([import('3d-force-graph'), import('three')]).then(([fg, THREE]) => {
      if (canvas) instance = createWikiBonsaiGraph(THREE, fg.default, canvas, layout, { fitEl, grabEl, ...options });
    });
    return () => instance && instance.destroy();
  });

  const DEFAULTS = {
    orbitSpeed: 0.00018,   // radians per ms — one full turn ≈ 10 min
    dragSens: 0.005,       // radians per px while grabbing
    tiltMax: 0.9,          // how far a drag can tip the graph (radians)
    inertia: 0.94,         // per-frame fling decay after release
    bobAmp: 7,             // vertical hover, world units
    swayAmp: 0.05,         // gentle tilt, radians
    parallax: 0.06,        // mouse parallax, radians at the viewport edge (0 disables)
    twinkle: 0.35,         // per-node brightness modulation depth (0–1)
    sparklesPerSec: 3,     // occasional bright flashes on graph nodes
    starSparklesPerSec: 2, // …and on stars
    ambient: 0.75,         // overall brightness (0–1)
    rootAnchor: 0.205,     // (non-fixed mode) where the root sits, as a fraction of el's height
    bottomMargin: 0.3,     // (non-fixed mode) room under the graph, as a fraction of el's height
    starScale: null,       // fraction of stars to draw; null = 1 on desktop, 0.5 under 640px
    interactive: null,     // grab-to-orbit + mouse parallax; null = on unless the primary pointer is coarse (look-only on touch)
    pauseOffscreen: true,  // stop rendering while the container is scrolled out of view
    fitEl: null,           // element whose box the connected graph is fitted to (root at its top, base at its bottom)
    grabEl: null,          // element that receives the grab-to-orbit pointer events (default: el)
    fixed: true,           // el is a fixed, viewport-sized layer: the camera scrolls with the document and the
                           // star field is tiled down to the bottom of the page (needs fitEl). false = el is the
                           // whole drawing area and rootAnchor/bottomMargin (or fitEl within el) place the graph.
    coverPage: true,       // (fixed mode) tile the star field to the bottom of the document; false = one field
  };

  // ---------- colour helpers ----------
  const mix = (a, b, t) => ({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t });
  const darken = (c, k) => ({ r: c.r * (1 - k), g: c.g * (1 - k), b: c.b * (1 - k) });
  const rgba = (c, a) => `rgba(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)},${a})`;
  const toHex = c => '#' + [c.r, c.g, c.b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const FALLBACK = { '--link-color': '#5eead4', '--external-link-color': '#7dd3fc', '--leaf': '#48a882', '--accent-text-color': '#8aa99e', '--branch-light': '#454038', '--bg-deep': '#050b0d' };

  // ---------- star field: one Points object, twinkle + sparkle in the shader ----------
  const STAR_VERT = `
    attribute float aSize; attribute float aAlpha; attribute float aPhase; attribute float aSpeed; attribute float aIndex;
    attribute vec3 aColor;
    uniform float uTime, uScale, uTwinkle, uSparkIdx, uSparkT;
    varying vec3 vColor; varying float vAlpha;
    void main() {
      float tw = 1.0 - uTwinkle * 0.5 * (1.0 - sin(uTime * aSpeed + aPhase));
      float spark = (abs(aIndex - uSparkIdx) < 0.5) ? uSparkT : 0.0;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * (1.0 + 1.6 * spark) * uScale / -mv.z;
      gl_Position = projectionMatrix * mv;
      vColor = aColor; vAlpha = min(1.0, aAlpha * tw + spark * 0.6);
    }`;
  const STAR_FRAG = `
    varying vec3 vColor; varying float vAlpha;
    void main() {
      vec2 p = gl_PointCoord - 0.5; float d = length(p) * 2.0;
      if (d > 1.0) discard;
      float a = smoothstep(1.0, 0.35, d) * (0.8 + 0.2 * smoothstep(0.5, 0.0, d));
      gl_FragColor = vec4(vColor, a * vAlpha);
      #include <colorspace_fragment>
    }`;

  function createWikiBonsaiGraph(THREE, ForceGraph3D, el, layout, options = {}) {
    const CFG = { ...DEFAULTS, ...options };
    const meta = layout.meta;
    const nd = x => (typeof x === 'object' ? x : nodeMap[x]);

    // ---- data: rehydrate the frozen layout into 3d-force-graph's node/link shape, pinned ----
    const nodes = layout.nodes.map(n => ({
      id: n.id, x: n.x, y: n.y, z: n.z, fx: n.x, fy: n.y, fz: n.z, treeDepth: n.d,
      isWeb: !!n.web, level: n.level, isHub: !!n.hub, isSpur: !!n.spur, lower: !!n.lower, isMol: n.mol !== undefined,
      webLinkCount: n.wl || 0,
    }));
    const nodeMap = {}; nodes.forEach(n => { nodeMap[n.id] = n; });
    const links = layout.links.map(l => ({ source: l.s, target: l.t, type: l.type, zone: l.zone, dots: l.dots || 0 }));
    const data = { nodes, links };

    // ---- theme ----
    const probe = document.createElement('span'); probe.style.display = 'none'; document.body.appendChild(probe);
    const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    function cssColor(name) {
      probe.style.color = ''; probe.style.color = cssVar(name) || FALLBACK[name];
      const m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(probe).color);
      const [r, g, b] = m ? m[1].split(',').map(parseFloat) : [255, 255, 255];
      return { r, g, b };
    }
    let T = {};
    function readTheme() {
      // palette roles, each overridable with --graph-*; otherwise the site's own tokens
      const bg = cssColor('--bg-deep');
      const opt = (name, fallback) => (cssVar(name) ? cssColor(name) : fallback);
      const root = opt('--graph-root', cssColor('--external-link-color'));
      const deep = opt('--graph-deep', cssColor('--leaf'));
      const mid = opt('--graph-mid', cssVar('--graph-root') ? mix(root, deep, 0.5) : cssColor('--link-color'));
      const star = opt('--graph-star', cssColor('--branch-light'));
      const loose = opt('--graph-loose', cssColor('--accent-text-color'));
      const falloff = parseFloat(cssVar('--graph-root-falloff')) || 1;
      T = { root, mid, deep, star, loose, falloff, bg, dark: bg.r < 128 };
    }
    readTheme();
    function depthRGB(d) {
      const td = meta.treeDepth, wd = meta.maxDepth - td;
      if (d <= td) return mix(T.root, T.mid, Math.pow(d / td, T.falloff));   // falloff<1 front-loads the root colour
      return mix(T.mid, T.deep, Math.min(1, (d - td) / wd));
    }
    // depth fade for loose material: toward the background on dark, DARKER on light
    const fadeColor = (c, depth) => T.dark ? mix(c, T.bg, 0.25 + 0.5 * depth) : mix(darken(c, 0.45 * depth), T.bg, 0.12 + 0.2 * depth);
    const nodeColor = n => (n.isSpur || n.isMol) ? (T.dark ? T.loose : darken(T.loose, n.lower ? 0.3 : 0.15)) : depthRGB(n.treeDepth);
    // point sprites have no lighting, so on a dark ground lift the star colour toward white
    // (the old lit spheres got that lift from the lights); on light, deepen it with depth
    const starColor = t => T.dark ? mix(T.star, { r: 255, g: 255, b: 255 }, 0.5) : darken(T.star, 0.5 * t);
    const emissiveBase = () => T.dark ? 0.38 : 0.16;

    // ---- node objects: shared geometries (quantised radius), one material each ----
    const geoCache = {};
    const sphereGeo = r => { const k = Math.round(r * 4) / 4; return geoCache[k] || (geoCache[k] = new THREE.SphereGeometry(k, 22, 14)); };
    const haloTextures = {};
    function haloTexture(c) {
      const key = toHex(c);
      if (haloTextures[key]) return haloTextures[key];
      const size = 128, cv = document.createElement('canvas'); cv.width = cv.height = size;
      const ctx = cv.getContext('2d');
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, rgba(c, 1)); g.addColorStop(0.25, rgba(c, 0.55)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
      const tex = new THREE.CanvasTexture(cv);
      if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
      return (haloTextures[key] = tex);
    }
    function makeHalo(c) {
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(c), transparent: true, depthWrite: false, depthTest: false, blending: T.dark ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0 }));
      halo.renderOrder = -1; halo.raycast = () => {};
      return halo;
    }
    // sparkle pool: a few halo sprites shared by whichever nodes are flaring right now
    const POOL = 6;
    const sparks = [];   // { node, sprite, t }
    const pool = [];
    const nodeRadius = n => n.treeDepth === 0 ? 7 : (n.isSpur || n.isMol) ? 2.9 : n.isWeb ? (n.isHub ? 5.4 : 3 + Math.min(n.webLinkCount * 0.22, 1.8)) : 4.4 - n.treeDepth * 0.3;
    const baseAlpha = n => (n.isMol ? 0.6 : n.isSpur ? (n.lower ? 0.6 : 0.7) : n.isWeb ? 0.95 - (n.level - meta.treeDepth - 1) * 0.08 : 1) * CFG.ambient;
    let seedPhase = 1;
    function buildNode(n) {
      const r = nodeRadius(n), group = new THREE.Group();
      const hex = toHex(nodeColor(n));
      const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: emissiveBase(), roughness: 0.55, metalness: 0.05, transparent: true, opacity: baseAlpha(n) });
      group.add(new THREE.Mesh(sphereGeo(r), mat));
      // only the root carries a permanent halo; sparkles on other nodes borrow one from a small pool
      if (n.treeDepth === 0) {
        const halo = makeHalo(nodeColor(n)); halo.scale.setScalar(r * 7); group.add(halo); n.__halo = halo;
      }
      n.__mat = mat; n.__r = r;
      seedPhase = (seedPhase * 16807) % 2147483647;                      // cheap deterministic twinkle phases
      n.__phase = (seedPhase / 2147483647) * Math.PI * 2; n.__speed = 0.0009 + ((seedPhase % 1000) / 1000) * 0.0016;
      n.__spark = 0;
      return group;
    }

    // ---- graph ----
    const Graph = ForceGraph3D({ rendererConfig: { alpha: true, antialias: true } })(el)
      .backgroundColor('rgba(0,0,0,0)')
      .width(el.clientWidth).height(el.clientHeight)
      .showNavInfo(false)
      .enableNodeDrag(false)
      .enablePointerInteraction(false)
      .nodeLabel(() => '')
      .nodeThreeObject(buildNode)
      .linkCurvature(l => l.type === 'tree' ? 0 : 0.25)
      .linkCurveRotation(l => l.type === 'tree' ? 0 : Math.PI * 0.5)
      // tree + bridges: solid cylinders. web + spurs: a faint guide line plus frozen link
      // particles (speed 0) spaced along the curve — dots from the library's own system.
      .linkWidth(l => l.zone === 'bridge' ? 0.9 : l.type === 'web' ? 0 : 1.4)
      .linkOpacity(1)
      .linkResolution(4)
      .linkColor(l => {
        if (l.zone === 'bridge') return rgba(T.mid, 0.5 * CFG.ambient);
        if (l.zone === 'web') return rgba(mix(T.mid, T.deep, 0.3), 0.14 * CFG.ambient);
        if (l.zone === 'spur') return rgba(T.loose, 0.05 * CFG.ambient);
        return rgba(depthRGB(Math.min(nd(l.source).treeDepth, nd(l.target).treeDepth)), (T.dark ? 0.5 : 0.6) * CFG.ambient);
      })
      .warmupTicks(0).cooldownTicks(1);
    // colour of a dotted link's dots (web: bright; spur: melts with depth)
    const dotColor = l => {
      if (l.zone === 'web') return mix(mix(T.mid, T.deep, 0.3), T.bg, 0.15);
      const a = nd(l.source), b = nd(l.target);
      const depth = Math.max(0, Math.min(1, (-(a.y + b.y) / 2 - meta.webFloorY) / (meta.isolateY - meta.webFloorY)));
      return fadeColor(mix(T.loose, T.mid, 0.25), depth);
    };
    Graph.d3Force('center', null).d3Force('charge', null);
    Graph.graphData(data);

    // lights: cool hemisphere fill, key from upper front-left, faint rim from behind
    const scene = Graph.scene();
    scene.children.filter(o => o.isLight).forEach(o => scene.remove(o));
    const hemi = new THREE.HemisphereLight(0xdff7f1, 0x0b1f1c, 0.9);
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-0.6, 1, 1.2);
    const rim = new THREE.DirectionalLight(0x5eead4, 0.5); rim.position.set(0.8, -0.3, -1);
    scene.add(hemi, key, rim);
    const setLights = () => { hemi.intensity = T.dark ? 0.9 : 0.6; key.intensity = T.dark ? 2.2 : 1.7; rim.intensity = T.dark ? 0.5 : 0.25; };
    setLights();
    Graph.controls().enabled = false;

    // ---- stars: one geometry, one draw call ----
    // The frozen field covers `meta.starDepth` below the isolate floor. In fixed mode the
    // field is TILED downward (each tile rotated a golden angle so nothing lines up) until it
    // reaches the bottom of the document, at constant density — a starry backdrop for the
    // whole page for the cost of a single draw call.
    const starScale = CFG.starScale ?? (window.matchMedia('(max-width: 640px)').matches ? 0.5 : 1);
    const starRows = layout.stars.filter((_, i) => (i * starScale) % 1 < starScale);
    const fieldRows = starRows.filter(s => -s[1] > meta.isolateY);   // the part below the floor, the tileable bit
    const starGeo = new THREE.BufferGeometry();
    const pointMat = twinkle => new THREE.ShaderMaterial({
      vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uTwinkle: { value: twinkle }, uSparkIdx: { value: -1 }, uSparkT: { value: 0 } },
    });
    const starMat = pointMat(CFG.twinkle);
    const stars = new THREE.Points(starGeo, starMat);
    stars.frustumCulled = false;
    let starTiles = 0, N = 0, starMeta = [];   // starMeta[i] = [t, mag] for painting
    function buildStars(tiles) {
      if (tiles === starTiles) return;
      starTiles = tiles;
      const rows = [];
      starRows.forEach(s => rows.push(s));
      for (let k = 1; k < tiles; k++) {
        const rot = k * 2.399963, c = Math.cos(rot), sn = Math.sin(rot);
        fieldRows.forEach(([x, y, z, t, mag]) => rows.push([x * c - z * sn, y - k * meta.starDepth, x * sn + z * c, t, mag]));
      }
      N = rows.length;
      const pos = new Float32Array(N * 3), size = new Float32Array(N), phase = new Float32Array(N), speed = new Float32Array(N), index = new Float32Array(N);
      starMeta = rows.map(r => [r[3], r[4]]);
      rows.forEach(([x, y, z, t, mag], i) => {
        pos.set([x, y, z], i * 3);
        size[i] = 2.3 * (1.4 + 2.4 * mag * mag) * (1 - 0.15 * t);        // diameter, world units
        phase[i] = (i * 2.399) % (Math.PI * 2); speed[i] = 0.0009 + ((i * 7919) % 1000) / 1000 * 0.0016; index[i] = i;
      });
      starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      starGeo.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      starGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
      starGeo.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(N), 1));
      starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
      starGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
      starGeo.setAttribute('aIndex', new THREE.BufferAttribute(index, 1));
      paintStars();
    }
    function paintStars() {
      const col = starGeo.getAttribute('aColor'), alpha = starGeo.getAttribute('aAlpha');
      if (!col) return;
      starMeta.forEach(([t, mag], i) => {
        const cc = new THREE.Color(toHex(starColor(t)));
        col.array.set([cc.r, cc.g, cc.b], i * 3);
        alpha.array[i] = Math.min(1, (0.45 + 0.55 * mag) * (1 - 0.25 * t) * (T.dark ? 1.25 : 1.35)) * CFG.ambient;
      });
      col.needsUpdate = true; alpha.needsUpdate = true;
      starMat.blending = T.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    }
    buildStars(1);

    // ---- link dots: ONE point cloud for every dotted (web/spur) link ----
    // Positions are sampled along each link's curve once the graph has built its curves
    // (nodes are pinned, so they never move). A few thousand dots as one draw call instead
    // of one mesh each.
    const dotted = links.filter(l => l.zone === 'web' || l.zone === 'spur');
    const ND = dotted.reduce((s, l) => s + l.dots, 0);
    const dotGeo = new THREE.BufferGeometry();
    const dPos = new Float32Array(ND * 3), dCol = new Float32Array(ND * 3), dSize = new Float32Array(ND), dAlpha = new Float32Array(ND), dZero = new Float32Array(ND);
    dotGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dotGeo.setAttribute('aColor', new THREE.BufferAttribute(dCol, 3));
    dotGeo.setAttribute('aSize', new THREE.BufferAttribute(dSize, 1));
    dotGeo.setAttribute('aAlpha', new THREE.BufferAttribute(dAlpha, 1));
    dotGeo.setAttribute('aPhase', new THREE.BufferAttribute(dZero, 1));
    dotGeo.setAttribute('aSpeed', new THREE.BufferAttribute(dZero, 1));
    dotGeo.setAttribute('aIndex', new THREE.BufferAttribute(dZero, 1));
    const dotMat = pointMat(0);
    const dots = new THREE.Points(dotGeo, dotMat);
    dots.frustumCulled = false; dots.visible = false;
    let dotsPlaced = false;
    function placeDots() {
      // three-forcegraph attaches a bezier to curved links on its first render; straight
      // links interpolate the chord. Bail until every curve exists.
      if (dotted.some(l => l.dots && !l.__curve)) return false;
      let k = 0;
      dotted.forEach(l => {
        for (let i = 0; i < l.dots; i++) {
          const t = (i + 0.5) / l.dots;
          const p = l.__curve.getPoint(t);
          dPos.set([p.x, p.y, p.z], k * 3);
          dSize[k] = l.zone === 'web' ? 2.7 : 1.7;
          k++;
        }
      });
      dotGeo.getAttribute('position').needsUpdate = true; dotGeo.getAttribute('aSize').needsUpdate = true;
      paintDots(); dots.visible = true; dotsPlaced = true;
      return true;
    }
    function paintDots() {
      let k = 0;
      dotted.forEach(l => {
        const cc = new THREE.Color(toHex(dotColor(l)));
        for (let i = 0; i < l.dots; i++) { dCol.set([cc.r, cc.g, cc.b], k * 3); dAlpha[k] = 1; k++; }
      });
      dotGeo.getAttribute('aColor').needsUpdate = true; dotGeo.getAttribute('aAlpha').needsUpdate = true;
      dotMat.blending = THREE.NormalBlending;
    }

    // ---- camera ----
    // The graph group is centred on the origin (root at world y = -midY). In fixed mode el is a
    // viewport-sized layer and the camera slides down as the page scrolls, so the world stays
    // pinned to the document: the connected graph is fitted into fitEl's box (root at its top,
    // base at its bottom) wherever that box is in the page.
    const { minY, maxY, maxR } = meta.frame;
    const midY = (minY + maxY) / 2;
    let camBaseY = 0, worldPerPx = 1, camDist = 1000, scrollY0 = 0;
    const scrollTop = () => window.scrollY || document.documentElement.scrollTop || 0;
    function frameCamera() {
      const H = el.clientHeight, W = el.clientWidth;
      if (!H || !W) return;
      const fov = Graph.camera().fov * Math.PI / 180, halfH = Math.tan(fov / 2);
      // px the connected graph should span, and where its root goes (in el's coordinate space,
      // plus the current scroll offset in fixed mode so the numbers are document-relative)
      let rootPx, spanPx;
      if (CFG.fitEl) {
        const r = CFG.fitEl.getBoundingClientRect(), e = el.getBoundingClientRect();
        rootPx = r.top - e.top + r.height * 0.06; spanPx = r.height * 0.91;
      } else {
        rootPx = CFG.rootAnchor * H; spanPx = Math.max(0.2, 1 - CFG.rootAnchor - CFG.bottomMargin) * H;
      }
      scrollY0 = CFG.fixed ? scrollTop() : 0;
      // world units per pixel: fit the height, but never let the width overflow the layer
      worldPerPx = Math.max((maxY - minY) / spanPx, (maxR * 2.05) / W);
      camDist = worldPerPx * H / (2 * halfH);
      // camera y such that the root (world y = -midY) projects at rootPx from the top of el
      camBaseY = -midY - (H / 2 - rootPx) * worldPerPx;
      const camY = camBaseY;
      Graph.cameraPosition({ x: 0, y: camY + camDist * 0.04, z: camDist }, { x: 0, y: camY, z: 0 }, 0);
      starMat.uniforms.uScale.value = dotMat.uniforms.uScale.value = (H * (window.devicePixelRatio || 1)) / (2 * halfH);
      // star tiles: enough to reach the bottom of the document (fixed + coverPage) or of el
      const floorPx = rootPx + meta.isolateY / worldPerPx;                                // where the isolate floor projects
      const bottomPx = CFG.fixed && CFG.coverPage ? document.documentElement.scrollHeight - scrollY0 : H;
      const wanted = Math.max(0, bottomPx - floorPx) * worldPerPx;
      buildStars(Math.max(1, Math.min(12, Math.ceil(wanted / meta.starDepth))));
    }
    frameCamera();
    // fixed mode: follow the scroll every frame (cheap — one camera property)
    function followScroll() {
      if (!CFG.fixed) return;
      const dy = (scrollTop() - scrollY0) * worldPerPx;
      // move the camera AND the controls target together (TrackballControls re-aims the camera at
      // its target every frame, so moving only the camera would pitch it)
      const cam = Graph.camera(), ctl = Graph.controls();
      cam.position.y = camBaseY + camDist * 0.04 - dy;
      if (ctl && ctl.target) ctl.target.y = camBaseY - dy;
    }

    // ---- motion: orbit, bob, sway, parallax, grab, twinkle, sparkles ----
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // look-only on touch-first devices: no pointer listener attaches and the grab pad goes
    // transparent (.look-only), so the page scrolls under a swipe; the ambient motion still runs
    const interactive = CFG.interactive ?? !window.matchMedia('(pointer: coarse)').matches;
    let mouseX = 0, mouseY = 0, px = 0, py = 0, spin = 0, last = performance.now(), sparkAcc = 0, starSparkAcc = 0;
    let grabbing = false, tilt = 0, velY = 0, velX = 0, lastX = 0, lastY = 0, lastT = 0, fg = null, raf = 0, running = true;
    const onMove = e => { mouseX = (e.clientX / window.innerWidth - 0.5) * 2; mouseY = (e.clientY / window.innerHeight - 0.5) * 2; };
    if (interactive && CFG.parallax && !reduceMotion) window.addEventListener('pointermove', onMove, { passive: true });
    const onDown = e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      grabbing = true; gel.classList.add('grabbing'); gel.setPointerCapture(e.pointerId);
      lastX = e.clientX; lastY = e.clientY; lastT = performance.now(); velY = velX = 0;
    };
    const onDrag = e => {
      if (!grabbing) return;
      const now = performance.now(), dt = Math.max(1, now - lastT), dx = e.clientX - lastX, dy = e.clientY - lastY;
      spin += dx * CFG.dragSens;
      tilt = Math.max(-CFG.tiltMax, Math.min(CFG.tiltMax, tilt + dy * CFG.dragSens));
      velY = dx * CFG.dragSens / dt; velX = dy * CFG.dragSens / dt;
      lastX = e.clientX; lastY = e.clientY; lastT = now;
    };
    const release = () => { if (grabbing) { grabbing = false; gel.classList.remove('grabbing'); } };
    const gel = CFG.grabEl || el;
    if (interactive) {
      gel.addEventListener('pointerdown', onDown); gel.addEventListener('pointermove', onDrag);
      gel.addEventListener('pointerup', release); gel.addEventListener('pointercancel', release); gel.addEventListener('lostpointercapture', release);
    } else {
      gel.classList.add('look-only');
    }

    function animate(now) {
      raf = running ? requestAnimationFrame(animate) : 0;
      const dt = Math.min(now - last, 50); last = now;
      if (!fg) {
        fg = scene.children.find(o => typeof o.graphData === 'function');
        if (fg) { fg.position.y = -midY; fg.add(stars); fg.add(dots); }
      }
      if (fg && !dotsPlaced) placeDots();
      followScroll();
      if (fg) {
        if (grabbing) { fg.rotation.set(tilt, spin, 0); fg.position.y = -midY; }
        else {
          const decay = Math.pow(CFG.inertia, dt / 16.7);
          if (Math.abs(velY) > 1e-5 || Math.abs(velX) > 1e-5) {
            spin += velY * dt; tilt += velX * dt; velY *= decay; velX *= decay;
            tilt = Math.max(-CFG.tiltMax, Math.min(CFG.tiltMax, tilt));
          }
          tilt *= Math.pow(0.985, dt / 16.7);
          if (!reduceMotion) { spin += CFG.orbitSpeed * dt; px += (mouseX - px) * 0.03; py += (mouseY - py) * 0.03; }
          fg.rotation.y = spin + px * CFG.parallax;
          fg.rotation.x = tilt + (reduceMotion ? 0 : Math.sin(now * 0.00021) * CFG.swayAmp + py * CFG.parallax * 0.5);
          fg.rotation.z = reduceMotion ? 0 : Math.sin(now * 0.00017) * CFG.swayAmp * 0.5;
          fg.position.y = -midY + (reduceMotion ? 0 : Math.sin(now * 0.00035) * CFG.bobAmp);
        }
      }
      // node twinkle + sparkles (sparkles borrow a pooled halo sprite parented to the graph group)
      sparkAcc += dt;
      if (fg && sparkAcc > 1000 / CFG.sparklesPerSec) {
        sparkAcc = 0;
        const n = nodes[Math.floor(Math.random() * nodes.length)];
        if (n.__mat && !n.__spark && n.treeDepth !== 0) {
          let sprite = pool.pop();
          if (!sprite && sparks.length < POOL) { sprite = makeHalo(nodeColor(n)); fg.add(sprite); }
          if (sprite) { sprite.material.map = haloTexture(nodeColor(n)); sprite.position.set(n.x, n.y, n.z); sprite.visible = true; n.__spark = 1; sparks.push({ node: n, sprite }); }
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const { node: n, sprite } = sparks[i];
        n.__spark = Math.max(0, n.__spark - dt / 1400);
        sprite.material.opacity = (T.dark ? 1 : 0.6) * n.__spark * 0.9;
        sprite.scale.setScalar(n.__r * (6 + 4 * (1 - n.__spark)));
        if (n.__spark <= 0) { sprite.visible = false; pool.push(sprite); sparks.splice(i, 1); }
      }
      for (const n of nodes) {
        if (!n.__mat) continue;
        const tw = reduceMotion ? 1 : 1 - CFG.twinkle * 0.5 * (1 - Math.sin(now * n.__speed + n.__phase));
        const isRoot = n.treeDepth === 0, sp = n.__spark || 0;
        n.__mat.opacity = Math.min(1, baseAlpha(n) * tw + sp * 0.5);
        n.__mat.emissiveIntensity = emissiveBase() * tw + sp * (T.dark ? 0.9 : 0.5) + (isRoot ? 0.25 : 0);
        if (isRoot) n.__halo.material.opacity = (T.dark ? 1 : 0.6) * (0.55 + 0.25 * Math.sin(now * 0.0012));
      }
      // star twinkle lives in the shader; sparkles are one uniform pair
      starMat.uniforms.uTime.value = reduceMotion ? 0 : now;
      starSparkAcc += dt;
      if (starMat.uniforms.uSparkT.value > 0) starMat.uniforms.uSparkT.value = Math.max(0, starMat.uniforms.uSparkT.value - dt / 1400);
      if (starSparkAcc > 1000 / CFG.starSparklesPerSec) { starSparkAcc = 0; starMat.uniforms.uSparkIdx.value = Math.floor(Math.random() * N); starMat.uniforms.uSparkT.value = 1; }
    }
    raf = requestAnimationFrame(animate);

    // ---- pause when off-screen / tab hidden ----
    const setRunning = on => {
      if (on === running) return;
      running = on;
      if (on) { Graph.resumeAnimation(); last = performance.now(); raf = requestAnimationFrame(animate); }
      else { Graph.pauseAnimation(); cancelAnimationFrame(raf); raf = 0; }
    };
    let visible = true;
    const io = CFG.pauseOffscreen && !CFG.fixed && 'IntersectionObserver' in window
      ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(visible && !document.hidden); }, { threshold: 0 })
      : null;
    io && io.observe(el);
    const onVis = () => setRunning(visible && !document.hidden);
    document.addEventListener('visibilitychange', onVis);

    // ---- theme sync + resize ----
    function applyTheme() {
      readTheme();
      nodes.forEach(n => { if (n.__mat) {
        const c = nodeColor(n); n.__mat.color.set(toHex(c)); n.__mat.emissive.set(toHex(c));
        if (n.__halo) { n.__halo.material.map = haloTexture(c); n.__halo.material.blending = T.dark ? THREE.AdditiveBlending : THREE.NormalBlending; }
      } });
      Graph.linkColor(Graph.linkColor());
      setLights(); paintStars(); if (dotsPlaced) paintDots();
      [...pool, ...sparks.map(s => s.sprite)].forEach(sp => { sp.material.blending = T.dark ? THREE.AdditiveBlending : THREE.NormalBlending; });
    }
    const mo = new MutationObserver(applyTheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);
    const ro = new ResizeObserver(() => { Graph.width(el.clientWidth).height(el.clientHeight); frameCamera(); });
    ro.observe(el); if (CFG.fitEl) ro.observe(CFG.fitEl);
    if (CFG.fixed) ro.observe(document.body);

    return {
      graph: Graph,
      applyTheme,
      destroy() {
        running = false; cancelAnimationFrame(raf);
        io && io.disconnect(); mo.disconnect(); ro.disconnect();
        mq.removeEventListener('change', applyTheme); document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('pointermove', onMove);
        gel.removeEventListener('pointerdown', onDown); gel.removeEventListener('pointermove', onDrag);
        gel.removeEventListener('pointerup', release); gel.removeEventListener('pointercancel', release); gel.removeEventListener('lostpointercapture', release);
        starGeo.dispose(); starMat.dispose(); dotGeo.dispose(); dotMat.dispose(); Object.values(geoCache).forEach(g => g.dispose()); Object.values(haloTextures).forEach(t => t.dispose());
        Graph._destructor(); probe.remove(); el.innerHTML = '';
      },
    };
  }
</script>

<div bind:this={canvas} class="wbg-canvas" aria-hidden="true"></div>
<div bind:this={fitEl} class="wbg-slot" style="height: {height}">
  <div bind:this={grabEl} class="wbg-grab" aria-hidden="true"></div>
</div>

<style>
  /* the drawing layer: fixed to the viewport, behind the page, never catches the pointer */
  .wbg-canvas { position: fixed; inset: 0; z-index: -1; pointer-events: none; }
  .wbg-canvas :global(canvas) { display: block; }
  /* the in-flow slot: the connected graph is fitted into this box */
  .wbg-slot { position: relative; width: 100%; }
  /* the grab pad: only the slot takes pointer events */
  .wbg-grab {
    position: absolute; inset: 0;
    cursor: grab;
    touch-action: pan-y;   /* horizontal drag orbits; vertical swipe still scrolls the page */
    user-select: none;
  }
  .wbg-grab:global(.grabbing) { cursor: grabbing; }
  /* look-only (touch-first devices): the pad is transparent to the pointer, so the page scrolls under a swipe */
  .wbg-grab:global(.look-only) { pointer-events: none; }
</style>
