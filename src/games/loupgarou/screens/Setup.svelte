<script lang="ts">
  import { players } from '../../../lib/players';
  import { navigate } from '../../../lib/router';
  import { TEAM_COLORS } from '../../../lib/teams';
  import BigButton from '../../../lib/ui/BigButton.svelte';
  import Icon from '../../../lib/ui/Icon.svelte';
  import Screen from '../../../lib/ui/Screen.svelte';
  import Stepper from '../../../lib/ui/Stepper.svelte';
  import Switch from '../../../lib/ui/Switch.svelte';
  import { compositionSummary, freeSeats, maxWolves, suggestedWolves, validateComposition } from '../logic/composition';
  import { ROLE_INFO, SPECIAL_ROLES, VILLAGE_ROLES, WOLF_SIDE_ROLES, type SpecialRole } from '../logic/roles';
  import { lgMayor, lgSpecials } from '../setup';
  import { VOICE_CREDIT } from '../voice/phrases';

  /** « Qui joue ? » : les joueurs de la soirée, le nombre de loups, les rôles spéciaux et l'option Maire. */
  let { onstart, onback }: { onstart: (wolves: number) => void; onback: () => void } = $props();

  let chosen = $state(suggestedWolves($players.length));
  const wolvesMax = $derived(maxWolves($players.length, $lgSpecials));
  /** Le choix reste dans les bornes si le nombre de joueurs ou les rôles changent. */
  const wolves = $derived(Math.min(Math.max(chosen, 1), wolvesMax));

  const compo = $derived({ wolves, specials: $lgSpecials, mayor: $lgMayor });
  const check = $derived(validateComposition($players.length, compo));

  const free = $derived(freeSeats($players.length, compo));
  const seats = $derived.by(() => {
    const n = free;
    if (n < 0) return `${-n} ${n < -1 ? 'rôles' : 'rôle'} de trop`;
    return n === 0 ? 'Toutes les places sont prises' : `Il reste ${n} ${n > 1 ? 'places' : 'place'}`;
  });

  const GROUPS = [
    { id: 'village', title: 'Village', roles: VILLAGE_ROLES },
    { id: 'loups', title: 'Loups et solitaires', roles: WOLF_SIDE_ROLES },
  ];

  /** Active ou retire un rôle, en gardant l'ordre de SPECIAL_ROLES. */
  function toggle(role: SpecialRole, on: boolean) {
    lgSpecials.update((list) => SPECIAL_ROLES.filter((r) => (r === role ? on : list.includes(r))));
  }
</script>

<Screen color="loupgarou" eyebrow="Loup-Garou" title="Qui joue ?" back={onback} backLabel="Retour à l'accueil">
  <div class="list">
    {#each $players as p, i (p.id)}
      <div class="row">
        <span class="av" style:background={`var(--${TEAM_COLORS[i % TEAM_COLORS.length]})`}>{p.name.charAt(0).toUpperCase()}</span>
        <span class="name">{p.name}</span>
      </div>
    {/each}
    <BigButton variant="secondary" onclick={() => navigate('/joueurs', { retour: '/loupgarou' })}>
      <Icon name="plus" size={16} stroke={3} />Configurer les joueurs
    </BigButton>
  </div>

  <div class="wolves">
    <span class="label">Loups-garous</span>
    <Stepper
      value={wolves}
      min={1}
      max={wolvesMax}
      lessLabel="Un loup de moins"
      moreLabel="Un loup de plus"
      onchange={(n) => (chosen = n)}
    />
  </div>

  <p class="seats" class:over={free < 0} aria-live="polite">{seats}</p>

  {#each GROUPS as g (g.id)}
    <div class="list" role="group" aria-labelledby="camp-{g.id}">
      <h2 id="camp-{g.id}">{g.title}</h2>
      {#each g.roles as role (role)}
        <Switch
          checked={$lgSpecials.includes(role)}
          label={ROLE_INFO[role].name}
          description={ROLE_INFO[role].power}
          onchange={(v) => toggle(role, v)}
        />
      {/each}
    </div>
  {/each}

  <div class="list" role="group" aria-labelledby="camp-option">
    <h2 id="camp-option">Option</h2>
    <Switch
      checked={$lgMayor}
      label="Maire"
      description="Le village l'élit le premier jour. Sa voix compte double et tranche les égalités. Un Maire qui meurt nomme la personne qui le remplace."
      onchange={(v) => lgMayor.set(v)}
    />
  </div>

  {#if check.ok || VOICE_CREDIT !== null}
    <div class="summary">
      {#if check.ok}<p class="compo">{compositionSummary($players.length, compo)}</p>{/if}
      {#if VOICE_CREDIT !== null}<p class="credit">{VOICE_CREDIT}</p>{/if}
    </div>
  {/if}

  {#snippet footer()}
    {#if check.error}<p class="error" aria-live="polite">{check.error}</p>{/if}
    <BigButton variant="pop" disabled={!check.ok} onclick={() => onstart(wolves)}>Lancer<Icon name="chevron" size={22} stroke={3} /></BigButton>
  {/snippet}
</Screen>

<style>
  .list { display: flex; flex-direction: column; gap: 8px; }
  .row { display: flex; align-items: center; gap: 12px; background: var(--surface); border-radius: 18px; padding: 10px 14px; }
  .av {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: var(--nuit);
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .name { font-family: var(--font-display); font-weight: 600; font-size: 19px; }
  .wolves { display: flex; align-items: center; gap: 12px; }
  .label { font-family: var(--font-display); font-weight: 600; font-size: 18px; }
  h2 { margin: 0; font-size: 13px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; color: var(--texte-doux); }
  .seats {
    position: sticky;
    top: calc(8px + env(safe-area-inset-top));
    z-index: 1;
    margin: 0;
    align-self: center;
    border-radius: 999px;
    background: var(--loupgarou);
    color: var(--nuit);
    padding: 8px 16px;
    font-family: var(--font-display);
    font-weight: 600;
    font-size: 16px;
  }
  .seats.over { background: var(--ko); }
  .summary { display: flex; flex-direction: column; gap: 6px; text-align: center; }
  .compo { margin: 0; font-weight: 800; font-size: 16px; color: var(--texte-doux); }
  .credit { margin: 0; font-size: 12px; color: var(--texte-doux); }
  .error { margin: 0; color: var(--ko); font-weight: 800; font-size: 15px; text-align: center; }
</style>
