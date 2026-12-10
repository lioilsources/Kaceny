// npm run assets (runs before dev/build): copies what the web uses from the Flutter app's assets/
// unchanged into public/assets/ (gitignored), so the web never keeps a second copy in git.
// The sound effects and the free skin pack (duck frames + background); paid packs are not on the
// web (in-app purchases are dropped, plan 06 §1).
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { FREE_SKINS } from '../src/ui/generated/skins';

const src = fileURLToPath(new URL('../../assets/', import.meta.url));
const dst = fileURLToPath(new URL('../public/assets/', import.meta.url));
rmSync(dst, { recursive: true, force: true });
mkdirSync(`${dst}audio`, { recursive: true });
const wavs = readdirSync(`${src}audio`).filter((f) => f.endsWith('.wav'));
for (const f of wavs) cpSync(`${src}audio/${f}`, `${dst}audio/${f}`);
let skins = 0;
mkdirSync(`${dst}skins/duck`, { recursive: true });
mkdirSync(`${dst}skins/bg`, { recursive: true });
for (const s of FREE_SKINS) {
  const ducks = readdirSync(`${src}skins/duck`).filter((f) => f === `${s.id}.png` || new RegExp(`^${s.id}_\\d+\\.png$`).test(f));
  for (const f of ducks) cpSync(`${src}skins/duck/${f}`, `${dst}skins/duck/${f}`);
  cpSync(`${src}skins/bg/${s.id}.jpg`, `${dst}skins/bg/${s.id}.jpg`);
  skins += ducks.length + 1;
}
console.log(`assets: ${wavs.length} sounds, ${FREE_SKINS.length} free skins (${skins} files)`);
