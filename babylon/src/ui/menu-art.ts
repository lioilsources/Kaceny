// _MenuArtPainter from lib/ui/menu_screen.dart: three ducks gliding across the sky and the edge
// duck bobbing up from the reeds, on a 6 s loop.
import { paintDuck, paintEdgeDuck } from './duck-paint';
import { css } from './palette';

const DUCKS = [
  { h: 26, haze: 0.45 },
  { h: 40, haze: 0.25 },
  { h: 56, haze: 0.1 },
];
const LOOP_S = 6;

export class MenuArt {
  private readonly g: CanvasRenderingContext2D;
  private raf = 0;
  private start = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!;
  }

  run(): void {
    if (this.raf) return;
    this.start = performance.now();
    const tick = (now: number): void => {
      this.paint(((now - this.start) / 1000 / LOOP_S) % 1);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private paint(t: number): void {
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
    DUCKS.forEach((d, i) => {
      const u = (t * (1 + i * 0.35) + i * 0.37) % 1;
      const x = w * (0.15 + 0.7 * ((i * 0.31 + u * 0.4) % 1));
      const y = -60 + h * 0.75 * u;
      g.save();
      g.translate(x, y);
      g.rotate(-0.25);
      paintDuck(g, d.h, Math.floor(t * 60 + i) % 3, d.haze);
      g.restore();
    });
    const bob = (Math.sin(t * 2 * Math.PI) + 1) / 2;
    g.save();
    g.translate(w * 0.76, h - 30 - 50 * bob);
    paintEdgeDuck(g, 150, -1, (t * 6) % 1 < 0.04 ? 1 : 0);
    g.restore();
    g.fillStyle = css('reedDark');
    g.fillRect(0, h - 40, w, 40);
  }
}
