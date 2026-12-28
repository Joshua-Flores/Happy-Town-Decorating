/** Little synthesized sounds. Nothing plays until the first click, as browsers require. */
export class Sound {
  on = true;
  private context: AudioContext | null = null;

  notes(list: number[], up = 1.4): void {
    this.play((a) => list.forEach((f, i) => {
      const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + i * 0.09;
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * up, s + 0.07);
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.13, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.16);
      o.connect(g).connect(a.destination); o.start(s); o.stop(s + 0.18);
    }));
  }

  boom(): void {
    this.play((a) => {
      const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + 0.6;
      o.frequency.setValueAtTime(120, s); o.frequency.exponentialRampToValueAtTime(36, s + 0.4);
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.28, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
      o.connect(g).connect(a.destination); o.start(s); o.stop(s + 0.55);
    });
  }

  private play(fn: (a: AudioContext) => void): void {
    if (!this.on) return;
    try { fn((this.context ??= new AudioContext())); } catch { /* no sound is fine */ }
  }
}
