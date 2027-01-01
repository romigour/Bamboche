<script lang="ts">
  import { deadTime } from '../../../lib/deadTime';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import IconButton from '../../../lib/ui/IconButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';
  import DayNotes from './DayNotes.svelte';
  import PickConfirm from './PickConfirm.svelte';

  /** Vote du village : une grosse touche par vivant, puis confirmation ; on peut aussi n'éliminer personne. */
  let {
    candidates,
    notes = [],
    onconfirm,
    onnone,
    onback,
    onpause,
  }: {
    candidates: { id: string; name: string }[];
    notes?: string[];
    onconfirm: (id: string) => void;
    onnone: () => void;
    onback: () => void;
    onpause: () => void;
  } = $props();

  /** Temps mort à l'ouverture : un double tap venu du débat ne repart pas en arrière. */
  const guard = deadTime();
</script>

<Screen color="loupgarou" title="Qui est éliminé ?" back={guard(onback)}>
  {#snippet actions()}
    <IconButton icon="pause" label="Pause" tone="onColor" onclick={onpause} />
  {/snippet}
  <PickConfirm {candidates} question={(name) => `Éliminer ${name} ?`} yesVariant="ko" onpick={onconfirm}>
    {#snippet intro()}
      <DayNotes {notes} />
    {/snippet}
    {#snippet extra(once, sent)}
      <BigButton variant="secondary" disabled={sent} onclick={once(onnone)}>Personne aujourd'hui</BigButton>
    {/snippet}
  </PickConfirm>
</Screen>
