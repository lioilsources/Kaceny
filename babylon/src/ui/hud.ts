// lib/ui/hud.dart as DOM: time and score on top, the ammo belt at the bottom (a tap there reloads,
// the round handles that). Pure view: the game passes numbers in.
export const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

export interface HudState {
  timeLeft: number;
  countdown: boolean;
  score: number;
  multiplier: number;
  rounds: number;
  magazineSize: number;
  reloading: boolean;
  reloadProgress: number;
}

export class Hud {
  private readonly time = byId('time');
  private readonly score = byId('score');
  private readonly mult = byId('mult');
  private readonly belt = byId('belt');
  private readonly reload = byId('reload');
  private last = '';
  private lastSecond = -1;

  constructor(bottomPt: number) {
    this.belt.style.height = `${bottomPt}px`;
  }

  update(s: HudState): void {
    const key = JSON.stringify([s.timeLeft, s.countdown, s.score, s.multiplier, s.rounds, s.reloading, s.reloading ? s.reloadProgress.toFixed(2) : 0]);
    if (key === this.last) return;
    this.last = key;
    this.time.textContent = `${Math.floor(s.timeLeft / 60)}:${String(s.timeLeft % 60).padStart(2, '0')}`;
    this.time.classList.toggle('hurry', s.countdown);
    if (s.countdown && s.timeLeft !== this.lastSecond) {
      // A pulse per second in the countdown: restart the CSS animation.
      this.time.style.animation = 'none';
      void this.time.offsetWidth;
      this.time.style.animation = '';
    }
    this.lastSecond = s.timeLeft;
    this.score.textContent = String(s.score);
    this.mult.textContent = s.multiplier > 1 ? `×${s.multiplier}` : '';
    const shells = this.belt.querySelector('.shells')!;
    if (shells.childElementCount !== s.magazineSize) {
      shells.replaceChildren(...Array.from({ length: s.magazineSize }, () => document.createElement('i')));
    }
    [...shells.children].forEach((el, i) => el.classList.toggle('spent', i >= s.rounds));
    this.reload.hidden = !s.reloading;
    this.reload.style.setProperty('--p', String(s.reloadProgress));
  }
}
