<script lang="ts">
  import type { Snippet } from 'svelte';
  import { deadTime } from '../deadTime';
  import BigButton, { type ButtonVariant } from './BigButton.svelte';
  import IconButton from './IconButton.svelte';
  import TransitionScreen from './TransitionScreen.svelte';

  /**
   * Distribution secrète : « passe le téléphone à X », puis le secret au tap.
   * Le secret n'est jamais rendu avant le tap et disparaît dès « onseen » (le parent
   * enveloppe le composant dans `{#key playerId}`). Volontairement sans transition de sortie.
   */
  let {
    color,
    name,
    revealLabel,
    secretTitle,
    secretSubtitle,
    doneLabel,
    onseen,
    onquit,
    quitTitle = 'Quitter la partie ?',
    quitSubtitle = 'La partie sera perdue.',
    quitLabel = 'Oui, quitter',
    quitVariant = 'ko',
    children,
  }: {
    color: string;
    name: string;
    revealLabel: string;
    secretTitle?: string;
    secretSubtitle?: string;
    doneLabel: string;
    onseen: () => void;
    onquit?: () => void;
    quitTitle?: string;
    quitSubtitle?: string;
    /** Bouton qui confirme la sortie (« Oui, revenir » en gris quand on ne fait que revenir à la partie). */
    quitLabel?: string;
    quitVariant?: ButtonVariant;
    children?: Snippet;
  } = $props();

  let shown = $state(false);
  let confirmQuit = $state(false);

  /** Temps mort à chaque changement de vue : un double tap ne révèle pas le secret du joueur suivant ni ne valide sans lecture. */
  let guard = deadTime();
  const reveal = () =>
    guard(() => {
      shown = true;
      guard = deadTime();
    })();
  const done = () => guard(() => onseen())();
</script>

{#if confirmQuit}
  <TransitionScreen
    {color}
    title={quitTitle}
    subtitle={quitSubtitle}
    actionLabel="Non, on continue"
    onaction={() => {
      confirmQuit = false;
      guard = deadTime();
    }}
  >
    <BigButton variant={quitVariant} size="md" onclick={() => onquit?.()}>{quitLabel}</BigButton>
  </TransitionScreen>
{:else if !shown}
  <TransitionScreen
    {color}
    eyebrow="Passe le téléphone à"
    title={name}
    subtitle="Les autres, on ne regarde pas !"
    actionLabel={revealLabel}
    onaction={reveal}
  >
    {#snippet top()}
      {#if onquit}<IconButton icon="home" label="Quitter" tone="onColor" onclick={() => (confirmQuit = true)} />{/if}
    {/snippet}
  </TransitionScreen>
{:else}
  <TransitionScreen
    {color}
    title={secretTitle}
    subtitle={secretSubtitle}
    actionLabel={doneLabel}
    onaction={done}
    {children}
  />
{/if}
