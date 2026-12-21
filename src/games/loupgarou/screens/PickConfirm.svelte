<script lang="ts">
  import type { Snippet } from 'svelte';
  import { deadTime } from '../../../lib/deadTime';
  import BigButton, { type ButtonVariant } from '../../../lib/ui/BigButton.svelte';

  /** Une grosse touche par joueur, puis confirmation du choix. */
  let {
    candidates,
    question,
    yesLabel = 'Oui',
    noLabel = 'Non',
    yesVariant = 'pop',
    onpick,
    intro,
    extra,
  }: {
    candidates: { id: string; name: string }[];
    question: (name: string) => string;
    yesLabel?: string;
    noLabel?: string;
    yesVariant?: ButtonVariant;
    onpick: (id: string) => void;
    /** Au-dessus de la grille seulement. */
    intro?: Snippet;
    /** Sous la grille seulement ; `once` partage le temps mort et le verrou des touches. */
    extra?: Snippet<[once: (fn: () => void) => () => void, sent: boolean]>;
  } = $props();

  /** Nouveau temps mort à chaque changement de vue : un double tap ne traverse pas la grille vers la confirmation. */
  let guard = deadTime();
  let picked = $state<{ id: string; name: string } | null>(null);
  let sent = $state(false);

  const pick = (c: { id: string; name: string } | null) => () =>
    guard(() => {
      picked = c;
      guard = deadTime();
    })();
  /** Une seule action définitive par montage. */
  const once = (fn: () => void) => () =>
    guard(() => {
      if (sent) return;
      sent = true;
      fn();
    })();
</script>

{#if picked}
  {@const id = picked.id}
  <p class="ask">{question(picked.name)}</p>
  <BigButton variant={yesVariant} disabled={sent} onclick={once(() => onpick(id))}>{yesLabel}</BigButton>
  <BigButton variant="secondary" disabled={sent} onclick={pick(null)}>{noLabel}</BigButton>
{:else}
  {@render intro?.()}
  <div class="grid">
    {#each candidates as c (c.id)}
      <button type="button" class="cand" onclick={pick(c)}>{c.name}</button>
    {/each}
  </div>
  {@render extra?.(once, sent)}
{/if}

<style>
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .cand {
    min-height: 84px;
    padding: 0 10px;
    border-radius: 24px;
    background: var(--loupgarou);
    color: var(--nuit);
    box-shadow: 0 6px 0 var(--loupgarou-ombre);
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 24px;
    overflow-wrap: anywhere;
  }
  .cand:active { transform: translateY(4px); box-shadow: 0 2px 0 var(--loupgarou-ombre); }
  .ask { font-family: var(--font-display); font-weight: 700; font-size: 34px; line-height: 1.1; text-align: center; margin: 24px 0; overflow-wrap: anywhere; }
</style>
