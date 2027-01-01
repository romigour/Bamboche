<script lang="ts">
  import { deadTime } from '../../../lib/deadTime';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';
  import { ROLE_INFO, type Role } from '../logic/roles';
  import type { LgEvent } from '../logic/state';
  import PickConfirm from './PickConfirm.svelte';

  /** Conséquence d'une mort : chagrin d'amour, choix du Chasseur, puis son tir, succession du Maire. */
  let {
    event,
    name,
    role,
    partnerName,
    targets,
    onack,
    onshoot,
    onsuccessor = () => {},
  }: {
    event: LgEvent;
    name: string;
    role: Role;
    partnerName: string | null;
    targets: { id: string; name: string }[];
    onack: () => void;
    onshoot: (id: string) => void;
    onsuccessor?: (id: string) => void;
  } = $props();

  /** Temps mort de « Continuer » ; le choix de la cible a le sien, dans PickConfirm. */
  let guard = deadTime();
  let sent = $state(false);

  /** Les événements s'enchaînent sur le même écran : chacun repart de zéro. */
  const key = $derived(`${event.kind}:${event.id}`);
  $effect.pre(() => {
    void key;
    guard = deadTime();
    sent = false;
  });

  const title = $derived.by(() => {
    if (event.kind === 'chagrin') return `${name} meurt de chagrin`;
    if (event.kind === 'tir') return `Le Chasseur emporte ${name}`;
    if (event.kind === 'succession') return `${name} était Maire`;
    return `${name} était le Chasseur`;
  });
  const choosing = $derived(event.kind === 'succession' || (event.kind === 'chasseur' && targets.length > 0));

  const ack = () =>
    guard(() => {
      if (sent) return;
      sent = true;
      onack();
    })();
</script>

<Screen color="loupgarou" {title}>
  {#if event.kind === 'succession'}
    {#key key}
      <PickConfirm candidates={targets} question={(n) => `Nommer ${n} ?`} onpick={onsuccessor}>
        {#snippet intro()}
          <p class="text">Qui nommes-tu pour te remplacer ?</p>
        {/snippet}
      </PickConfirm>
    {/key}
  {:else if event.kind === 'chasseur'}
    {#if choosing}
      {#key key}
        <PickConfirm candidates={targets} question={(n) => `Emporter ${n} ?`} onpick={onshoot}>
          {#snippet intro()}
            <p class="text">Qui emportes-tu avec toi ?</p>
          {/snippet}
        </PickConfirm>
      {/key}
    {:else}
      <p class="text">Il n'y a plus personne à emporter.</p>
    {/if}
  {:else}
    {#if event.kind === 'chagrin' && partnerName}
      <p class="text">L'amour liait {name} et {partnerName}.</p>
    {/if}
    <p class="text">{name} : {ROLE_INFO[role].name}</p>
  {/if}
  {#snippet footer()}
    {#if !choosing}
      <BigButton variant="pop" disabled={sent} onclick={ack}>Continuer</BigButton>
    {/if}
  {/snippet}
</Screen>

<style>
  .text { margin: 0; text-align: center; font-size: 22px; font-weight: 700; overflow-wrap: anywhere; }
</style>
