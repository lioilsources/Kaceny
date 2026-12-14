// lib/services/settings.dart on localStorage. Storage can be missing or throw (private mode,
// blocked site data): the game then runs with defaults and simply forgets.
const KEY = 'kaceny.settings';

export interface Settings {
  sound: boolean;
  haptics: boolean;
  /** Reload by itself when the magazine runs dry. Off by default: the manual reload is part of the rhythm. */
  autoReload: boolean;
  /** Last initials typed for the leaderboard, to prefill the next time. */
  initials: string;
  /** Id of the chosen skin; 'vector' is the original hand-drawn look. */
  skin: string;
}

const DEFAULTS: Settings = { sound: true, haptics: true, autoReload: false, initials: '', skin: 'vector' };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    // defaults
  }
  return { ...DEFAULTS };
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // not persisted
  }
}
