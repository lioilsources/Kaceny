// lib/game/render/duck_painter.dart (DuckPainter) on Canvas 2D, 1:1: the vector duck seen from
// above, head to +y, drawn around its centre. Haze lerps every colour towards skyBottom.
import { css, lerpCss, type PaletteName } from './palette';

const WING_REACH = [0.4, 0.6, 0.5];
const WING_SWEEP = [-0.55, 0.0, 0.45];

export function paintDuck(g: CanvasRenderingContext2D, h: number, frame: number, haze: number): void {
  const c = (n: PaletteName): string => lerpCss(n, 'skyBottom', haze);
  const f = frame % 3;
  g.fillStyle = c('duckTail');
  g.beginPath();
  g.moveTo(-h * 0.1, -h * 0.3);
  g.lineTo(0, -h * 0.5);
  g.lineTo(h * 0.1, -h * 0.3);
  g.closePath();
  g.fill();
  for (const side of [-1, 1]) paintWing(g, side, WING_REACH[f] * h, WING_SWEEP[f], h, c);
  oval(g, 0, -h * 0.05, h * 0.34, h * 0.62, c('duckBody'));
  oval(g, 0, -h * 0.02, h * 0.16, h * 0.4, c('duckBelly'));
  oval(g, 0, h * 0.22, h * 0.2, h * 0.07, c('duckNeckRing'));
  g.fillStyle = c('duckHead');
  g.beginPath();
  g.arc(0, h * 0.31, h * 0.12, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = c('beak');
  g.beginPath();
  g.moveTo(-h * 0.055, h * 0.39);
  g.quadraticCurveTo(-h * 0.06, h * 0.5, 0, h * 0.5);
  g.quadraticCurveTo(h * 0.06, h * 0.5, h * 0.055, h * 0.39);
  g.closePath();
  g.fill();
  g.strokeStyle = c('beakDark');
  g.lineWidth = Math.max(0.6, h * 0.012);
  g.beginPath();
  g.moveTo(0, h * 0.41);
  g.lineTo(0, h * 0.49);
  g.stroke();
  const eyeR = Math.max(0.8, h * 0.022);
  g.fillStyle = c('eye');
  for (const x of [-h * 0.085, h * 0.085]) {
    g.beginPath();
    g.arc(x, h * 0.33, eyeR, 0, Math.PI * 2);
    g.fill();
  }
}

function paintWing(g: CanvasRenderingContext2D, side: number, reach: number, sweep: number, h: number, c: (n: PaletteName) => string): void {
  g.save();
  g.translate(side * h * 0.12, -h * 0.06);
  g.rotate(side * sweep);
  g.fillStyle = c('duckWing');
  g.beginPath();
  g.moveTo(0, -h * 0.1);
  g.quadraticCurveTo(side * reach * 0.6, -h * 0.16, side * reach, -h * 0.02);
  g.quadraticCurveTo(side * reach * 0.55, h * 0.06, 0, h * 0.1);
  g.closePath();
  g.fill();
  g.fillStyle = c('duckWingTip');
  g.beginPath();
  g.moveTo(side * reach * 0.62, -h * 0.1);
  g.quadraticCurveTo(side * reach * 0.85, -h * 0.1, side * reach, -h * 0.02);
  g.quadraticCurveTo(side * reach * 0.8, h * 0.02, side * reach * 0.6, h * 0.04);
  g.closePath();
  g.fill();
  g.fillStyle = c('duckSpeculum');
  g.fillRect(side > 0 ? reach * 0.22 : -reach * 0.4, -h * 0.02, reach * 0.18, h * 0.05);
  g.restore();
}

function oval(g: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, fill: string): void {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
  g.fill();
}

/**
 * EdgeDuckPainter: the big duck peeking in from a screen edge, a head in profile drawn around the
 * head centre, peeking up out of a bottom edge (the neck continues to +y). The caller rotates.
 * [facing] 1 = beak right, -1 = left; [blink] 0–1 closes the eye; [dazed] spiral eyes and stars.
 */
export function paintEdgeDuck(g: CanvasRenderingContext2D, h: number, facing: number, blink = 0, dazed = false, time = 0): void {
  const r = h * 0.36;
  g.fillStyle = css('duckHead');
  g.fillRect(-r * 0.62, 0, r * 1.24, h);
  g.fillStyle = css('duckNeckRing');
  g.fillRect(-r * 0.66, r * 1.05, r * 1.32, h * 0.08);
  g.fillStyle = css('duckHead');
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('beak');
  g.beginPath();
  g.moveTo(facing * r * 0.55, -r * 0.05);
  g.quadraticCurveTo(facing * r * 1.55, -r * 0.18, facing * r * 1.62, r * 0.18);
  g.quadraticCurveTo(facing * r * 1.35, r * 0.48, facing * r * 0.55, r * 0.36);
  g.closePath();
  g.fill();
  g.strokeStyle = css('beakDark');
  g.lineWidth = r * 0.05;
  g.beginPath();
  g.moveTo(facing * r * 0.7, r * 0.17);
  g.lineTo(facing * r * 1.5, r * 0.2);
  g.stroke();
  const ex = facing * r * 0.3;
  const ey = -r * 0.3;
  const eyeR = r * 0.3;
  g.fillStyle = css('eyeWhite');
  g.beginPath();
  g.arc(ex, ey, eyeR, 0, Math.PI * 2);
  g.fill();
  if (dazed) {
    g.strokeStyle = css('eye');
    g.lineWidth = r * 0.05;
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * 4 * Math.PI + time * 8;
      const rr = (eyeR * 0.8 * i) / 40;
      const x = ex + Math.cos(a) * rr;
      const y = ey + Math.sin(a) * rr;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    for (let i = 0; i < 3; i++) {
      const a = time * 5 + (i * 2 * Math.PI) / 3;
      star(g, Math.cos(a) * r * 1.1, -r * 1.15 + Math.sin(a) * r * 0.25, r * 0.16);
    }
  } else if (blink < 1) {
    oval(g, ex + facing * eyeR * 0.25, ey, eyeR, eyeR * 1.1 * (1 - blink), css('eye'));
    g.fillStyle = css('eyeWhite');
    g.beginPath();
    g.arc(ex + facing * eyeR * 0.4, ey - eyeR * 0.3, eyeR * 0.18, 0, Math.PI * 2);
    g.fill();
  }
  if (blink > 0 && !dazed) {
    g.strokeStyle = css('eye');
    g.lineWidth = r * 0.06;
    g.beginPath();
    g.moveTo(ex - eyeR, ey);
    g.lineTo(ex + eyeR, ey);
    g.stroke();
  }
}

function star(g: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  g.fillStyle = css('beak');
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    if (i === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}
