// lib/services/sfx.dart + sfx_catalog.dart on Web Audio: the same WAVs, fetched after the first
// frame, decoded once and played as one-shot buffer sources (they overlap freely, no pools needed).
// Browsers start audio only after a user gesture: unlock() runs on the first pointer-down.
// Best effort: if anything fails the game stays silent. Haptics (haptics.dart) via navigator.vibrate
// where the browser has it (not iOS Safari).
const FILES = ['shot', 'hit_1', 'hit_2', 'hit_edge', 'miss', 'empty', 'reload', 'fall', 'countdown', 'round_end', 'ui'] as const;
type Sound = (typeof FILES)[number];

export class Sfx {
  enabled = true;
  haptics = true;
  private ctx: AudioContext | null = null;
  private readonly raw = new Map<Sound, ArrayBuffer>();
  private readonly buffers = new Map<Sound, AudioBuffer>();

  constructor(private readonly base: string) {}

  /** Fetches the files; call after the first frame so it never delays it. */
  async preload(): Promise<void> {
    await Promise.all(FILES.map(async (f) => {
      try {
        const r = await fetch(`${this.base}assets/audio/${f}.wav`);
        if (r.ok) this.raw.set(f, await r.arrayBuffer());
      } catch {
        // silent
      }
    }));
    this.decode();
  }

  /** Creates or resumes the AudioContext inside a user gesture. */
  unlock(): void {
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.decode();
    } catch {
      this.ctx = null;
    }
  }

  shot(): void { this.play('shot', 0.8); }
  hit(): void {
    this.play(Math.random() < 0.5 ? 'hit_1' : 'hit_2');
    this.play('fall', 0.6);
    this.vibrate(10);
  }
  hitEdge(): void {
    this.play('hit_edge');
    this.vibrate(25);
  }
  miss(): void { this.play('miss', 0.5); }
  empty(): void { this.play('empty'); }
  reload(): void { this.play('reload'); }
  countdown(): void { this.play('countdown', 0.7); }
  roundEnd(): void { this.play('round_end'); }
  ui(): void { this.play('ui', 0.6); }

  private decode(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const [f, data] of this.raw) {
      this.raw.delete(f);
      ctx.decodeAudioData(data).then((b) => this.buffers.set(f, b), () => undefined);
    }
  }

  private play(f: Sound, volume = 1): void {
    const ctx = this.ctx;
    const buffer = this.buffers.get(f);
    if (!this.enabled || !ctx || !buffer || ctx.state !== 'running') return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain).connect(ctx.destination);
    src.start();
  }

  private vibrate(ms: number): void {
    if (this.haptics && typeof navigator.vibrate === 'function') navigator.vibrate(ms);
  }
}
