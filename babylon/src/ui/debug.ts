// components/debug_overlay.dart for ?debug: hit circles (red), sprite circles (green), shot points
// (cyan, green on a hit), where each target was tested after lag compensation (yellow), the belt zone.
import { css } from './palette';

export interface DebugTarget {
  x: number;
  y: number;
  spriteRadius: number;
  hitRadius: number;
}

export interface DebugShot {
  x: number;
  y: number;
  hit: boolean;
  at: number;
  /** Each hittable target's current and compensated centre and hit radius at the shot. */
  compensated: { nowX: number; nowY: number; thenX: number; thenY: number; r: number }[];
}

const KEEP_S = 1.5;

export class DebugLayer {
  readonly shots: DebugShot[] = [];

  add(shot: DebugShot): void {
    this.shots.push(shot);
  }

  draw(g: CanvasRenderingContext2D, clock: number, width: number, height: number, playBottom: number, targets: DebugTarget[]): void {
    while (this.shots.length > 0 && clock - this.shots[0].at > KEEP_S) this.shots.shift();
    g.save();
    g.fillStyle = css('debugHit', 0.12);
    g.fillRect(0, playBottom, width, height - playBottom);
    g.lineWidth = 1;
    for (const t of targets) {
      circle(g, t.x, t.y, t.hitRadius, css('debugHit'));
      circle(g, t.x, t.y, t.spriteRadius, css('debugSprite'));
    }
    for (const s of this.shots) {
      g.lineWidth = 1.5;
      for (const c of s.compensated) {
        g.strokeStyle = css('debugLag');
        g.beginPath();
        g.moveTo(c.nowX, c.nowY);
        g.lineTo(c.thenX, c.thenY);
        g.stroke();
        circle(g, c.thenX, c.thenY, c.r, css('debugLag'));
      }
      g.lineWidth = 2;
      g.strokeStyle = css(s.hit ? 'debugSprite' : 'debugShot');
      g.beginPath();
      g.moveTo(s.x - 10, s.y);
      g.lineTo(s.x + 10, s.y);
      g.moveTo(s.x, s.y - 10);
      g.lineTo(s.x, s.y + 10);
      g.stroke();
    }
    g.restore();
  }
}

function circle(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  g.strokeStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}
