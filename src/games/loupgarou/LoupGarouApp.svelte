<script lang="ts">
  import { get } from 'svelte/store';
  import { players } from '../../lib/players';
  import Setup from './screens/Setup.svelte';
  import { createGame } from './logic/state';
  import { startLoupGarou } from './session';
  import { lgMayor, lgSpecials } from './setup';

  /** Lance une partie à partir des joueurs de la soirée. */
  let { onhome }: { onhome: () => void } = $props();

  const start = (wolves: number) =>
    startLoupGarou(createGame(get(players), { wolves, specials: get(lgSpecials), mayor: get(lgMayor) }));
</script>

<Setup onstart={start} onback={onhome} />
