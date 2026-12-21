<script lang="ts">
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import IconButton from '../../../lib/ui/IconButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';
  import PickConfirm from './PickConfirm.svelte';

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
</script>

<Screen color="loupgarou" title="Qui est éliminé ?" back={onback}>
  {#snippet actions()}
    <IconButton icon="pause" label="Pause" tone="onColor" onclick={onpause} />
  {/snippet}
  <PickConfirm {candidates} question={(name) => `Éliminer ${name} ?`} yesVariant="ko" onpick={onconfirm}>
    {#snippet extra(once, sent)}
      <BigButton variant="secondary" disabled={sent} onclick={once(onnone)}>Personne aujourd'hui</BigButton>
    {/snippet}
  </PickConfirm>
</Screen>
