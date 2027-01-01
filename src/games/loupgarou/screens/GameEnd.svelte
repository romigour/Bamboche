<script lang="ts">
  import { deadTime } from '../../../lib/deadTime';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';
  import { ROLE_INFO, type Role } from '../logic/roles';
  import type { Winner } from '../logic/state';

  /** Fin de partie : vainqueur et rôles de tous ; les morts sont atténués. */
  let {
    winner,
    players,
    onreplay,
    onhome,
  }: {
    winner: Winner;
    players: {
      id: string;
      name: string;
      role: Role;
      /** Camp choisi par le Chien-loup : secret jusqu'ici. */
      chosenCamp?: 'village' | 'loups' | null;
      alive: boolean;
      lover: boolean;
    }[];
    onreplay: () => void;
    onhome: () => void;
  } = $props();

  const TITLE: Record<Winner, string> = {
    village: 'Le village a gagné !',
    loups: 'Les loups-garous ont gagné !',
    loupblanc: 'Le Loup blanc a gagné !',
    amoureux: 'Les amoureux ont gagné !',
    personne: "Personne n'a gagné",
  };
  const guard = deadTime();
</script>

<Screen color="loupgarou" eyebrow="Fin de la partie" title={TITLE[winner]}>
  <ul>
    {#each players as p (p.id)}
      <li class:dead={!p.alive}>
        <span class="n">{p.name}</span>
        <span class="r">{ROLE_INFO[p.role].name}{p.chosenCamp ? `, côté ${p.chosenCamp}` : ''}</span>
        {#if p.lover}<span class="love">en couple</span>{/if}
      </li>
    {/each}
  </ul>
  {#snippet footer()}
    <BigButton variant="pop" onclick={guard(onreplay)}>Rejouer</BigButton>
    <BigButton variant="secondary" onclick={guard(onhome)}>Accueil</BigButton>
  {/snippet}
</Screen>

<style>
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  li { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; min-height: 56px; background: var(--surface); border-radius: 18px; padding: 8px 14px; }
  li.dead { opacity: 0.5; }
  .n { flex: 1; min-width: 0; font-family: var(--font-display); font-weight: 600; font-size: 18px; overflow-wrap: anywhere; }
  .r { font-size: 14px; font-weight: 800; color: var(--texte-doux); }
  .love { font-size: 13px; font-weight: 800; border-radius: 999px; border: 2px solid var(--loupgarou); padding: 2px 8px; }
</style>
