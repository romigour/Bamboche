<script lang="ts">
  import IconButton from '../../../lib/ui/IconButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';
  import PickConfirm from './PickConfirm.svelte';

  /** Premier jour : le village élit le Maire à voix haute, puis touche son nom. */
  let {
    candidates,
    onelect,
    onpause,
  }: {
    candidates: { id: string; name: string }[];
    onelect: (id: string) => void;
    onpause: () => void;
  } = $props();
</script>

<Screen color="loupgarou" title="Élisez le Maire">
  {#snippet actions()}
    <IconButton icon="pause" label="Pause" tone="onColor" onclick={onpause} />
  {/snippet}
  <PickConfirm {candidates} question={(name) => `Élire ${name} ?`} onpick={onelect}>
    {#snippet intro()}
      <p class="text">Votez à voix haute, puis touchez son nom. Sa voix comptera double et tranchera les égalités.</p>
    {/snippet}
  </PickConfirm>
</Screen>

<style>
  .text { margin: 0; text-align: center; font-size: 18px; font-weight: 700; }
</style>
