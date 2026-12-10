// The cases of test/services/local_leaderboard_test.dart.
import { describe, expect, it } from 'vitest';
import { CAPACITY, LocalLeaderboard, type LeaderboardEntry, type Store } from '../src/ui/leaderboard';

const memory = (): Store => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};
const day = Date.UTC(2026, 9, 29);
const entry = (score: number, initials = 'AAA', minute = 0): LeaderboardEntry => ({ initials, score, date: day + minute * 60000, accuracy: 0 });

describe('LocalLeaderboard', () => {
  it('starts empty; any positive score qualifies', () => {
    const b = new LocalLeaderboard(memory());
    expect(b.top()).toEqual([]);
    expect(b.qualifies(1)).toBe(true);
    expect(b.qualifies(0)).toBe(false);
  });

  it('sorted best first, returns the rank', () => {
    const b = new LocalLeaderboard(memory());
    expect(b.add(entry(50))).toBe(0);
    expect(b.add(entry(80))).toBe(0);
    expect(b.add(entry(60))).toBe(1);
    expect(b.top().map((e) => e.score)).toEqual([80, 60, 50]);
  });

  it('tie: the older entry stays ahead', () => {
    const b = new LocalLeaderboard(memory());
    b.add(entry(50, 'OLD', 0));
    expect(b.add(entry(50, 'NEW', 5))).toBe(1);
    expect(b.top()[0].initials).toBe('OLD');
  });

  it('keeps only the top 20', () => {
    const b = new LocalLeaderboard(memory());
    for (let i = 1; i <= 25; i++) b.add(entry(i * 10, 'AAA', i));
    const top = b.top();
    expect(top).toHaveLength(CAPACITY);
    expect(top[0].score).toBe(250);
    expect(top[top.length - 1].score).toBe(60);
    expect(b.qualifies(60)).toBe(false);
    expect(b.qualifies(61)).toBe(true);
    expect(b.add(entry(5))).toBeNull();
  });

  it('survives a reload, round-tripping all fields; garbage starts over', () => {
    const s = memory();
    new LocalLeaderboard(s).add({ initials: 'ŽÁK', score: 42, date: day, accuracy: 0.75 });
    expect(new LocalLeaderboard(s).top()).toEqual([{ initials: 'ŽÁK', score: 42, date: day, accuracy: 0.75 }]);
    s.setItem('kaceny.leaderboard.v1', '{nope');
    expect(new LocalLeaderboard(s).top()).toEqual([]);
    expect(new LocalLeaderboard(null).add(entry(10))).toBe(0);
  });
});
