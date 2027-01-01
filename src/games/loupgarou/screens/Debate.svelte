<script lang="ts">
  import { deadTime } from '../../../lib/deadTime';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import IconButton from '../../../lib/ui/IconButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';
  import DayNotes from './DayNotes.svelte';

  /** Débat du jour : qui est encore en vie, puis le vote. */
  let {
    day,
    alive,
    notes = [],
    onvote,
    onpause,
  }: {
    day: number;
    alive: { id: string; name: string }[];
    notes?: string[];
    onvote: () => void;
    onpause: () => void;
  } = $props();
  const guard = deadTime();
</script>

<Screen color="loupgarou" title="Jour {day}">
  {#snippet actions()}
    <IconButton icon="pause" label="Pause" tone="onColor" onclick={onpause} />
  {/snippet}
  <p class="text">Débattez, puis votez à voix haute.</p>
  <DayNotes {notes} />
  <ul>
    {#each alive as p (p.id)}<li>{p.name}</li>{/each}
  </ul>
  {#snippet footer()}
    <BigButton variant="pop" onclick={guard(onvote)}>Passer au vote</BigButton>
  {/snippet}
</Screen>

<style>
  .text { margin: 0; text-align: center; font-size: 20px; font-weight: 700; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  li { background: var(--surface); border-radius: 18px; padding: 12px 14px; text-align: center; font-family: var(--font-display); font-weight: 600; font-size: 20px; overflow-wrap: anywhere; }
</style>
