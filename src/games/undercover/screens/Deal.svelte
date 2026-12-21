<script lang="ts">
  import { wordFontSize } from '../logic/wordSize';
  import SecretDeal from '../../../lib/ui/SecretDeal.svelte';

  /** Distribution de l'Undercover : le mot du joueur, ou l'annonce à Mr White (`word` à null). */
  let {
    name,
    word,
    onseen,
    doneLabel = "J'ai retenu",
    onquit,
  }: { name: string; word: string | null; onseen: () => void; doneLabel?: string; onquit?: () => void } = $props();
</script>

<SecretDeal
  color="var(--undercover)"
  {name}
  revealLabel="C'est moi, voir mon mot"
  secretTitle={word === null ? 'Mr White' : undefined}
  secretSubtitle={word === null ? "Tu n'as pas de mot. Écoute et bluffe !" : undefined}
  doneLabel={word === null ? "J'ai compris" : doneLabel}
  {onseen}
  {onquit}
  quitTitle="Quitter la série ?"
  quitSubtitle="Les scores seront perdus."
>
  {#if word !== null}
    <span class="label">Ton mot</span>
    <span class="word" style:font-size="{wordFontSize(word)}px">{word}</span>
  {/if}
</SecretDeal>

<style>
  .label { font-size: 15px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; }
  .word {
    font-family: var(--font-display);
    font-weight: 700;
    line-height: 1;
    max-width: 100%;
    overflow-wrap: normal;
    word-break: normal;
    hyphens: none;
  }
</style>
