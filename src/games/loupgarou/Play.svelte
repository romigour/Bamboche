<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { appAudioPlayer } from '../../lib/audioPlayer';
  import { navigate } from '../../lib/router';
  import SecretDeal from '../../lib/ui/SecretDeal.svelte';
  import { keepAwake, releaseAwake } from '../../lib/wakelock';
  import {
    ackDawn,
    ackEvent,
    ackReveal,
    electMayor,
    eliminate,
    hunterShoot,
    hunterTargets,
    mayorTargets,
    nameSuccessor,
    replay,
    seeRole,
    skipVote,
    startNight,
    toDebate,
    toVote,
    voteTargets,
  } from './logic/flow';
  import { dayNotes } from './logic/notes';
  import { ROLE_INFO } from './logic/roles';
  import { alive, isAlive, nameOf, partnerOf, type LgState } from './logic/state';
  import { abandonLoupGarou, lgGame, loadSavedLoupGarou } from './session';
  import Dawn from './screens/Dawn.svelte';
  import Debate from './screens/Debate.svelte';
  import Election from './screens/Election.svelte';
  import EventScreen from './screens/EventScreen.svelte';
  import GameEnd from './screens/GameEnd.svelte';
  import Night from './screens/night/Night.svelte';
  import PauseSheet from './screens/PauseSheet.svelte';
  import Ready from './screens/Ready.svelte';
  import Reveal from './screens/Reveal.svelte';
  import RoleCard from './screens/RoleCard.svelte';
  import Vote from './screens/Vote.svelte';
  import { victoryPhrase } from './voice/cues';
  import { createNarrator } from './voice/narrator';
  import { preloadVoice, voiceUrl } from './voice/preload';

  /** Partie de Loup-Garou : distribution → (nuit menée par la voix → jour) … → fin. */
  if (!$lgGame) {
    const saved = loadSavedLoupGarou();
    if (saved) lgGame.set(saved);
    else navigate('/');
  }

  // la voix est lue par URL blob dès qu'elle est chargée (Safari et le précache : voir voice/preload.ts)
  const narrator = createNarrator(appAudioPlayer(), voiceUrl);
  onMount(() => {
    void keepAwake();
    void preloadVoice();
  });
  onDestroy(() => {
    narrator.stop();
    void releaseAwake();
  });

  const s = $derived($lgGame);
  // État d'affichage local, jamais sauvegardé.
  let paused = $state(false);
  /** Joueur qui revoit son rôle (pause du jour). */
  let peeking = $state<string | null>(null);
  /** « La nuit tombe », lancée dans le tap de « Lancer la nuit » ; null : la nuit s'ouvre sur sa porte. */
  let opening = $state.raw<Promise<void> | null>(null);
  /** Change à la reprise après une pause : la nuit repart de zéro, sur sa porte. */
  let nightKey = $state(0);
  let testing = $state<'idle' | 'playing' | 'bloque'>('idle');

  const people = (x: LgState, ids: string[]) => ids.map((id) => ({ id, name: nameOf(x, id) }));

  /** Applique `f` à la partie en cours ; rien ne change si `f` renvoie le même état. */
  function apply(f: (x: LgState) => LgState) {
    const cur = $lgGame;
    if (!cur) return;
    const next = f(cur);
    if (next === cur) return;
    lgGame.set(next);
    // fin atteinte pendant la session (jamais à la reprise d'une partie finie) : phrase de victoire, dans le
    // geste du tap pour qu'iOS la joue même après un rechargement. La fin ne vient que d'un tap de jour
    // (la nuit mène toujours à l'aube) : aucun écran de nuit ne se démonte en coupant la voix.
    const won = next.winner;
    if (next.phase === 'end' && cur.phase !== 'end' && won) narrator.say(victoryPhrase(won)).catch(() => {});
  }

  function quit() {
    narrator.stop();
    abandonLoupGarou();
    navigate('/');
  }

  function testSound() {
    testing = 'playing';
    void narrator.say('test').then(
      () => {
        if (testing === 'playing') testing = 'idle';
      },
      () => {
        if (testing === 'playing') testing = 'bloque';
      },
    );
  }

  /** Dans le tap : la phrase part tout de suite (iOS), la nuit l'attend. */
  function launch() {
    testing = 'idle';
    opening = narrator.say('nuit-tombe');
    apply(startNight);
  }

  function pause() {
    if (s?.phase === 'night') narrator.stop();
    paused = true;
  }

  function resume() {
    paused = false;
    if (s?.phase === 'night') {
      opening = null;
      nightKey++;
    }
  }

  /** Camp choisi par ce joueur, s'il est le Chien-loup. */
  const chosenCamp = (x: LgState, id: string) => (x.roles[id] === 'chienloup' ? x.dogWolf : null);

  const partnerName = (x: LgState, id: string) => {
    const p = partnerOf(x, id);
    return p === null ? null : nameOf(x, p);
  };
</script>

{#if s}
  {#if peeking}
    {@const role = s.roles[peeking]}
    {#key peeking}
      <SecretDeal
        color="var(--loupgarou)"
        name={nameOf(s, peeking)}
        revealLabel="C'est moi, voir mon rôle"
        secretTitle={ROLE_INFO[role].name}
        secretSubtitle={ROLE_INFO[role].power}
        doneLabel="C'est bon"
        onseen={() => (peeking = null)}
        onquit={() => (peeking = null)}
        quitTitle="Revenir à la partie ?"
        quitSubtitle="Le rôle ne sera pas montré."
        quitLabel="Oui, revenir"
        quitVariant="secondary"
      >
        <RoleCard {role} partnerName={partnerName(s, peeking)} chosenCamp={chosenCamp(s, peeking)} />
      </SecretDeal>
    {/key}
  {:else if s.phase === 'deal'}
    {@const player = s.players[s.dealIndex]}
    {@const role = s.roles[player.id]}
    {#key player.id}
      <SecretDeal
        color="var(--loupgarou)"
        name={player.name}
        revealLabel="C'est moi, voir mon rôle"
        secretTitle={ROLE_INFO[role].name}
        secretSubtitle={ROLE_INFO[role].power}
        doneLabel="J'ai retenu"
        onseen={() => apply(seeRole)}
        onquit={quit}
      >
        <RoleCard {role} />
      </SecretDeal>
    {/key}
  {:else if s.phase === 'ready'}
    <Ready first={s.night.number === 0} {testing} ontest={testSound} onlaunch={launch} onpause={pause} />
  {:else if s.phase === 'night'}
    {#key nightKey}
      <Night {s} {narrator} {opening} onapply={apply} onpause={pause} />
    {/key}
  {:else if s.phase === 'dawn'}
    <Dawn
      deaths={s.dawn.map((id) => ({ id, name: nameOf(s, id), role: s.roles[id] }))}
      oncontinue={() => apply(ackDawn)}
    />
  {:else if s.phase === 'event'}
    {@const event = s.events[0]}
    {#if event}
      <EventScreen
        {event}
        name={nameOf(s, event.id)}
        role={s.roles[event.id]}
        partnerName={partnerName(s, event.id)}
        targets={people(s, event.kind === 'succession' ? mayorTargets(s) : hunterTargets(s))}
        onack={() => apply(ackEvent)}
        onshoot={(id) => apply((x) => hunterShoot(x, id))}
        onsuccessor={(id) => apply((x) => nameSuccessor(x, id))}
      />
    {/if}
  {:else if s.phase === 'election'}
    <Election candidates={people(s, mayorTargets(s))} onelect={(id) => apply((x) => electMayor(x, id))} onpause={pause} />
  {:else if s.phase === 'debate'}
    <Debate
      day={s.night.number}
      alive={people(s, alive(s))}
      notes={dayNotes(s)}
      onvote={() => apply(toVote)}
      onpause={pause}
    />
  {:else if s.phase === 'vote'}
    <Vote
      candidates={people(s, voteTargets(s))}
      notes={dayNotes(s)}
      onconfirm={(id) => apply((x) => eliminate(x, id))}
      onnone={() => apply(skipVote)}
      onback={() => apply(toDebate)}
      onpause={pause}
    />
  {:else if s.phase === 'reveal'}
    {#if s.eliminated}
      <Reveal
        name={nameOf(s, s.eliminated)}
        role={s.roles[s.eliminated]}
        spared={isAlive(s, s.eliminated)}
        oncontinue={() => apply(ackReveal)}
      />
    {/if}
  {:else if s.phase === 'end' && s.winner}
    <GameEnd
      winner={s.winner}
      players={s.players.map((p) => ({
        id: p.id,
        name: p.name,
        role: s.roles[p.id],
        chosenCamp: chosenCamp(s, p.id),
        alive: isAlive(s, p.id),
        lover: s.lovers?.includes(p.id) ?? false,
      }))}
      onreplay={() => apply(replay)}
      onhome={quit}
    />
  {/if}

  {#if paused && !peeking && ['ready', 'night', 'election', 'debate', 'vote'].includes(s.phase)}
    <PauseSheet
      night={s.phase === 'night'}
      candidates={people(s, alive(s))}
      onresume={resume}
      onreveal={(id) => {
        paused = false;
        peeking = id;
      }}
      onquit={quit}
    />
  {/if}
{/if}
