/**
 * Voix du Loup-Garou (voir README, « Voix du Loup-Garou »).
 *   npm run voix-loupgarou -- [ids…]                  génère les phrases demandées (toutes sans id) avec Piper
 *   npm run voix-loupgarou -- --sortie <dossier>      écrit les MP3 ailleurs que public/loupgarou/voix/
 *   npm run voix-loupgarou -- --depuis <dossier>      sans Piper : part de <id>.wav, .m4a ou .mp3 enregistrés à la main
 * Variables d'environnement : PIPER_BIN (exécutable), PIPER_MODEL (fichier .onnx), PIPER_SPEAKER (facultatif).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { PHRASES, PHRASE_IDS, type PhraseId } from '../src/games/loupgarou/voice/phrases';
import { budgetReport, ffmpegVoiceArgs } from './loupgarou/voice';

const WORK = resolve('scripts/.voix-loupgarou');
const PUBLIC = resolve('public/loupgarou/voix');
const USAGE = 'Usage : npm run voix-loupgarou -- [ids…] [--sortie <dossier>] [--depuis <dossier>]';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const only: PhraseId[] = [];
let out = PUBLIC;
let from: string | undefined;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--sortie' || arg === '--depuis') {
    const dir = args[++i];
    if (!dir) fail(`Il manque le dossier après ${arg}.\n${USAGE}`);
    if (arg === '--sortie') out = resolve(dir);
    else from = resolve(dir);
  } else if ((PHRASE_IDS as string[]).includes(arg)) only.push(arg as PhraseId);
  else fail(`Phrase inconnue : « ${arg} ». Phrases : ${PHRASE_IDS.join(', ')}\n${USAGE}`);
}

const { PIPER_BIN, PIPER_MODEL, PIPER_SPEAKER } = process.env;
if (!from && (!PIPER_BIN || !PIPER_MODEL)) {
  fail('Il faut PIPER_BIN et PIPER_MODEL (ou --depuis <dossier>) : voir README, section « Voix du Loup-Garou ».');
}

/** Fichier audio de départ : enregistré à la main, ou produit par Piper. */
function source(id: PhraseId): string {
  if (from) {
    const found = ['wav', 'm4a', 'mp3'].map((ext) => join(from, `${id}.${ext}`)).find((f) => existsSync(f));
    if (!found) throw new Error(`pas de ${id}.wav, .m4a ou .mp3 dans ${from}`);
    return found;
  }
  const wav = join(WORK, `${id}.wav`);
  execFileSync(
    PIPER_BIN!,
    ['--model', PIPER_MODEL!, ...(PIPER_SPEAKER ? ['--speaker', PIPER_SPEAKER] : []), '--output_file', wav],
    { input: PHRASES[id], stdio: ['pipe', 'ignore', 'inherit'] },
  );
  return wav;
}

mkdirSync(WORK, { recursive: true });
mkdirSync(out, { recursive: true });
const problems: string[] = [];
for (const id of only.length ? only : PHRASE_IDS) {
  try {
    console.log(`- ${id}`);
    const input = source(id);
    const output = join(out, `${id}.mp3`);
    if (resolve(input) === output) throw new Error('le dossier de départ et le dossier de sortie sont les mêmes');
    execFileSync(ffmpegPath as unknown as string, ffmpegVoiceArgs(input, output), { stdio: 'inherit' });
  } catch (err) {
    problems.push(`${id} : ${(err as Error).message}`);
  }
}

const sizes: Record<string, number> = {};
for (const f of readdirSync(out).filter((f) => f.endsWith('.mp3'))) sizes[f] = statSync(join(out, f)).size;
console.log(`\n${out}`);
for (const [f, n] of Object.entries(sizes)) console.log(`  ${f} : ${(n / 1024).toFixed(0)} Ko`);
const { total, over } = budgetReport(sizes);
console.log(`Total : ${(total / 1024 / 1024).toFixed(2)} Mo`);
if (over) console.log('⚠ Au-delà du budget de 1,5 Mo.');
if (problems.length) fail(`\n${problems.length} phrase(s) en échec :\n  ${problems.join('\n  ')}`);
