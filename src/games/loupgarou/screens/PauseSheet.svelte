<script lang="ts">
  import { deadTime } from '../../../lib/deadTime';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import Icon from '../../../lib/ui/Icon.svelte';

  /**
   * Pause du Loup-Garou : reprendre, revoir son rôle (le jour seulement), quitter (avec confirmation).
   * La nuit, le voile est opaque (l'écran de nuit dessous reste caché), aucun bouton n'est jaune ni rouge
   * et aucun ne fait de clic ni ne vibre.
   */
  let {
    night,
    candidates,
    onresume,
    onreveal,
    onquit,
  }: {
    night: boolean;
    candidates: { id: string; name: string }[];
    onresume: () => void;
    onreveal: (id: string) => void;
    onquit: () => void;
  } = $props();
  let confirmQuit = $state(false);
  let picking = $state(false);
  /** Temps mort de la confirmation : un double tap sur « Quitter la partie » ne quitte pas. */
  let guard = deadTime();

  function askQuit() {
    confirmQuit = true;
    guard = deadTime();
  }
</script>

<div class="overlay" class:night role="dialog" aria-modal="true" aria-label="Pause">
  <div class="sheet">
    <div class="grip"></div>
    <div class="head">
      <div class="ic"><Icon name="pause" size={28} stroke={3} /></div>
      <h1>Pause</h1>
    </div>
    {#if confirmQuit}
      <p class="confirm">Quitter la partie ? Elle sera perdue.</p>
      <BigButton variant={night ? 'secondary' : 'ko'} size="md" quiet={night} onclick={() => guard(onquit)()}>Oui, quitter</BigButton>
      <BigButton variant={night ? 'ghost' : 'secondary'} size="md" quiet={night} onclick={() => (confirmQuit = false)}>
        Non, on continue
      </BigButton>
    {:else}
      <BigButton variant={night ? 'secondary' : 'pop'} quiet={night} onclick={onresume}><Icon name="play" size={22} />Reprendre</BigButton>
      {#if !night}
        <button type="button" class="act" onclick={() => (picking = !picking)} aria-expanded={picking}>
          Revoir mon rôle
        </button>
        {#if picking}
          <p class="hint">Touche ton nom</p>
          <div class="pick">
            {#each candidates as c (c.id)}
              <button type="button" class="act" onclick={() => onreveal(c.id)}>{c.name}</button>
            {/each}
          </div>
        {/if}
      {/if}
      <button type="button" class="act quit" onclick={askQuit}>Quitter la partie</button>
    {/if}
  </div>
</div>

<style>
  .overlay { position: fixed; inset: 0; background: rgba(15, 9, 32, 0.8); display: flex; flex-direction: column; justify-content: flex-end; z-index: 10; }
  .overlay.night { background: #000; }
  .sheet {
    background: var(--surface);
    border-radius: 36px 36px 0 0;
    padding: 14px 20px calc(28px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-height: 90dvh;
    overflow-y: auto;
  }
  .night .sheet { background: #120a26; color: var(--texte-doux); }
  .grip { width: 48px; height: 6px; border-radius: 999px; background: var(--ligne); align-self: center; flex-shrink: 0; }
  .head { display: flex; align-items: center; gap: 14px; }
  .ic { width: 56px; height: 56px; border-radius: 18px; background: var(--surface-plus); display: flex; align-items: center; justify-content: center; }
  h1 { font-size: 30px; line-height: 1.05; }
  .hint { margin: 0; text-align: center; font-weight: 800; font-size: 15px; color: var(--texte-doux); }
  .pick { display: flex; flex-direction: column; gap: 8px; }
  .act {
    min-height: 56px;
    padding: 6px 14px;
    border-radius: 20px;
    border: 3px solid var(--ligne);
    font-family: var(--font-display);
    font-weight: 600;
    font-size: 19px;
    overflow-wrap: anywhere;
  }
  .quit { color: var(--ko); }
  .night .quit { color: var(--texte-doux); }
  .confirm { margin: 0; text-align: center; font-weight: 800; font-size: 17px; }
</style>
