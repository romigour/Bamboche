<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { deadTime } from '../../../../lib/deadTime';
  import BigButton from '../../../../lib/ui/BigButton.svelte';
  import {
    chooseLovers,
    cupidonDone,
    currentStep,
    dogWolfChoose,
    endNight,
    guardChoose,
    guardTargets,
    loversDone,
    ravenChoose,
    ravenTargets,
    seerChoose,
    seerDone,
    seerTargets,
    whiteWolfChoose,
    whiteWolfTargets,
    witchDecide,
    witchTargets,
    wolfTargets,
    wolvesChoose,
    wolvesPass,
  } from '../../logic/flow';
  import { ROLE_INFO } from '../../logic/roles';
  import { alive, nameOf, type LgState, type NightStep } from '../../logic/state';
  import { GAP_MS, LOVERS_MS, sleepPhrase, wakePhrase } from '../../voice/cues';
  import { VoiceError, type Narrator } from '../../voice/narrator';
  import type { PhraseId } from '../../voice/phrases';
  import NightFrame from './NightFrame.svelte';
  import NightPick from './NightPick.svelte';
  import WitchStep from './WitchStep.svelte';

  /**
   * Nuit menée à voix haute : réveil du rôle, son action, écran noir, « rendors-toi », silence, appel suivant.
   * Aucun nom n'est à l'écran pendant qu'une phrase est dite. La boucle relit `s` à chaque tour :
   * une étape n'avance qu'à sa validation, donc une étape interrompue reprend à sa phrase de réveil.
   */
  let {
    s,
    narrator,
    opening,
    onapply,
    onpause,
  }: {
    s: LgState;
    narrator: Narrator;
    /** « La nuit tombe », lancée dans le tap de « Lancer la nuit » ; null à la reprise (porte). */
    opening: Promise<void> | null;
    onapply: (f: (x: LgState) => LgState) => void;
    onpause: () => void;
  } = $props();

  type Person = { id: string; name: string };
  type View =
    | { kind: 'noir' }
    | { kind: 'porte' }
    | { kind: 'panne' }
    | { kind: 'choix'; title: string; candidates: Person[]; count: 1 | 2; none?: boolean }
    | { kind: 'rien'; text: string }
    | { kind: 'vision'; name: string; role: string }
    | { kind: 'epaules'; lovers: string }
    | { kind: 'sorciere'; victimName: string | null; life: boolean; death: boolean; candidates: Person[] };

  const NOIR: View = { kind: 'noir' };
  let view = $state.raw<View>(NOIR);
  /** Change à chaque vue montrée : ses composants repartent de zéro (sélection, temps mort). */
  let shown = $state(0);
  /** Nouveau temps mort à chaque vue : un double tap ne traverse pas (Valider → J'ai vu). */
  let guard = deadTime();
  /** Réponse attendue par la boucle. */
  let reply: ((value: unknown) => void) | null = null;
  /** Démontée (pause, sortie) : plus jamais de voix ni d'onapply. */
  let cancelled = false;

  function show(v: View) {
    view = v;
    shown++;
    guard = deadTime();
  }
  /** Montre une vue et attend le geste qui la valide. */
  function ask<T = void>(v: View): Promise<T> {
    show(v);
    return new Promise<T>((resolve) => {
      reply = resolve as (value: unknown) => void;
    });
  }
  /** Geste qui valide : écran noir dans le même gestionnaire, puis la boucle reprend. */
  function answer(value?: unknown) {
    const r = reply;
    if (!r) return;
    reply = null;
    view = NOIR;
    r(value);
  }
  const done = () => guard(() => answer())();

  function check() {
    if (cancelled) throw new VoiceError('arrete');
  }
  async function say(id: PhraseId) {
    check();
    await narrator.say(id);
    check();
  }
  async function wait(ms: number) {
    check();
    await narrator.pause(ms);
    check();
  }
  /** Fait avancer la partie, puis attend que `s` soit à jour avant de le relire. */
  async function apply(f: (x: LgState) => LgState) {
    check();
    onapply(f);
    await tick();
    check();
  }

  const people = (ids: string[]): Person[] => ids.map((id) => ({ id, name: nameOf(s, id) }));

  /** Un joueur parmi `ids`. */
  async function askOne(title: string, ids: string[]): Promise<string> {
    return (await ask<string[]>({ kind: 'choix', title, candidates: people(ids), count: 1 }))[0];
  }
  /** Un joueur parmi `ids`, ou « Personne » (null). */
  async function askOneOrNone(title: string, ids: string[]): Promise<string | null> {
    return (await ask<string[]>({ kind: 'choix', title, candidates: people(ids), count: 1, none: true }))[0] ?? null;
  }

  /** Action du rôle réveillé ; elle se termine écran noir. */
  async function play(step: NightStep) {
    switch (step) {
      case 'amoureux':
        await wait(LOVERS_MS);
        await apply(loversDone);
        return;
      case 'cupidon':
        if (s.lovers === null) {
          const [a, b] = await ask<string[]>({
            kind: 'choix',
            title: 'Choisis les deux amoureux',
            candidates: people(alive(s)),
            count: 2,
          });
          await apply((x) => chooseLovers(x, a, b));
        }
        await say('cupidon-epaules');
        // les noms reviennent avec la consigne : après une reprise entre « Valider » et « C'est fait »,
        // Cupidon les a peut-être oubliés (il est seul réveillé)
        await ask({ kind: 'epaules', lovers: (s.lovers ?? []).map((id) => nameOf(s, id)).join(' et ') });
        await apply(cupidonDone);
        return;
      case 'voyante': {
        // à la reprise, un choix déjà validé n'est pas redemandé : la vision revient
        if (s.night.seen === null) {
          const id = await askOne('Qui veux-tu découvrir ?', seerTargets(s));
          await apply((x) => seerChoose(x, id));
        }
        const seen = s.night.seen;
        if (seen !== null) {
          await ask({ kind: 'vision', name: nameOf(s, seen), role: ROLE_INFO[s.roles[seen]].name });
          await apply(seerDone);
        }
        return;
      }
      case 'chienloup': {
        const [camp] = await ask<('village' | 'loups')[]>({
          kind: 'choix',
          title: 'Quel camp choisis-tu ?',
          candidates: [
            { id: 'village', name: 'Le village' },
            { id: 'loups', name: 'Les loups' },
          ],
          count: 1,
        });
        await apply((x) => dogWolfChoose(x, camp));
        return;
      }
      case 'salvateur': {
        const id = await askOne('Qui veux-tu protéger ?', guardTargets(s));
        await apply((x) => guardChoose(x, id));
        return;
      }
      case 'loups': {
        // il ne reste que des loups, et le Loup blanc les empêche encore de gagner
        if (wolfTargets(s).length === 0) {
          await ask({ kind: 'rien', text: "Il n'y a plus personne à dévorer" });
          await apply(wolvesPass);
          return;
        }
        const id = await askOne('Qui dévorer cette nuit ?', wolfTargets(s));
        await apply((x) => wolvesChoose(x, id));
        return;
      }
      case 'loupblanc': {
        const targets = whiteWolfTargets(s);
        let id: string | null = null;
        if (targets.length === 0) await ask({ kind: 'rien', text: "Il n'y a plus d'autre loup" });
        else id = await askOneOrNone('Dévorer un loup ?', targets);
        await apply((x) => whiteWolfChoose(x, id));
        return;
      }
      case 'corbeau': {
        const id = await askOneOrNone('Qui accuses-tu ?', ravenTargets(s));
        await apply((x) => ravenChoose(x, id));
        return;
      }
      case 'sorciere': {
        const victim = s.night.victim;
        const d = await ask<{ save: boolean; poison: string | null }>({
          kind: 'sorciere',
          victimName: victim === null ? null : nameOf(s, victim),
          life: s.potions.life,
          death: s.potions.death,
          candidates: people(witchTargets(s)),
        });
        await apply((x) => witchDecide(x, d));
        return;
      }
    }
  }

  async function run(start: Promise<void>) {
    try {
      await start;
      check();
      for (;;) {
        const step = currentStep(s);
        if (step === null) {
          await say('jour');
          await apply(endNight);
          return;
        }
        await say(wakePhrase(step, s.night.number));
        await play(step);
        await say(sleepPhrase(step));
        await wait(GAP_MS);
      }
    } catch (e) {
      if (cancelled || (e instanceof VoiceError && e.kind === 'arrete')) return;
      // un bogue ne laisse pas un écran noir muet : il est noté, et « Réessayer » rejoue l'étape
      if (!(e instanceof VoiceError)) console.error(e);
      show({ kind: 'panne' });
    }
  }

  /** Porte de reprise et « Réessayer » : la phrase part dans le tap (iOS), puis la boucle l'attend. */
  const restart = () =>
    guard(() => {
      if (view.kind !== 'porte' && view.kind !== 'panne') return;
      view = NOIR;
      void run(say('nuit-reprend'));
    })();

  onMount(() => {
    if (opening) void run(opening);
    else show({ kind: 'porte' });
    return () => {
      cancelled = true;
      narrator.stop();
    };
  });
</script>

<NightFrame {onpause}>
  {#key shown}
    {#if view.kind === 'porte'}
      <p class="line">La nuit reprend. Fermez tous les yeux.</p>
      <BigButton variant="secondary" quiet onclick={restart}>Reprendre la nuit</BigButton>
    {:else if view.kind === 'panne'}
      <p class="big">Le son ne marche pas</p>
      <BigButton variant="secondary" quiet onclick={restart}>Réessayer</BigButton>
    {:else if view.kind === 'choix'}
      <NightPick
        title={view.title}
        candidates={view.candidates}
        count={view.count}
        extra={view.none ? { label: 'Personne', onpick: () => answer([]) } : undefined}
        onconfirm={answer}
      />
    {:else if view.kind === 'rien'}
      <p class="ask">{view.text}</p>
      <BigButton variant="secondary" quiet onclick={done}>OK</BigButton>
    {:else if view.kind === 'vision'}
      <p class="line">{view.name} est</p>
      <p class="big">{view.role}</p>
      <BigButton variant="secondary" quiet onclick={done}>J'ai vu</BigButton>
    {:else if view.kind === 'epaules'}
      <p class="line">Touche l'épaule de {view.lovers}, puis reviens.</p>
      <BigButton variant="secondary" quiet onclick={done}>C'est fait</BigButton>
    {:else if view.kind === 'sorciere'}
      <WitchStep
        victimName={view.victimName}
        life={view.life}
        death={view.death}
        candidates={view.candidates}
        ondone={answer}
      />
    {/if}
  {/key}
</NightFrame>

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
  }
  .big {
    margin: 0 0 24px;
    text-align: center;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 46px;
    line-height: 1.05;
    opacity: 0.75;
    overflow-wrap: anywhere;
  }
</style>
