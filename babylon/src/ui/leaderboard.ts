// lib/services/leaderboard/local_leaderboard.dart: the top 20 of this browser, a JSON list in
// localStorage. Unreadable or blocked storage starts an empty board, like the app.
const KEY = 'kaceny.leaderboard.v1';
export const CAPACITY = 20;

export interface LeaderboardEntry {
  initials: string;
  score: number;
  /** Epoch ms. */
  date: number;
  /** Hits / shots, 0–1. */
  accuracy: number;
}

export interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Higher score first; on a tie the older entry keeps its place. */
const byRank = (a: LeaderboardEntry, b: LeaderboardEntry): number => b.score - a.score || a.date - b.date;

export class LocalLeaderboard {
  constructor(private readonly store: Store | null = safeLocalStorage()) {}

  top(): LeaderboardEntry[] {
    try {
      const raw = this.store?.getItem(KEY);
      if (!raw) return [];
      const list = (JSON.parse(raw) as Partial<LeaderboardEntry>[]).map((e) => ({
        initials: typeof e.initials === 'string' ? e.initials : '???',
        score: Math.trunc(Number(e.score) || 0),
        date: Number(e.date) || 0,
        accuracy: Number(e.accuracy) || 0,
      }));
      return list.sort(byRank).slice(0, CAPACITY);
    } catch {
      return [];
    }
  }

  /** Whether [score] would make it onto the board (worth asking for initials). */
  qualifies(score: number): boolean {
    if (score <= 0) return false;
    const top = this.top();
    return top.length < CAPACITY || score > top[top.length - 1].score;
  }

  /** Adds an entry; returns its 0-based rank, or null if it did not make it. */
  add(entry: LeaderboardEntry): number | null {
    if (entry.score <= 0) return null;
    const kept = [...this.top(), entry].sort(byRank).slice(0, CAPACITY);
    const rank = kept.indexOf(entry);
    try {
      this.store?.setItem(KEY, JSON.stringify(kept));
    } catch {
      // not persisted
    }
    return rank < 0 ? null : rank;
  }
}

function safeLocalStorage(): Store | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}
