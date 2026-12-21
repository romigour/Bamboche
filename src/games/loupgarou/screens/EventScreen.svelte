<script lang="ts">
  import { deadTime } from '../../../lib/deadTime';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';
  import { ROLE_INFO, type Role } from '../logic/roles';
  import type { LgEvent } from '../logic/state';

  /** Conséquence d'une mort : chagrin d'amour, choix du Chasseur, puis son tir. */
  let {
    event,
    name,
    role,
    partnerName,
    targets,
    onack,
    onshoot,
  }: {
    event: LgEvent;
    name: string;
    role: Role;
    partnerName: string | null;
    targets: { id: string; name: string }[];
    onack: () => void;
    onshoot: (id: string) => void;
  } = $props();

  /** Nouveau temps mort à chaque vue : un tap venu de l'écran précédent ne choisit pas de cible. */
  let guard = deadTime();
  let picked = $state<{ id: string; name: string } | null>(null);
  let sent = $state(false);

  /** Les événements s'enchaînent sur le même écran : chacun repart de zéro. */
  const key = $derived(`${event.kind}:${event.id}`);
  $effect.pre(() => {
    void key;
    guard = deadTime();
    picked = null;
    sent = false;
  });

  const title = $derived.by(() => {
    if (event.kind === 'chagrin') return `${name} meurt de chagrin`;
    if (event.kind === 'tir') return `Le Chasseur emporte ${name}`;
    return `${name} était le Chasseur`;
  });
  const choosing = $derived(event.kind === 'chasseur' && targets.length > 0);

  const pick = (t: { id: string; name: string } | null) => () =>
    guard(() => {
      picked = t;
      guard = deadTime();
    })();
  const ack = () =>
    guard(() => {
      if (sent) return;
      sent = true;
      onack();
    })();
  const shoot = () =>
    guard(() => {
      if (sent || !picked) return;
      sent = true;
      onshoot(picked.id);
    })();
</script>

<Screen color="loupgarou" {title}>
  {#if event.kind === 'chasseur'}
    {#if !choosing}
      <p class="text">Il n'y a plus personne à emporter.</p>
    {:else if picked}
      <p class="ask">Emporter {picked.name} ?</p>
      <BigButton variant="pop" disabled={sent} onclick={shoot}>Oui</BigButton>
      <BigButton variant="secondary" disabled={sent} onclick={pick(null)}>Non</BigButton>
    {:else}
      <p class="text">Qui emportes-tu avec toi ?</p>
      <div class="grid">
        {#each targets as t (t.id)}
          <button type="button" class="cand" onclick={pick(t)}>{t.name}</button>
        {/each}
      </div>
    {/if}
  {:else}
    {#if event.kind === 'chagrin' && partnerName}
      <p class="text">{name} et {partnerName} étaient amoureux.</p>
    {/if}
    <p class="text">{name} était {ROLE_INFO[role].name}</p>
  {/if}
  {#snippet footer()}
    {#if !choosing}
      <BigButton variant="pop" disabled={sent} onclick={ack}>Continuer</BigButton>
    {/if}
  {/snippet}
</Screen>

<style>
  .text { margin: 0; text-align: center; font-size: 22px; font-weight: 700; overflow-wrap: anywhere; }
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
