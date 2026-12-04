// The round loop without a view: ducks spawn, fly, get shot and fall; the magazine runs dry.
import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/rules/game-config';
import { gameRandom } from '../src/rules/random';
import { Round } from '../src/rules/round';

const STEP = 1 / 120;
const run = (r: Round, s: number): void => {
  for (let i = 0; i < Math.round(s / STEP); i++) r.step(STEP);
};

describe('Round', () => {
  it('spawns the first duck right away and keeps at most maxOnScreen flying', () => {
    const r = new Round(defaultConfig, gameRandom(1), 400, 850);
    r.step(STEP);
    expect(r.ducks.length).toBe(1);
    for (let i = 0; i < 20 * 120; i++) {
      r.step(STEP);
      expect(r.ducks.filter((d) => d.state === 'flying').length).toBeLessThanOrEqual(defaultConfig.maxOnScreen);
    }
  });

  it('a shot at a duck scores, the duck falls and is removed', () => {
    const r = new Round(defaultConfig, gameRandom(2), 400, 850);
    run(r, 1);
    const d = r.ducks.find((x) => x.state === 'flying')!;
    r.pointerDown(1, { x: d.position.x, y: d.position.y }, 1000, 0);
    const shot = r.events.find((e) => e.type === 'shot');
    expect(shot && shot.type === 'shot' && shot.hit).toBe(true);
    expect(r.score.score).toBeGreaterThan(0);
    expect(d.state).toBe('falling');
    run(r, defaultConfig.fallDurationS + 0.1);
    expect(r.ducks.includes(d)).toBe(false);
  });

  it('cooldown, dry click and a tap on the ammo belt reloading', () => {
    const r = new Round(defaultConfig, gameRandom(3), 400, 850);
    run(r, 0.1);
    r.pointerDown(1, { x: 5, y: 400 }, 0, 0);
    r.pointerDown(1, { x: 5, y: 400 }, 40, 0); // inside the 80 ms cooldown: ignored
    expect(r.magazine.rounds).toBe(defaultConfig.magazineSize - 1);
    for (let k = 1; k < defaultConfig.magazineSize; k++) r.pointerDown(1, { x: 5, y: 400 }, 1000 * k, 0);
    expect(r.magazine.empty).toBe(true);
    r.pointerDown(1, { x: 5, y: 400 }, 20000, 0);
    expect(r.events.some((e) => e.type === 'dry')).toBe(true);
    r.pointerDown(2, { x: 200, y: r.playBottom + 10 }, 21000, 0);
    expect(r.magazine.reloading).toBe(true);
    run(r, defaultConfig.reloadMs / 1000 + 0.05);
    expect(r.magazine.full).toBe(true);
  });

  it('a downward swipe reloads; the round ends after roundSeconds', () => {
    const r = new Round(defaultConfig, gameRandom(4), 400, 850);
    r.pointerDown(1, { x: 5, y: 300 }, 0, 0);
    r.pointerUp(1);
    r.pointerDown(2, { x: 100, y: 100 }, 1000, 0);
    r.pointerMove(2, { x: 105, y: 160 });
    expect(r.magazine.reloading).toBe(true);
    run(r, defaultConfig.roundSeconds + 0.1);
    expect(r.phase).toBe('over');
    expect(r.events.filter((e) => e.type === 'beep').length).toBe(defaultConfig.countdownSeconds);
  });

  it('the edge duck peeks in after firstDelayS, a hit scores its points and it drops out', () => {
    const r = new Round(defaultConfig, gameRandom(4), 400, 850);
    run(r, defaultConfig.edge.firstDelayS - 0.1);
    expect(r.edgeDuck).toBeNull();
    run(r, 0.2 + defaultConfig.edge.slideS);
    const e = r.edgeDuck!;
    expect(e).not.toBeNull();
    expect(e.hittable).toBe(true);
    const a = r.edgeArea;
    expect(e.position.x).toBeGreaterThanOrEqual(a.left);
    expect(e.position.x).toBeLessThanOrEqual(a.right);
    expect(e.position.y).toBeGreaterThanOrEqual(a.top);
    expect(e.position.y).toBeLessThanOrEqual(a.bottom);
    // Clear the flying ducks so the shot can only hit the edge duck.
    r.ducks = [];
    r.pointerDown(1, { x: e.position.x, y: e.position.y }, 1000, 0);
    expect(r.score.score).toBe(defaultConfig.edge.points + defaultConfig.precisionBonus);
    expect(e.hittable).toBe(false);
    run(r, 0.6);
    expect(r.edgeDuck).toBeNull();
  });

  it('pause freezes the round, resume continues it', () => {
    const r = new Round(defaultConfig, gameRandom(5), 400, 850);
    run(r, 1);
    const before = { elapsed: r.elapsed, ducks: r.ducks.map((d) => ({ ...d.position })) };
    r.pause();
    run(r, 2);
    expect(r.elapsed).toBe(before.elapsed);
    expect(r.ducks.map((d) => ({ ...d.position }))).toEqual(before.ducks);
    r.pointerDown(1, { x: 200, y: 300 }, 5000, 0);
    expect(r.score.shots).toBe(0);
    r.resume();
    run(r, 0.5);
    expect(r.elapsed).toBeGreaterThan(before.elapsed);
  });
});
