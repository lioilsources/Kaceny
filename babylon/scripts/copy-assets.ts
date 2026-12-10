// npm run assets (runs before dev/build): copies what the web uses from the Flutter app's assets/
// unchanged into public/assets/ (gitignored), so the web never keeps a second copy in git.
// F3: the sound effects. The free skin pack follows; paid packs are not on the web (in-app
// purchases are dropped, plan 06 §1).
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../../assets/', import.meta.url));
const dst = fileURLToPath(new URL('../public/assets/', import.meta.url));
rmSync(dst, { recursive: true, force: true });
mkdirSync(`${dst}audio`, { recursive: true });
const wavs = readdirSync(`${src}audio`).filter((f) => f.endsWith('.wav'));
for (const f of wavs) cpSync(`${src}audio/${f}`, `${dst}audio/${f}`);
console.log(`assets: ${wavs.length} sounds`);
