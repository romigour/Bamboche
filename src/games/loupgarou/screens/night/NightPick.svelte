<script lang="ts">
  import { deadTime } from '../../../../lib/deadTime';
  import BigButton from '../../../../lib/ui/BigButton.svelte';

  /** Choix de nuit : un nom (ou deux pour Cupidon), puis « Tom ? » Valider / Changer. */
  let {
    title,
    candidates,
    count = 1,
    extra,
    onconfirm,
  }: {
    title: string;
    candidates: { id: string; name: string }[];
    count?: 1 | 2;
    extra?: { label: string; onpick: () => void };
    onconfirm: (ids: string[]) => void;
  } = $props();

  /** Nouveau temps mort à chaque changement de vue : un double tap ne traverse pas vers la confirmation. */
  let guard = deadTime();
  let picked = $state<string[]>([]);
  let confirming = $state(false);
  let done = false;

  const ask = $derived(`${picked.map((id) => candidates.find((c) => c.id === id)?.name ?? id).join(' et ')} ?`);

  const toggle = (id: string) => () =>
    guard(() => {
      if (picked.includes(id)) {
        picked = picked.filter((x) => x !== id);
        return;
      }
      picked = [...picked, id];
      if (picked.length === count) {
        confirming = true;
        guard = deadTime();
      }
    })();
  const change = () =>
    guard(() => {
      picked = [];
      confirming = false;
      guard = deadTime();
    })();
  const finish = (f: () => void) => () =>
    guard(() => {
      if (done) return;
      done = true;
      f();
    })();
  const validate = finish(() => onconfirm([...picked]));
  const pickExtra = finish(() => extra?.onpick());
</script>

{#if confirming}
  <p class="ask">{ask}</p>
  <BigButton variant="secondary" quiet onclick={validate}>Valider</BigButton>
  <BigButton variant="ghost" quiet onclick={change}>Changer</BigButton>
{:else}
  <p class="title">{title}</p>
  <div class="noms">
    {#each candidates as c (c.id)}
      <button
        type="button"
        class="nom"
        aria-pressed={count === 2 ? picked.includes(c.id) : undefined}
        onclick={toggle(c.id)}>{c.name}</button
      >
    {/each}
  </div>
  {#if extra}<BigButton variant="secondary" size="md" quiet onclick={pickExtra}>{extra.label}</BigButton>{/if}
{/if}

<style>
  .title { margin: 0; text-align: center; font-family: var(--font-display); font-weight: 600; font-size: 24px; opacity: 0.75; }
  .ask {
    margin: 24px 0;
    text-align: center;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 34px;
    line-height: 1.1;
    opacity: 0.75;
    overflow-wrap: anywhere;
  }
  .noms { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .nom {
    min-height: 64px;
    padding: 6px 10px;
    border-radius: 20px;
    background: #120a26;
    border: 2px solid var(--ligne);
    color: var(--texte-doux);
    font-family: var(--font-display);
    font-weight: 600;
    font-size: 22px;
    overflow-wrap: anywhere;
  }
  .nom[aria-pressed='true'] { border-color: var(--texte-doux); background: var(--surface); }
</style>
