<script lang="ts">
  import { deadTime } from '../../../lib/deadTime';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';
  import { ROLE_INFO, type Role } from '../logic/roles';

  /** Annonce du matin : les morts de la nuit et leur rôle, jamais la cause. */
  let { deaths, oncontinue }: { deaths: { id: string; name: string; role: Role }[]; oncontinue: () => void } = $props();
  const guard = deadTime();

  const title = $derived.by(() => {
    const names = deaths.map((d) => d.name);
    if (names.length === 0) return "Personne n'est mort cette nuit";
    if (names.length === 1) return `Cette nuit, ${names[0]} est mort`;
    return `Cette nuit, ${names.slice(0, -1).join(', ')} et ${names.at(-1)} sont morts`;
  });
</script>

<Screen color="loupgarou" eyebrow="Le village se réveille" {title}>
  {#each deaths as d (d.id)}
    <p class="death">{d.name} était {ROLE_INFO[d.role].name}</p>
  {/each}
  {#snippet footer()}
    <BigButton variant="pop" onclick={guard(oncontinue)}>Continuer</BigButton>
  {/snippet}
</Screen>

<style>
  .death { margin: 0; text-align: center; font-family: var(--font-display); font-weight: 700; font-size: 26px; overflow-wrap: anywhere; }
</style>
