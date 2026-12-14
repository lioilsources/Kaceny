// The Flutter screens around the game as DOM: menu (menu_screen.dart), settings (settings_screen.dart),
// local leaderboard (leaderboard_screen.dart, without the store tab), pause (pause_overlay.dart) and
// the end-of-round card with initials (game_over_overlay.dart). Skins come in F3b.
import { byId } from './hud';
import { LocalLeaderboard } from './leaderboard';
import { MenuArt } from './menu-art';
import { saveSettings, type Settings } from './settings';

export interface ScreenActions {
  play(): void;
  resume(): void;
  restart(): void;
  menu(): void;
  /** Any button press (the ui click sound). */
  click(): void;
  /** A setting changed. */
  changed(): void;
}

export interface RoundSummary {
  score: number;
  accuracy: number;
  bestStreak: number;
}

const DATE = new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' });

export class Screens {
  private readonly menuEl = byId('menu');
  private readonly settingsEl = byId('settings');
  private readonly boardEl = byId('board');
  private readonly pausedEl = byId('paused');
  private readonly overEl = byId('over');
  private readonly initials = byId<HTMLInputElement>('initials');
  private readonly art = new MenuArt(byId<HTMLCanvasElement>('menu-art'));
  private readonly board = new LocalLeaderboard();
  /** The round on the end card, until it is stored (or did not qualify). */
  private pending: (RoundSummary & { qualifies: boolean }) | null = null;
  private savedRank: number | null = null;

  constructor(private readonly settings: Settings, private readonly actions: ScreenActions) {
    const on = (id: string, f: () => void): void => {
      byId(id).onclick = () => {
        actions.click();
        f();
      };
    };
    on('play', () => actions.play());
    on('resume', () => actions.resume());
    on('restart', () => actions.restart());
    on('again', () => {
      this.save();
      actions.restart();
    });
    document.querySelectorAll<HTMLElement>('.to-menu').forEach((b) => {
      b.onclick = () => {
        actions.click();
        this.save();
        actions.menu();
      };
    });
    on('open-settings', () => this.page(this.settingsEl));
    on('settings-back', () => this.page(null));
    on('open-board', () => this.showBoard(null));
    on('over-board', () => this.showBoard(this.save()));
    on('board-back', () => this.page(null));
    this.toggle('sound', 'sound');
    this.toggle('haptics', 'haptics');
    this.toggle('auto-reload', 'autoReload');
    byId('haptics-row').hidden = typeof navigator.vibrate !== 'function';
    this.initials.oninput = () => {
      this.initials.value = this.initials.value.replace(/[^\p{L}0-9]/gu, '').toUpperCase().slice(0, 3);
    };
    this.initials.onkeydown = (e) => {
      e.stopPropagation(); // P, R and space are game keys
      if (e.key === 'Enter') {
        this.save();
        this.initials.blur();
      }
    };
  }

  showMenu(): void {
    this.hideOverlays();
    this.page(null);
    this.menuEl.hidden = false;
    this.art.run();
  }

  /** Into the round: menu, pages and overlays gone. */
  showGame(): void {
    this.hideOverlays();
    this.page(null);
    this.menuEl.hidden = true;
    this.art.stop();
  }

  showPause(on: boolean): void {
    this.pausedEl.hidden = !on;
  }

  /** The end-of-round card: record badge, best, accuracy, streak; initials if it made the top 20. */
  showOver(r: RoundSummary): void {
    const top = this.board.top();
    const previous = top.length > 0 ? top[0].score : 0;
    const record = r.score > previous && r.score > 0;
    const qualifies = this.board.qualifies(r.score);
    this.pending = { ...r, qualifies };
    this.savedRank = null;
    byId('over-score').textContent = String(r.score);
    byId('over-record').hidden = !record;
    byId('stat-best').textContent = String(record ? r.score : previous);
    byId('stat-acc').textContent = `${Math.round(r.accuracy * 100)} %`;
    byId('stat-streak').textContent = String(r.bestStreak);
    byId('initials-box').hidden = !qualifies;
    this.initials.disabled = false;
    this.initials.value = this.settings.initials;
    this.overEl.hidden = false;
  }

  /** Stores the round once, with whatever initials are typed; returns its rank. */
  private save(): number | null {
    const p = this.pending;
    if (!p) return this.savedRank;
    this.pending = null;
    if (!p.qualifies) return null;
    let initials = this.initials.value.trim().toUpperCase();
    if (initials === '') initials = '???';
    else {
      this.settings.initials = initials;
      saveSettings(this.settings);
    }
    this.initials.disabled = true;
    this.savedRank = this.board.add({ initials, score: p.score, date: Date.now(), accuracy: p.accuracy });
    return this.savedRank;
  }

  private showBoard(highlight: number | null): void {
    const entries = this.board.top();
    byId('board-empty').hidden = entries.length > 0;
    byId('board-list').replaceChildren(...entries.map((e, i) => {
      const li = document.createElement('li');
      li.classList.toggle('mine', i === highlight);
      const rank = document.createElement('span');
      rank.className = 'rank';
      rank.textContent = `${i + 1}.`;
      const who = document.createElement('span');
      who.className = 'who';
      const name = document.createElement('b');
      name.textContent = e.initials;
      const sub = document.createElement('small');
      sub.textContent = `${DATE.format(e.date)} · přesnost ${Math.round(e.accuracy * 100)} %`;
      who.append(name, sub);
      const pts = document.createElement('span');
      pts.className = 'pts';
      pts.textContent = String(e.score);
      li.append(rank, who, pts);
      return li;
    }));
    this.page(this.boardEl);
  }

  /** Shows one full-screen page (settings, leaderboard) over the menu or the end card, or none. */
  private page(el: HTMLElement | null): void {
    for (const p of [this.settingsEl, this.boardEl]) p.hidden = p !== el;
    if (el) this.art.stop();
    else if (!this.menuEl.hidden) this.art.run();
  }

  private toggle(id: string, key: 'sound' | 'haptics' | 'autoReload'): void {
    const input = byId<HTMLInputElement>(id);
    input.checked = this.settings[key];
    input.onchange = () => {
      this.settings[key] = input.checked;
      saveSettings(this.settings);
      this.actions.changed();
    };
  }

  private hideOverlays(): void {
    this.pausedEl.hidden = true;
    this.overEl.hidden = true;
  }
}
