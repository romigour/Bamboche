<script lang="ts">
  import { deadTime } from '../../../lib/deadTime';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import IconButton from '../../../lib/ui/IconButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';

  /** Avant la nuit : la première fois, on pose le téléphone et on peut essayer le son. */
  let {
    first,
    testing,
    ontest,
    onlaunch,
    onpause,
  }: {
    first: boolean;
    testing: 'idle' | 'playing' | 'bloque';
    ontest: () => void;
    onlaunch: () => void;
    onpause: () => void;
  } = $props();
  const guard = deadTime();
</script>

<Screen color="loupgarou" title={first ? 'Posez le téléphone au milieu' : 'La nuit va tomber'}>
  {#snippet actions()}
    <IconButton icon="pause" label="Pause" tone="onColor" onclick={onpause} />
  {/snippet}
  {#if first}<p class="text">Montez le son : c'est la voix qui mène la nuit.</p>{/if}
  {#if testing === 'bloque'}
    <p class="text" role="alert">Le son ne marche pas : vérifie le volume et réessaie.</p>
  {/if}
  {#snippet footer()}
    {#if first}
      <BigButton variant="secondary" disabled={testing === 'playing'} onclick={guard(ontest)}>Tester le son</BigButton>
    {/if}
    <BigButton variant="pop" onclick={guard(onlaunch)}>Lancer la nuit</BigButton>
  {/snippet}
</Screen>

<style>
  .text { margin: 0; text-align: center; font-size: 20px; font-weight: 700; }
</style>
