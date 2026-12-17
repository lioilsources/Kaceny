// lib/game/components/edge_duck_component.dart without Flame: the big duck peeking in from a random
// edge (§4.1). Slides in, looks around for minShowS–maxShowS, slides back; the only target without
// a flight path. Random draws in the Dart order (edge, facing, show time, then position along the edge).
import type { EdgeDuckSpec, GameConfig } from './game-config';
import type { HitTarget } from './hit-resolver';
import { PositionHistory } from './position-history';
import type { GameRandom } from './random';
import { vec, type Vec } from './vec';

export type ScreenEdge = 'left' | 'right' | 'top' | 'bottom';
const EDGES: readonly ScreenEdge[] = ['left', 'right', 'top', 'bottom'];

type EdgePhase = 'slideIn' | 'show' | 'slideOut' | 'hit';

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Dazed after a hit, then a quicker drop back out of view. */
const DAZED_S = 0.35;
const DROP_S = 0.18;

const ease = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export class EdgeDuck implements HitTarget {
  readonly edge: ScreenEdge;
  /** 1 = beak to the right, -1 = left. */
  readonly facing: number;
  readonly spriteRadius: number;
  readonly history: PositionHistory;
  readonly position: Vec = vec();
  /** Painter rotation: the painter peeks up out of a bottom edge. */
  readonly angle: number;
  /** Clip rectangle: the neck vanishes behind the edge, the HUD bands and the belt. */
  readonly clip: Rect;
  readonly isBig = true;
  removed = false;
  /** Seconds since it appeared: blink and dazed animation. */
  life = 0;
  private phase: EdgePhase = 'slideIn';
  private t = 0;
  private out = 0;
  private readonly showS: number;
  private readonly hidden = vec();
  private readonly shown = vec();

  constructor(readonly spec: EdgeDuckSpec, config: GameConfig, random: GameRandom, area: Rect, clock: number) {
    this.edge = EDGES[random.nextInt(EDGES.length)];
    this.facing = random.nextBool() ? 1 : -1;
    this.showS = spec.minShowS + random.nextDouble() * (spec.maxShowS - spec.minShowS);
    this.spriteRadius = (spec.heightPt / 2) * 0.72;
    this.history = new PositionHistory(config.historySize);
    this.clip = { ...area };
    const r = spec.heightPt * 0.36; // head radius as drawn
    const along = 0.2 + random.nextDouble() * 0.6;
    // Head centre ends up revealFraction of the head height inside the edge.
    const inside = spec.revealFraction * 2 * r - r;
    const outside = r * 1.2;
    const w = area.right - area.left;
    const h = area.bottom - area.top;
    switch (this.edge) {
      case 'bottom': {
        const x = area.left + w * along;
        this.set(x, area.bottom + outside, x, area.bottom - inside);
        this.angle = 0;
        break;
      }
      case 'top': {
        const x = area.left + w * along;
        this.set(x, area.top - outside, x, area.top + inside);
        this.angle = Math.PI;
        break;
      }
      case 'left': {
        const y = area.top + h * along;
        this.set(area.left - outside, y, area.left + inside, y);
        this.angle = Math.PI / 2;
        break;
      }
      case 'right': {
        const y = area.top + h * along;
        this.set(area.right + outside, y, area.right - inside, y);
        this.angle = -Math.PI / 2;
        break;
      }
    }
    this.position.x = this.hidden.x;
    this.position.y = this.hidden.y;
    this.history.record(clock, this.position.x, this.position.y);
  }

  get hittable(): boolean { return this.phase !== 'hit' && this.out > 0.25; }
  get points(): number { return this.spec.points; }
  get dazed(): boolean { return this.phase === 'hit'; }

  /** Blinks once in a while (0 open … 1 closed). */
  get blink(): number {
    const p = (this.life * 1.3) % 2.2;
    return p < 0.12 ? Math.sin((p / 0.12) * Math.PI) : 0;
  }

  positionAt(time: number, out?: Vec): Vec {
    if (this.history.isEmpty) return { x: this.position.x, y: this.position.y };
    return this.history.sample(time, out);
  }

  update(dt: number, clock: number): void {
    this.t += dt;
    this.life += dt;
    const slide = this.spec.slideS;
    switch (this.phase) {
      case 'slideIn':
        this.out = ease(this.t / slide);
        if (this.t >= slide) this.next('show');
        break;
      case 'show':
        this.out = 1;
        if (this.t >= this.showS) this.next('slideOut');
        break;
      case 'slideOut':
        this.out = 1 - ease(this.t / slide);
        if (this.t >= slide) this.removed = true;
        break;
      case 'hit':
        if (this.t > DAZED_S) {
          this.out = 1 - ease((this.t - DAZED_S) / DROP_S);
          if (this.t >= DAZED_S + DROP_S) this.removed = true;
        }
        break;
    }
    const k = Math.min(1, Math.max(0, this.out));
    this.position.x = Math.fround(this.hidden.x + (this.shown.x - this.hidden.x) * k);
    this.position.y = Math.fround(this.hidden.y + (this.shown.y - this.hidden.y) * k);
    this.history.record(clock, this.position.x, this.position.y);
  }

  onShot(): void {
    this.next('hit');
  }

  private next(p: EdgePhase): void {
    this.phase = p;
    this.t = 0;
  }

  private set(hx: number, hy: number, sx: number, sy: number): void {
    this.hidden.x = Math.fround(hx);
    this.hidden.y = Math.fround(hy);
    this.shown.x = Math.fround(sx);
    this.shown.y = Math.fround(sy);
  }
}
