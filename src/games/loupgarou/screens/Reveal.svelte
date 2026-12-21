<script lang="ts">
  import { deadTime } from '../../../lib/deadTime';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';
  import { ROLE_INFO, type Role } from '../logic/roles';

  /** Révélation du rôle du joueur éliminé par le vote. */
  let { name, role, oncontinue }: { name: string; role: Role; oncontinue: () => void } = $props();
  const guard = deadTime();
</script>

<Screen color="loupgarou" eyebrow="Révélation">
  <div class="center">
    <p class="who">{name} était…</p>
    <p class="role">{ROLE_INFO[role].name}</p>
  </div>
  {#snippet footer()}
    <BigButton variant="pop" onclick={guard(oncontinue)}>Continuer</BigButton>
  {/snippet}
</Screen>

<style>
  .center { flex-grow: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; }
  .who { font-size: 24px; font-weight: 800; overflow-wrap: anywhere; }
  /* « Loup-garou », le plus long sans espace, tient sur une ligne à 320 px de large */
  .role { font-family: var(--font-display); font-weight: 700; font-size: min(48px, 13vw); line-height: 1; }
</style>
