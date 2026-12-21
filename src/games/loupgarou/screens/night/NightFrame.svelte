<script lang="ts">
  import type { Snippet } from 'svelte';
  import IconButton from '../../../../lib/ui/IconButton.svelte';

  /**
   * Cadre des écrans de nuit : fond noir qui n'éclaire pas la pièce, petit bouton pause discret.
   * La nuit, aucun bouton ne fait de clic ni ne vibre : on compterait les taps (ceux de la Sorcière trahiraient ses potions).
   */
  let { onpause, children }: { onpause?: () => void; children?: Snippet } = $props();
</script>

<div class="frame">
  <div class="top">
    {#if onpause}
      <span class="pause"><IconButton icon="pause" label="Pause" size={44} quiet onclick={onpause} /></span>
    {/if}
  </div>
  <div class="mid">{@render children?.()}</div>
</div>

<style>
  .frame {
    flex: 1;
    min-height: 100dvh;
    background: #000;
    color: var(--texte-doux);
    padding: calc(14px + env(safe-area-inset-top)) 20px calc(26px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .top { display: flex; justify-content: flex-end; min-height: 44px; }
  .pause { opacity: 0.4; }
  .mid {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 16px;
  }
</style>
