<script lang="ts">
  /** Rappels publics du jour (Maire, Corbeau…), au-dessus des noms. */
  let { notes }: { notes: string[] } = $props();
</script>

{#if notes.length > 0}
  <ul>
    {#each notes as note (note)}<li>{note}</li>{/each}
  </ul>
{/if}

<style>
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  li { border-radius: 18px; border: 2px solid var(--loupgarou); padding: 10px 14px; font-size: 16px; font-weight: 700; overflow-wrap: anywhere; }
</style>
