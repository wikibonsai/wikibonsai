<script lang="ts">
  import Header from '$lib/components/section/Header.svelte';
  import Footer from '$lib/components/section/Footer.svelte';
</script>

<div class="layout">
  <Header />
  <div class="body"><slot /></div>
  <Footer />
</div>

<style>
  /* fill the viewport so the footer snaps to the bottom on short pages */
  .layout { display: flex; flex-direction: column; min-height: 100vh; }
  .body { flex: 1 0 auto; }
</style>
