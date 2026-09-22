// svelte action: render any <pre class="mermaid"> blocks inside a container.
// mermaid touches the DOM, so this only runs client-side (actions don't run in SSR);
// the library is dynamically imported so it stays out of the server bundle.

export function mermaid(node: HTMLElement) {
  let cancelled = false;

  (async () => {
    const blocks = Array.from(node.querySelectorAll<HTMLElement>('pre.mermaid'));
    if (blocks.length === 0) return;
    try {
      const lib = (await import('mermaid')).default;
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      lib.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'default', securityLevel: 'loose' });
      if (cancelled) return;
      await lib.run({ nodes: blocks });
    } catch (err) {
      console.error('mermaid render failed:', err);
    }
  })();

  return { destroy() { cancelled = true; } };
}
