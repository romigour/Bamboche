<script lang="ts">
  import { ROLE_INFO, type Role } from '../logic/roles';

  /** Contenu secret de la distribution : le camp, et l'amoureux s'il y en a un. */
  let {
    role,
    partnerName = null,
    chosenCamp = null,
  }: {
    role: Role;
    partnerName?: string | null;
    /** Camp choisi par le Chien-loup, une fois la première nuit passée. */
    chosenCamp?: 'village' | 'loups' | null;
  } = $props();

  const camp = $derived(chosenCamp === null ? ROLE_INFO[role].camp : chosenCamp === 'loups' ? 'Loups' : 'Village');
</script>

<p class="camp">Camp : {camp}</p>
{#if partnerName}
  <p class="love">
    L'amour te lie à {partnerName}. Si l'un de vous meurt, l'autre aussi. Si vous êtes les deux derniers en vie, vous
    gagnez ensemble.
  </p>
{/if}

<style>
  .camp { font-family: var(--font-display); font-weight: 700; font-size: 24px; }
  .love { overflow-wrap: anywhere; }
</style>
