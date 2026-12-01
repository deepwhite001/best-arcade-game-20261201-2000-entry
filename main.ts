// Lumen Drift entrypoint: copies game/ and screenshots/ from this repository
// into the output directory and writes /output/dossier.json with buildDossier
// from vendor/makefun-game.ts. Node 22 TypeScript, standard library only.
// Run locally: MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it twice; both runs write identical bytes.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTreeIntoOutput(name: string): void {
  const source = join(repoRoot, name);
  if (!existsSync(source)) throw new Error(`main.ts: ${name}/ is missing from the repository`);
  cpSync(source, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
// A previous run's stale files must not leak into this run's output.
for (const name of ['game', 'screenshots', 'dossier.json']) {
  const target = join(outputDir, name);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}
copyTreeIntoOutput('game');
copyTreeIntoOutput('screenshots');

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

// The hand-in is exactly these three entries: nothing stale may leak in.
const handedIn = readdirSync(outputDir).sort();
const expected = ['dossier.json', 'game', 'screenshots'];
if (JSON.stringify(handedIn) !== JSON.stringify(expected)) {
  throw new Error(`main.ts: unexpected output entries: ${handedIn.join(', ')}`);
}
