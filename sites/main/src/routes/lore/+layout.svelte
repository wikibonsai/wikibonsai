<script lang="ts">
  import Header from '$lib/components/section/Header.svelte';
</script>

<div class="layout">
  <Header />
  <div class="body"><slot /></div>
</div>

<style>
  /* doc pages end in DocShell's own footer, not the site footer */
  .layout { display: flex; flex-direction: column; min-height: 100vh; }
  .body { flex: 1 0 auto; }
</style>
