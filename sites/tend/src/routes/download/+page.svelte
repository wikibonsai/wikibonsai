<script lang='ts'>
  import { onMount } from 'svelte';
  import PlatformIcon from '$lib/components/PlatformIcon.svelte';
  import SiteFooter from '$ui/component/SiteFooter.svelte';
  import SiteHeader from '$ui/component/SiteHeader.svelte';
  import { BRAND, NAV_CTA, NAV_LINKS } from '$lib/data/site-nav';
  import { assetUrl, detectOS, downloadHref, platformOrder, release, URL_ISSUES } from '$lib/data/release';
  import type { OS, Platform } from '$lib/data/release';
  import { URL_NPM_CLI, URL_REPO_SKILL, URL_ROOT, URL_VSCODE_PLUGIN } from '$lib/util/const';

  // the visitor's platform leads the cards and wears its 'for your ...' tag; null before detection or when unknown
  let yourOS: OS | null = null;
  let platforms: Platform[];
  $: platforms = platformOrder(yourOS);

  onMount(() => {
    yourOS = detectOS(navigator.userAgent);
  });
</script>

<svelte:head>
  <title>Download tendr</title>
</svelte:head>

<SiteHeader brand={BRAND} links={NAV_LINKS} cta={NAV_CTA}></SiteHeader>

<main>
  <section class="intro">
    <div class="glow" aria-hidden="true"></div>
    <div class="wrap">
      <p class="kicker">Download</p>
      <h1>Get tendr</h1>
      <p class="lede">The app for your desktop. The cli for your terminal and your agents. Or an IDE for your development context.</p>
      {#if release.stage}
        <p class="stage"><span class="stage-tag">{release.stage}</span> tendr v{release.version} is in {release.stage.toLowerCase()}. Expect rough edges, breaking changes, and please <a href={URL_ISSUES}>report anything odd</a>.</p>
      {/if}
    </div>
  </section>

  <!-- app -->
  <section id="platforms">
    <div class="wrap">
      <div class="platforms">
        {#each platforms as platform (platform.os)}
          <div class="card platform" class:yours={platform.os === yourOS}>
            <div class="platform-head">
              <span class="icon"><PlatformIcon os={platform.os} size={40}></PlatformIcon></span>
              {#if platform.os === yourOS}<span class="yours-tag">{platform.yours}</span>{/if}
            </div>
            <h2>{platform.name}</h2>
            <div class="installer">
              <a class="button" href={downloadHref(platform)} rel="external">{platform.installer.label}</a>
              {#if platform.installer.sha256}
                <code class="sha" title="SHA256">sha256 {platform.installer.sha256}</code>
              {/if}
            </div>
            {#if platform.note}
              <p class="platform-note">{platform.note} <a href={URL_ISSUES}>File an issue</a></p>
            {/if}
            {#if platform.otherFormats.length > 0}
              <p class="formats">
                Other formats:
                {#each platform.otherFormats as format, i (format.file)}
                  {#if i > 0}·{/if}
                  <a href={assetUrl(format)} title="sha256 {format.sha256}">{format.label}</a>
                {/each}
              </p>
            {/if}
            <p class="req">
              v{release.version} · Requirements: {platform.requirements}
              · <a href={release.notesUrl}>Release notes</a>
            </p>
          </div>
        {/each}
      </div>
      <p class="checksums">Checksums for every file: <a href={release.checksumsUrl}>SHA256SUMS.txt</a></p>

      <div class="notes">
        <div class="note">
          <h3>First Launch</h3>
          <p>
            tendr is not notarized, so macOS blocks it on first open. Open System Settings,
            choose Privacy &amp; Security, scroll down, and click Open Anyway. When the warning
            returns, click Open. On Windows, SmartScreen may show "Windows protected your PC"
            because the build is not code signed. Choose More info, then Run anyway.
          </p>
        </div>
        <div class="note">
          <h3>Updates</h3>
          <p>
            tendr does not update itself yet. Check this page
            or the <a href={release.notesUrl}>release notes</a> for new versions.
          </p>
        </div>
      </div>
    </div>
  </section>

  <!-- cli + vscode -->
  <section class="tint">
    <div class="wrap">
      <h2 class="center">More Ways to Tend</h2>
      <div class="more-ways">
        <div class="card way">
          <p class="kicker">tendr-cli</p>
          <h3>For Your Terminal and Your Agents</h3>
          <p>Note-aware commands for your vault. Installs <code>tendr</code> and the short form <code>tend</code>. Needs Node.js.</p>
          <a class="button" href={URL_NPM_CLI}>View on npm</a>
          <p class="aside">For AI agents, add <a href={URL_REPO_SKILL}>tendr-skill</a>.</p>
        </div>
        <div class="card way">
          <p class="kicker">vscode-tendr</p>
          <h3>For VS Code</h3>
          <p>The VS Code extension. An earlier release that lags behind the app and the cli.</p>
          <a class="button" href={URL_VSCODE_PLUGIN}>VS Code Marketplace</a>
        </div>
      </div>
      <p class="later">Homebrew, winget, Flathub, and app store builds may come later.</p>
    </div>
  </section>
</main>

<SiteFooter logoHref={URL_ROOT}></SiteFooter>

<style>
  main {
    color: var(--text-color);
    overflow-x: clip;
  }

  section {
    position: relative;
    padding: 4rem 0;
  }

  .wrap {
    position: relative;
    max-width: 60rem;
    margin: 0 auto;
    padding: 0 1.25rem;
  }

  .intro {
    padding: 5rem 0 1rem;
    text-align: center;
  }

  .glow {
    position: absolute;
    inset: 0 0 -10rem;
    z-index: -1;
    pointer-events: none;
    background:
      radial-gradient(ellipse 45% 50% at 50% 40%, var(--glow-teal), transparent 70%),
      radial-gradient(ellipse 35% 40% at 25% 70%, var(--glow-blue), transparent 70%);
    filter: blur(10px);
  }

  h1 {
    margin: 0 0 1rem;
    font-size: clamp(2.6rem, 7vw, 4.2rem);
    letter-spacing: -0.035em;
    line-height: 1.05;
  }

  h2 {
    font-weight: 700;
    margin: 0 0 0.25rem;
    font-size: clamp(1.6rem, 3.5vw, 2.2rem);
    letter-spacing: -0.02em;
  }

  h3 {
    font-weight: 600;
    margin: 0 0 0.5rem;
  }

  a {
    color: var(--btn-color);
  }

  .center {
    margin-bottom: 2rem;
    text-align: center;
  }

  .kicker {
    margin: 0 0 0.75rem;
    color: var(--btn-color);
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }

  .lede {
    margin: 0;
    font-size: 1.15rem;
    color: var(--accent-text-color);
  }

  .stage {
    margin: 1rem 0 0;
    font-size: 0.95rem;
    color: var(--accent-text-color);
  }

  .stage-tag {
    display: inline-block;
    margin-right: 0.4rem;
    padding: 0.1rem 0.55rem;
    border: 1px solid var(--btn-color);
    border-radius: 999px;
    color: var(--btn-color);
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    vertical-align: 0.1em;
  }

  .card {
    padding: 1.5rem;
    border: 1px solid var(--border-subtle);
    border-radius: 16px;
    background: var(--surface-card-strong);
    backdrop-filter: blur(8px);
  }

  /* platforms: three equal cards */

  .platforms {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1.25rem;
  }

  .platform {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.9rem;
  }

  .platform h2 {
    margin: 0;
    font-size: 1.4rem;
  }

  .platform.yours {
    border-color: var(--border-accent);
  }

  .platform-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    align-self: stretch;
  }

  .yours-tag {
    padding: 0.15rem 0.6rem;
    border: 1px solid var(--border-accent);
    border-radius: 999px;
    color: var(--btn-color);
    font-size: 0.72rem;
    font-weight: 600;
  }

  .icon {
    display: inline-flex;
    color: var(--btn-color);
  }

  .installer {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.35rem;
  }

  .sha {
    display: block;
    font-size: 0.7rem;
    overflow-wrap: anywhere;
    color: var(--accent-text-color);
  }

  .req,
  .aside,
  .later,
  .platform-note,
  .formats,
  .checksums {
    color: var(--accent-text-color);
  }

  .platform-note,
  .formats {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.5;
  }

  .req {
    margin: auto 0 0;
    font-size: 0.85rem;
  }

  .checksums {
    margin: 1.25rem 0 0;
    text-align: center;
    font-size: 0.85rem;
  }

  @media (max-width: 820px) {
    .platforms {
      grid-template-columns: 1fr;
    }
  }

  /* notes */

  .notes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
    gap: 2rem;
    margin-top: 2.5rem;
  }

  .note {
    padding-left: 1rem;
    border-left: 3px solid var(--border-accent);
  }

  .note h3 {
    font-size: 1rem;
  }

  .note p {
    margin: 0;
    font-size: 0.95rem;
    line-height: 1.55;
    color: var(--accent-text-color);
  }

  /* more ways */

  .tint {
    margin-top: 2rem;
    background: var(--surface-card);
    border-top: 1px solid var(--border-subtle);
    border-bottom: 1px solid var(--border-subtle);
  }

  .more-ways {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
    gap: 1.25rem;
  }

  .way p {
    margin: 0 0 1.25rem;
    line-height: 1.55;
  }

  .way .kicker {
    margin-bottom: 0.5rem;
  }

  .way .aside {
    margin: 1rem 0 0;
  }

  .later {
    margin: 2rem 0 0;
    text-align: center;
    font-size: 0.9rem;
  }

  /* buttons */

  .button {
    display: inline-block;
    padding: 0.75rem 1.5rem;
    border: 1px solid var(--border-accent);
    border-radius: 999px;
    background: linear-gradient(135deg, var(--btn-color) 0%, #0d5c56 100%);
    color: white;
    font-weight: 600;
    text-decoration: none;
    box-shadow: 0 6px 20px var(--shadow-accent-soft);
  }

  .button.quiet {
    background: var(--surface-card);
    color: var(--text-color);
    border-color: var(--border-subtle);
    box-shadow: none;
  }
</style>
