<script lang="ts">
  import { deadTime } from '../../../../lib/deadTime';
  import BigButton from '../../../../lib/ui/BigButton.svelte';
  import NightPick from './NightPick.svelte';

  /**
   * Tour de la Sorcière : sauver la victime, puis empoisonner quelqu'un, selon les potions restantes.
   * Rien n'est transmis avant `ondone` : une Sorcière interrompue rejoue son tour en entier.
   */
  let {
    victimName,
    life,
    death,
    candidates,
    ondone,
  }: {
    victimName: string | null;
    life: boolean;
    death: boolean;
    candidates: { id: string; name: string }[];
    ondone: (d: { save: boolean; poison: string | null }) => void;
  } = $props();

  /**
   * Les loups choisissent toujours une victime avant la Sorcière (victime obligatoire) :
   * l'étape `nothing` n'arrive que sans aucune potion.
   */
  type Stage = 'save' | 'poison' | 'nothing';
  const first = (): Stage => (victimName !== null && life ? 'save' : death ? 'poison' : 'nothing');

  /** Temps mort à l'ouverture ; la liste du poison a le sien (NightPick). */
  const guard = deadTime();
  let stage = $state<Stage>(first());
  let save = false;
  let done = false;

  /**
   * La victime est dite une fois : dans « Sauver Tom ? » quand la Sorcière a sa potion de vie ;
   * sinon, sans pouvoir se prononcer sur la vie, en tête de son tour (au-dessus du poison ou de « plus de potion »).
   */
  const showVictim = $derived(victimName !== null && !life);

  function finish(poison: string | null) {
    if (done) return;
    done = true;
    ondone({ save, poison });
  }
  const decideSave = (v: boolean) => () =>
    guard(() => {
      if (stage !== 'save') return;
      save = v;
      if (death) stage = 'poison';
      else finish(null);
    })();
  const ok = () => guard(() => finish(null))();
</script>

{#if showVictim}<p class="line">Les loups ont choisi {victimName}.</p>{/if}

{#if stage === 'save'}
  <p class="ask">Sauver {victimName} ?</p>
  <BigButton variant="secondary" quiet onclick={decideSave(true)}>Sauver</BigButton>
  <BigButton variant="ghost" quiet onclick={decideSave(false)}>Non</BigButton>
{:else if stage === 'poison'}
  <NightPick
    title="Tuer quelqu'un ?"
    {candidates}
    extra={{ label: 'Personne', onpick: () => finish(null) }}
    onconfirm={(ids) => finish(ids[0])}
  />
{:else}
  <p class="ask">Tu n'as plus de potion</p>
  <BigButton variant="secondary" quiet onclick={ok}>OK</BigButton>
{/if}

<style>
  .line { margin: 0; text-align: center; font-size: 22px; font-weight: 700; opacity: 0.75; overflow-wrap: anywhere; }
  .ask {
    margin: 12px 0;
    text-align: center;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 32px;
    line-height: 1.1;
    opacity: 0.75;
    overflow-wrap: anywhere;
  }
</style>
