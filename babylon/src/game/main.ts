// Entry point: one Babylon engine, the round stepped at a fixed rate, DOM HUD and an FX overlay.
// Port of lib/ui/game_screen.dart + kaceny_game.dart; menu, settings and overlays are DOM (ui/screens.ts).
// Deep links: ?debug shows FPS and hitboxes, ?seed=<n> repeats a round exactly, ?play (or ?seed)
// skips the menu, ?skin=<id> plays a free skin without saving it.
import { Engine } from '@babylonjs/core/Engines/engine';

import { defaultConfig, hitRadiusFor, inputLatencyS } from '../rules/game-config';
import { gameRandom } from '../rules/random';
import { Round } from '../rules/round';
import { DebugLayer } from '../ui/debug';
import { paintEdgeDuck } from '../ui/duck-paint';
import { showFps } from '../ui/fps';
import { FxLayer } from '../ui/fx';
import { byId, Hud } from '../ui/hud';
import { Reeds } from '../ui/reeds';
import { Screens } from '../ui/screens';
import { loadSettings } from '../ui/settings';
import { Sfx } from '../ui/sfx';
import { DuckScene } from './scene';
import { loadSkin } from './skin-loader';
import '../ui/style.css';

const t0 = performance.now();
const params = new URLSearchParams(location.search);
const debug = params.has('debug');
const seed = params.get('seed');

const canvas = byId<HTMLCanvasElement>('game');
const engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: false });
engine.setHardwareScalingLevel(1 / Math.min(2, devicePixelRatio));
const config = defaultConfig;
const view = new DuckScene(engine, config);
const fx = new FxLayer(byId<HTMLCanvasElement>('fx'));
const hud = new Hud(config.bottomSafeZonePt);
const round = new Round(config, gameRandom(seed === null ? undefined : Number(seed)), canvas.clientWidth, canvas.clientHeight);
const settings = loadSettings();
const dbg = debug ? new DebugLayer() : null;
const sfx = new Sfx(import.meta.env.BASE_URL);
const reeds = new Reeds(0x5eed);
const applySettings = (): void => {
  sfx.enabled = settings.sound;
  sfx.haptics = settings.haptics;
  round.autoReload = settings.autoReload;
};
applySettings();
// Audio starts only inside a user gesture: the first tap anywhere unlocks it.
addEventListener('pointerdown', () => sfx.unlock(), { capture: true });
if (debug) byId('fps').hidden = false;

// ---- Screens: menu → round → pause / end card ------------------------------
let inGame = false;
let starting = 0;
const skinParam = params.get('skin');
const start = (): void => {
  // The skin's pictures load first (cached after the first time), then the round starts.
  const token = ++starting;
  void loadSkin(skinParam ?? settings.skin, import.meta.env.BASE_URL).then((skin) => {
    if (token !== starting) return;
    view.setSkin(skin);
    begin();
  });
};
const begin = (): void => {
  fx.clear();
  dbg?.shots.splice(0);
  applySettings();
  round.restart();
  screens.showGame();
  inGame = true;
};
const pause = (): void => {
  if (!inGame || round.phase !== 'playing') return;
  round.pause();
  screens.showPause(true);
};
const resume = (): void => {
  screens.showPause(false);
  round.resume();
  acc = 0;
};
const screens = new Screens(settings, {
  play: start,
  resume,
  restart: start,
  base: import.meta.env.BASE_URL,
  click: () => sfx.ui(),
  changed: applySettings,
  menu: () => {
    starting++;
    inGame = false;
    round.pause();
    screens.showMenu();
  },
});
byId('pause').onclick = pause;
// Leaving the tab or the app mid-round pauses it (game_screen.dart AppLifecycleListener).
document.addEventListener('visibilitychange', () => document.hidden && pause());
addEventListener('blur', pause);

const resize = (): void => {
  engine.resize();
  round.width = canvas.clientWidth;
  round.height = canvas.clientHeight;
  round.topInset = parseFloat(getComputedStyle(byId('top')).top) || 0;
  view.fit(round.width, round.height, round.playBottom);
};
addEventListener('resize', resize);
resize();

// ---- Input: shots fire on pointer-down, no gesture delay (§3.1) -------------
let lastStep = performance.now();
const pt = (e: PointerEvent): { x: number; y: number } => {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  round.pointerDown(e.pointerId, pt(e), e.timeStamp, (performance.now() - lastStep) / 1000);
});
canvas.addEventListener('pointermove', (e) => round.pointerMove(e.pointerId, pt(e)));
const up = (e: PointerEvent): void => round.pointerUp(e.pointerId);
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
addEventListener('keydown', (e) => {
  if (!inGame) return;
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (round.phase === 'paused') resume();
    else pause();
  } else if (round.phase === 'playing' && (e.key === 'r' || e.key === 'R' || e.key === ' ')) {
    round.requestReload();
  }
});

// ---- Loop -------------------------------------------------------------------
const STEP = 1 / 120;
let acc = 0;
let first = true;
const fpsEl = byId('fps');

function drainEvents(): void {
  for (const ev of round.events) {
    if (ev.type === 'shot') {
      sfx.shot();
      fx.ring(ev.at.x, ev.at.y, ev.hit);
      if (ev.hit) {
        const t = ev.target;
        if (t.isBig) sfx.hitEdge();
        else sfx.hit();
        fx.feathers(t.position.x, t.position.y, t.spriteRadius / 20, t.isBig ? 12 : 7);
        fx.popup(t.position.x, t.position.y - t.spriteRadius - 8, ev.gained, ev.precise, ev.multiplier);
      } else {
        sfx.miss();
      }
      if (dbg) {
        const then = ev.time - inputLatencyS(config);
        dbg.add({
          x: ev.at.x,
          y: ev.at.y,
          hit: ev.hit,
          at: round.clock,
          compensated: round.targets.filter((t) => t.hittable || (ev.hit && t === ev.target)).map((t) => {
            const c = t.positionAt(then);
            return { nowX: t.position.x, nowY: t.position.y, thenX: c.x, thenY: c.y, r: hitRadiusFor(config, t.spriteRadius) };
          }),
        });
      }
    } else if (ev.type === 'dry') {
      sfx.empty();
    } else if (ev.type === 'reload') {
      sfx.reload();
    } else if (ev.type === 'beep') {
      sfx.countdown();
    } else if (ev.type === 'over') {
      sfx.roundEnd();
      const r = round.result;
      screens.showOver({ score: r.score, accuracy: r.shots === 0 ? 0 : r.hits / r.shots, bestStreak: r.bestStreak });
    }
  }
  round.events.length = 0;
}

function drawEdgeDuck(g: CanvasRenderingContext2D): void {
  const e = round.edgeDuck;
  if (!e) return;
  const c = e.clip;
  g.save();
  g.beginPath();
  g.rect(c.left, c.top, c.right - c.left, c.bottom - c.top);
  g.clip();
  g.translate(e.position.x, e.position.y);
  g.rotate(e.angle);
  paintEdgeDuck(g, e.spec.heightPt, e.facing, e.blink, e.dazed, e.life);
  g.restore();
}

function drawDebug(g: CanvasRenderingContext2D): void {
  if (!dbg) return;
  const targets = round.targets.map((t) => ({ x: t.position.x, y: t.position.y, spriteRadius: t.spriteRadius, hitRadius: hitRadiusFor(config, t.spriteRadius) }));
  dbg.draw(g, round.clock, round.width, round.height, round.playBottom, targets);
}

engine.runRenderLoop(() => {
  // The menu covers the canvas: nothing to draw there after the first frame.
  if (!inGame && !first) return;
  const dt = Math.min(0.25, engine.getDeltaTime() / 1000);
  acc += dt;
  while (acc >= STEP) {
    round.step(STEP);
    acc -= STEP;
    lastStep = performance.now();
  }
  drainEvents();
  view.sync(round.ducks);
  const live = round.phase === 'playing';
  if (live) {
    fx.update(dt);
    reeds.update(dt);
  }
  view.drift(live ? dt : 0);
  fx.draw((g) => {
    drawEdgeDuck(g);
    reeds.draw(g, round.width, round.height, round.playBottom);
  }, drawDebug);
  const m = round.magazine;
  hud.update({
    timeLeft: round.timeLeft,
    countdown: round.timeLeft <= config.countdownSeconds,
    score: round.score.score,
    multiplier: round.score.multiplier,
    rounds: m.rounds,
    magazineSize: m.size,
    reloading: m.reloading,
    reloadProgress: m.reloadProgress,
  });
  view.scene.render();
  if (first && view.scene.isReady()) {
    first = false;
    void sfx.preload();
    console.info(`first frame ${((performance.now() - t0) / 1000).toFixed(2)} s`);
    (window as { __firstFrameMs?: number }).__firstFrameMs = performance.now(); // read by the F0 measurement
  }
  if (debug) showFps(fpsEl, engine.getFps());
});

if (params.has('play') || seed !== null) start();
else screens.showMenu();
