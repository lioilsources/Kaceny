// Reeds from lib/game/components/scenery.dart: blades and cattails over the ammo belt strip, swaying
// gently. Ducks that reach the strip vanish behind them; the edge duck peeks out of them. Painted
// once per size into an offscreen canvas, then drawn sheared each frame. The blades come from the
// web LCG, not dart:math Random, so they sit elsewhere than in the app (P2: same look, not same pixels).
import { css, lerpCss } from './palette';

export class Reeds {
  private sheet: HTMLCanvasElement | null = null;
  private key = '';
  private time = 0;

  constructor(private readonly seed: number) {}

  update(dt: number): void {
    this.time += dt;
  }

  draw(g: CanvasRenderingContext2D, w: number, h: number, top: number): void {
    const dpr = devicePixelRatio;
    const key = `${w}x${h}x${top}x${dpr}`;
    if (key !== this.key || !this.sheet) {
      this.key = key;
      this.sheet = this.paint(w, h, top, dpr);
    }
    const sway = Math.sin(this.time * 1.3) * 0.015;
    g.save();
    // Shear from the bottom edge: x' = x + sway * (y - h).
    g.transform(1, 0, sway, 1, -sway * h, 0);
    g.drawImage(this.sheet, 0, 0, w, h);
    g.restore();
  }

  private paint(w: number, h: number, top: number, dpr: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const g = c.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    let s = this.seed & 0x7fffffff;
    const rnd = (): number => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x80000000;
    g.fillStyle = css('reedDark');
    g.fillRect(0, top + 8, w, h - top);
    g.lineCap = 'round';
    for (let i = 0; i < Math.round(w / 5); i++) {
      const x = rnd() * w;
      const height = 14 + rnd() * 34;
      const lean = (rnd() - 0.5) * 14;
      g.strokeStyle = lerpCss('reedDark', 'reedLight', rnd());
      g.lineWidth = 2 + rnd() * 2.5;
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x, top + 14);
      g.quadraticCurveTo(x + lean * 0.4, top + 14 - height * 0.6, x + lean, top + 14 - height);
      g.stroke();
    }
    for (let i = 0; i < Math.round(w / 45); i++) {
      const x = rnd() * w;
      const y = top - 6 - rnd() * 18;
      g.strokeStyle = css('reedDark');
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x, y - 10);
      g.stroke();
      g.fillStyle = css('cattail');
      g.beginPath();
      g.roundRect(x - 3.5, y - 4, 7, 20, 4);
      g.fill();
    }
    return c;
  }
}

/** Cloud shape of scenery.dart Clouds at scale [s], centred on (0, 0). */
export function paintCloud(g: CanvasRenderingContext2D, s: number): void {
  g.fillStyle = css('cloud', 0.85);
  g.beginPath();
  g.ellipse(0, 0, 60 * s, 17 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(-22 * s, -10 * s, 20 * s, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(12 * s, -16 * s, 26 * s, 0, Math.PI * 2);
  g.fill();
}
