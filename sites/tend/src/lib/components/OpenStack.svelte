<script lang='ts'>
  // the open source stack, top to bottom: the tools people use, the engine under them,
  // the core packages the engine is built from, the parsers under those, and the syntax specs at the root. Every layer is the same width,
  // with the labels flush left and the parts flush right.
  // Tools and packages show an icon; parsers and specs show their own markup.
  // a part shows only its symbol: a syntax glyph, a line icon, or both. Its name is the tooltip and the accessible label.
  interface Part {
    name: string;
    icon: Icon;
    glyph: string;
  }

  type Icon = 'sprout' | 'sun' | 'trunk' | 'basket' | 'book' | 'wheat' | 'ripple' | 'lens' | 'tree' | 'graph' | 'check' | '';

  // each icon's svg body on a 16 unit grid, stroked in the accent color
  const ICONS: Record<Exclude<Icon, ''>, string> = {
    sprout: '<path d="M8 14.5V7.5" /><path d="M8 9.5C8 6.5 6 4.5 2.5 4.5c0 3 2 5 5.5 5z" /><path d="M8 7.5c0-3 2-5 5.5-5 0 3-2 5-5.5 5z" />',
    sun: '<circle cx="8" cy="8" r="3" /><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3" />',
    trunk: '<path d="M6.5 1.5v7.5M9.5 1.5v7.5M6.5 9 3 14.5M9.5 9l3.5 5.5M8 10v4.5" />',
    basket: '<path d="M2 7.5h12L12.5 14h-9z" /><path d="M4.5 7.5C4.5 3 11.5 3 11.5 7.5" /><path d="M6.5 10v1.5M9.5 10v1.5" />',
    book: '<path d="M3 3.5A1.5 1.5 0 0 1 4.5 2H13v10H4.5A1.5 1.5 0 0 0 3 13.5z" /><path d="M3 13.5A1.5 1.5 0 0 0 4.5 15H13v-3" />',
    wheat: '<path d="M8 15V4" /><path d="M8 6.5C6 6.5 5 5 5 3.5c2 0 3 1.5 3 3zM8 6.5c2 0 3-1.5 3-3-2 0-3 1.5-3 3zM8 10c-2 0-3-1.5-3-3 2 0 3 1.5 3 3zM8 10c2 0 3-1.5 3-3-2 0-3 1.5-3 3z" />',
    ripple: '<circle cx="8" cy="8" r="1.5" /><circle cx="8" cy="8" r="4" /><circle cx="8" cy="8" r="6.5" />',
    lens: '<circle cx="7" cy="7" r="4.5" /><path d="m10.3 10.3 3.7 3.7" />',
    tree: '<path d="M8 1.5 3 9h10z" /><path d="M8 9v5.5M5.5 14.5h5" />',
    check: '<path d="M3 8.5 6.5 12 13 4.5" />',
    graph: '<circle cx="4" cy="4" r="1.8" /><circle cx="12" cy="5.5" r="1.8" /><circle cx="7" cy="12.5" r="1.8" /><path d="M5.7 4.4 10.2 5.1M4.8 5.6l1.5 5.2M11 7l-2.8 4" />',
  };

  // a layer's parts sit on one line in groups, with a wider gap between groups
  interface Layer {
    label: string;
    groups: Part[][];
  }

  function icon(name: string, icon: Icon): Part {
    return { name, icon, glyph: '' };
  }

  function glyph(name: string, glyph: string): Part {
    return { name, icon: '', glyph };
  }

  // a spec shows its syntax glyph with a check: the cases that syntax must pass
  function spec(name: string, glyph: string): Part {
    return { name, icon: 'check', glyph };
  }

  const LAYERS: Layer[] = [
    { label: 'tools', groups: [[icon('tendr-app', 'sprout'), glyph('tendr-cli', '>_'), glyph('vscode-tendr', '</>')]] },
    { label: 'engine', groups: [[icon('synth-core', 'sun')]] },
    {
      label: 'core',
      groups: [
        [icon('treehouze-viz', 'tree'), icon('markgraphs', 'graph')],
        [icon('caudex-index', 'trunk')],
        [icon('thresh-scan', 'wheat'), icon('ripple-sync', 'ripple'), icon('forage-search', 'lens')],
        [icon('trug-config', 'basket'), icon('almanac-types', 'book')],
      ],
    },
    { label: 'parsers', groups: [[glyph('wikirefs', '[[ ]]'), glyph('caml', ': ::'), glyph('knowtree', '-')]] },
    { label: 'specs', groups: [[spec('wikirefs spec', '[[ ]]'), spec('caml spec', ': ::'), spec('knowtree spec', '-')]] },
  ];
</script>

<ol class="stack" aria-label="the open source stack, from tools down to specs">
  {#each LAYERS as layer (layer.label)}
    <li class="layer">
      <span class="label">{layer.label}</span>
      <span class="groups">
        {#each layer.groups as group}
          <span class="parts">
            {#each group as p (p.name)}
              <span class="part" title={p.name} role="img" aria-label={p.name}>
                {#if p.glyph}<span class="mark">{p.glyph}</span>{/if}
                {#if p.icon}<svg class="icon" class:check={p.glyph !== ''} viewBox="0 0 16 16" aria-hidden="true">{@html ICONS[p.icon]}</svg>{/if}
              </span>
            {/each}
          </span>
        {/each}
      </span>
    </li>
  {/each}
</ol>

<style>
  .stack {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0;
    max-width: 34rem;
    margin: 2rem auto;
    padding: 0;
    list-style: none;
  }

  .layer {
    position: relative;
    display: grid;
    grid-template-columns: 5rem 1fr;
    align-items: center;
    gap: 1rem;
    width: 100%;
    box-sizing: border-box;
    padding: 0.7rem 1rem;
    border: 1px solid var(--border-subtle);
    border-radius: 12px;
    background: var(--surface-card);
  }

  /* a short stem joins each layer to the one below */
  .layer + .layer {
    margin-top: 1.1rem;
  }

  .layer + .layer::before {
    content: '';
    position: absolute;
    top: calc(-1.1rem - 1px);
    left: 50%;
    width: 2px;
    height: 1.1rem;
    background: var(--btn-color);
    opacity: 0.5;
  }

  .label {
    color: var(--btn-color);
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .groups {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.4rem 1.1rem;
  }

  .parts {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.4rem;
  }

  .part {
    display: inline-flex;
    align-items: center;
    white-space: pre;
    padding: 0.15rem 0.55rem;
    border: 1px solid var(--border-subtle);
    border-radius: 999px;
    background: var(--surface-card-strong);
    color: var(--text-color);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.8rem;
  }

  /* a spec's check sits a little apart from its glyph, a touch smaller */
  .icon.check {
    width: 0.8rem;
    height: 0.8rem;
    margin-left: 0.3rem;
  }

  .mark {
    color: var(--btn-color);
    font-weight: 600;
  }

  .icon {
    display: block;
    width: 0.95rem;
    height: 0.95rem;
    fill: none;
    stroke: var(--btn-color);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (max-width: 560px) {
    .layer {
      grid-template-columns: 1fr;
      gap: 0.4rem;
    }

    .label {
      min-width: 0;
      text-align: center;
    }

    .parts {
      justify-content: center;
    }
  }
</style>
