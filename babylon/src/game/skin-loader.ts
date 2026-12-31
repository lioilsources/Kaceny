// Loads a free skin's pictures (lib/game/kaceny_game.dart onLoad: images.load per frame + background).
// Fetched only when the skin is chosen, so the vector look costs nothing. A failure falls back to vector.
import { FREE_SKINS } from '../ui/generated/skins';
import type { SkinImages } from './scene';

const cache = new Map<string, Promise<SkinImages | null>>();

const image = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`skin image ${src}`));
    img.src = src;
  });

/** null = the vector skin (or an unknown id, or a skin that failed to load). */
export function loadSkin(id: string, base: string): Promise<SkinImages | null> {
  const skin = FREE_SKINS.find((s) => s.id === id);
  if (!skin) return Promise.resolve(null);
  let p = cache.get(id);
  if (!p) {
    const duck = (f: string): string => `${base}assets/skins/duck/${f}.png`;
    const names = skin.frames > 1 ? Array.from({ length: skin.frames }, (_, i) => `${id}_${i}`) : [id];
    p = Promise.all([Promise.all(names.map((n) => image(duck(n)))), image(`${base}assets/skins/bg/${id}.jpg`)])
      .then(([frames, background]) => ({ frames, background }))
      .catch((e: unknown) => {
        console.warn('Kačeny: skin unavailable', e);
        cache.delete(id);
        return null;
      });
    cache.set(id, p);
  }
  return p;
}
