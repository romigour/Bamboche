<script lang="ts">
  import { deadTime } from '../../../lib/deadTime';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import IconButton from '../../../lib/ui/IconButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';

  /** Vote du village : une grosse touche par vivant, puis confirmation ; on peut aussi n'éliminer personne. */
  let {
    candidates,
    onconfirm,
    onnone,
    onback,
    onpause,
  }: {
    candidates: { id: string; name: string }[];
    onconfirm: (id: string) => void;
    onnone: () => void;
    onback: () => void;
    onpause: () => void;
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
  const confirm = () =>
    guard(() => {
      if (sent || !picked) return;
      sent = true;
      onconfirm(picked.id);
    })();
  const none = () =>
    guard(() => {
      if (sent) return;
      sent = true;
      onnone();
    })();
</script>

<Screen color="loupgarou" title="Qui est éliminé ?" back={onback}>
  {#snippet actions()}
    <IconButton icon="pause" label="Pause" tone="onColor" onclick={onpause} />
  {/snippet}
  {#if picked}
    <p class="ask">Éliminer {picked.name} ?</p>
    <BigButton variant="ko" disabled={sent} onclick={confirm}>Oui</BigButton>
    <BigButton variant="secondary" disabled={sent} onclick={pick(null)}>Non</BigButton>
  {:else}
    <div class="grid">
      {#each candidates as c (c.id)}
        <button type="button" class="cand" onclick={pick(c)}>{c.name}</button>
      {/each}
    </div>
    <BigButton variant="secondary" disabled={sent} onclick={none}>Personne aujourd'hui</BigButton>
  {/if}
</Screen>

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
