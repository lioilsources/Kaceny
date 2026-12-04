// The Flutter screens around the game as DOM: menu (menu_screen.dart), settings (settings_screen.dart),
// pause (pause_overlay.dart) and the end-of-round card (game_over_overlay.dart). Skins and the
// local leaderboard come in F3.
import { byId } from './hud';
import { MenuArt } from './menu-art';
import { saveSettings, type Settings } from './settings';

export interface ScreenActions {
  play(): void;
  resume(): void;
  restart(): void;
  menu(): void;
}

export interface RoundSummary {
  score: number;
  accuracy: number;
  bestStreak: number;
}

export class Screens {
  private readonly menuEl = byId('menu');
  private readonly settingsEl = byId('settings');
  private readonly pausedEl = byId('paused');
  private readonly overEl = byId('over');
  private readonly art = new MenuArt(byId<HTMLCanvasElement>('menu-art'));

  constructor(private readonly settings: Settings, actions: ScreenActions) {
    byId('play').onclick = actions.play;
    byId('resume').onclick = actions.resume;
    byId('restart').onclick = actions.restart;
    byId('again').onclick = actions.restart;
    document.querySelectorAll<HTMLElement>('.to-menu').forEach((b) => (b.onclick = actions.menu));
    byId('open-settings').onclick = () => this.showSettings(true);
    byId('settings-back').onclick = () => this.showSettings(false);
    const auto = byId<HTMLInputElement>('auto-reload');
    auto.checked = settings.autoReload;
    auto.onchange = () => {
      settings.autoReload = auto.checked;
      saveSettings(settings);
    };
  }

  get inMenu(): boolean { return !this.menuEl.hidden || !this.settingsEl.hidden; }
  get paused(): boolean { return !this.pausedEl.hidden; }

  showMenu(): void {
    this.hideOverlays();
    this.settingsEl.hidden = true;
    this.menuEl.hidden = false;
    this.art.run();
  }

  /** Into the round: menu, settings and overlays gone. */
  showGame(): void {
    this.hideOverlays();
    this.settingsEl.hidden = true;
    this.menuEl.hidden = true;
    this.art.stop();
  }

  showPause(on: boolean): void {
    this.pausedEl.hidden = !on;
  }

  /** The end-of-round card; stores a new best. */
  showOver(r: RoundSummary): void {
    const previous = this.settings.best;
    const record = r.score > previous && r.score > 0;
    if (record) {
      this.settings.best = r.score;
      saveSettings(this.settings);
    }
    byId('over-score').textContent = String(r.score);
    byId('over-record').hidden = !record;
    byId('stat-best').textContent = String(record ? r.score : previous);
    byId('stat-acc').textContent = `${Math.round(r.accuracy * 100)} %`;
    byId('stat-streak').textContent = String(r.bestStreak);
    this.overEl.hidden = false;
  }

  private showSettings(on: boolean): void {
    this.settingsEl.hidden = !on;
    this.menuEl.hidden = on;
    if (on) this.art.stop();
    else this.art.run();
  }

  private hideOverlays(): void {
    this.pausedEl.hidden = true;
    this.overEl.hidden = true;
  }
}
