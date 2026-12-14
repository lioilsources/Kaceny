// lib/game/components/effects.dart on a 2D overlay canvas: impact rings and score popups.
// and feather bursts. Drawn above the Babylon canvas, in pt.
import { css } from './palette';

interface Fx {
  kind: 'ring' | 'popup';
  x: number;
  y: number;
  t: number;
  hit: boolean;
  text: string;
  precise: boolean;
}

interface Feather {
  x: number;
  y: number;
  dx: number;
  dy: number;
  spin: number;
  size: number;
  angle: number;
}

interface Burst {
  x: number;
  y: number;
  t: number;
  feathers: Feather[];
}

const RING_LIFE = 0.22;
const FEATHER_LIFE = 0.9;
const POPUP_LIFE = 0.8;
const fmt = (m: number): string => (m === Math.round(m) ? m.toFixed(0) : m.toFixed(1));

export class FxLayer {
  private readonly g: CanvasRenderingContext2D;
  private items: Fx[] = [];
  private bursts: Burst[] = [];

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!;
  }

  ring(x: number, y: number, hit: boolean): void {
    this.items.push({ kind: 'ring', x, y, t: 0, hit, text: '', precise: false });
  }

  popup(x: number, y: number, points: number, precise: boolean, multiplier: number): void {
    const text = `+${points}${multiplier > 1 ? ` ×${fmt(multiplier)}` : ''}${precise ? '!' : ''}`;
    this.items.push({ kind: 'popup', x, y, t: 0, hit: true, text, precise });
  }

  /** FeatherBurst: [count] feathers puffing out of a hit duck, [scale] by its size. */
  feathers(x: number, y: number, scale: number, count: number): void {
    const r = Math.random;
    const feathers = Array.from({ length: count }, () => ({
      x: 0,
      y: 0,
      dx: (r() - 0.5) * 160 * scale,
      dy: (-r() * 120 - 20) * scale,
      spin: (r() - 0.5) * 10,
      size: (5 + r() * 5) * scale,
      angle: r() * Math.PI,
    }));
    this.bursts.push({ x, y, t: 0, feathers });
  }

  clear(): void {
    this.items = [];
    this.bursts = [];
  }

  update(dt: number): void {
    for (const f of this.items) {
      f.t += dt;
      if (f.kind === 'popup') f.y -= 50 * dt;
    }
    this.items = this.items.filter((f) => f.t < (f.kind === 'ring' ? RING_LIFE : POPUP_LIFE));
    for (const b of this.bursts) {
      b.t += dt;
      for (const f of b.feathers) {
        f.x += f.dx * dt;
        f.y += f.dy * dt;
        f.dx *= 0.05 ** dt;
        f.dy = f.dy * 0.1 ** dt + 140 * dt;
        f.angle += f.spin * dt + Math.sin(b.t * 8 + f.size) * 0.05;
      }
    }
    this.bursts = this.bursts.filter((b) => b.t < FEATHER_LIFE);
  }

  /** [under] paints below the effects (the edge duck), [over] above them (?debug). */
  draw(under?: (g: CanvasRenderingContext2D) => void, over?: (g: CanvasRenderingContext2D) => void): void {
    const { canvas, g } = this;
    const dpr = devicePixelRatio;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    under?.(g);
    for (const b of this.bursts) {
      const a = b.t < FEATHER_LIFE * 0.6 ? 1 : 1 - (b.t - FEATHER_LIFE * 0.6) / (FEATHER_LIFE * 0.4);
      g.fillStyle = css('feather', Math.max(0, Math.min(1, a)));
      for (const f of b.feathers) {
        g.save();
        g.translate(b.x + f.x, b.y + f.y);
        g.rotate(f.angle);
        g.beginPath();
        g.ellipse(0, 0, f.size * 0.225, f.size / 2, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }
    for (const f of this.items) {
      if (f.kind === 'ring') {
        const k = Math.min(1, f.t / RING_LIFE);
        g.lineWidth = 3 * (1 - k) + 0.5;
        g.strokeStyle = css(f.hit ? 'popupPrecise' : 'hitRing', 0.9 * (1 - k));
        g.beginPath();
        g.arc(f.x, f.y, 6 + 18 * k, 0, Math.PI * 2);
        g.stroke();
      } else {
        const k = f.t / POPUP_LIFE;
        const alpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        const scale = k < 0.12 ? 0.6 + (k / 0.12) * 0.5 : 1.1 - Math.min(0.1, k - 0.12);
        g.save();
        g.translate(f.x, f.y);
        g.scale(scale, scale);
        g.globalAlpha = Math.max(0, Math.min(1, alpha));
        g.font = `900 ${f.precise ? 24 : 20}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.shadowColor = 'rgba(0,0,0,0.67)';
        g.shadowBlur = 3;
        g.shadowOffsetY = 1;
        g.fillStyle = css(f.precise ? 'popupPrecise' : 'popup');
        g.fillText(f.text, 0, 0);
        g.restore();
      }
    }
    over?.(g);
  }
}
