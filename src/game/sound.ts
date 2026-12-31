import { CONFIG } from '../config';
import { LOOP_EDGE, LOOPS, MARIMBA, SOUNDS, type LoopId, type SoundId } from '../data/sounds';

/** Where a sound comes from: left (-1) to right (1), and how many meters away. */
export interface From { pan: number; far: number }
/** `dry` sounds have no echo added: tunes and taps aren't in the place with you, steps are too quiet for it, and fireworks and ducks were recorded with their own. */
interface How { rate?: number; loud?: number; after?: number; from?: From | null; dry?: boolean }

/** Plays recordings. Nothing is heard until the first click, as browsers require. */
export class Sound {
  private heard = true;
  private out: { context: AudioContext; all: GainNode; room: ConvolverNode } | null = null;
  /** They load while the game starts, so that the first click already has its sound. */
  private readonly loaded = new Map<string, AudioBuffer>();
  private readonly turns = new Map<SoundId, number>();
  private readonly last = new Map<SoundId, number>();
  private readonly loops = new Map<LoopId, { source: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode; loud: number; side: number; rate: number }>();

  constructor() {
    const reader = new OfflineAudioContext(1, 1, 44100);
    const files = [...Object.values(SOUNDS).flat(), ...MARIMBA.map(([n]) => n)].map((name) => [name, 'wav']);
    for (const [name, type] of [...files, ...Object.keys(LOOPS).map((name) => [name, 'mp3'])]) {
      fetch(`sounds/${name}.${type}`).then((r) => r.arrayBuffer()).then((b) => reader.decodeAudioData(b)).then((b) => this.loaded.set(name, b), () => { /* no sound is fine */ });
    }
    // Birds don't keep singing in a tab you can't see.
    document.addEventListener('visibilitychange', () => { const context = this.out?.context; if (context) void (document.hidden ? context.suspend() : context.resume()); });
  }

  get on(): boolean { return this.heard; }
  set on(on: boolean) { this.heard = on; if (this.out) this.out.all.gain.value = on ? CONFIG.sound.volume : 0; }

  /** `size` is in meters: small things sound a little higher and quieter than big ones. `loud` is for sounds that aren't always equally loud. */
  play(id: SoundId, { size, from, after, loud }: { size?: number; from?: From | null; after?: number; loud?: number } = {}): void {
    const { again, vary, size: by } = CONFIG.sound, now = performance.now() / 1000, tune = id === 'wish' || id === 'happy';
    if (now - (this.last.get(id) ?? -9) < again) return; // turning with the mouse wheel asks many times a second
    this.last.set(id, now);
    const files = SOUNDS[id], turn = this.turns.get(id) ?? 0, big = size ? size / by.middle : 1;
    this.turns.set(id, turn + 1);
    this.start(files[turn % files.length], { rate: big ** -by.pitch * (tune ? 1 : 1 + (Math.random() * 2 - 1) * vary), loud: loud ?? (id === 'tap' ? CONFIG.sound.tap : Math.min(1, big ** by.loud)), from, after, dry: tune || id === 'tap' || id === 'fireworks' || id.startsWith('duck') || id.startsWith('step-') });
  }

  /** How loud something that goes on and on is right now, from which side, and how much faster and higher than the recording it plays. It never makes the first sound: that has to wait for a click. */
  hum(id: LoopId, loud: number, side = 0, rate = 1): void {
    const buffer = this.loaded.get(id), { fade } = CONFIG.sound.around;
    if (!this.out || !buffer) return;
    const { context, all } = this.out;
    let loop = this.loops.get(id);
    if (!loop) {
      if (!loud) return;
      const source = context.createBufferSource(), gain = context.createGain(), pan = context.createStereoPanner();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = LOOP_EDGE;
      source.loopEnd = LOOP_EDGE + LOOPS[id];
      source.playbackRate.value = rate;
      gain.gain.value = 0;
      source.connect(gain).connect(pan).connect(all);
      source.start(0, LOOP_EDGE);
      this.loops.set(id, loop = { source, gain, pan, loud: 0, side: 0, rate });
    }
    // Only when it really changes, as this is asked every frame.
    if (loop.loud !== loud && (!loud || Math.abs(loop.loud - loud) > 0.0005)) { loop.loud = loud; loop.gain.gain.setTargetAtTime(loud, context.currentTime, fade); }
    if (Math.abs(loop.side - side) > 0.01) { loop.side = side; loop.pan.pan.setTargetAtTime(side * CONFIG.sound.side, context.currentTime, fade); }
    if (Math.abs(loop.rate - rate) > 0.002) { loop.rate = rate; loop.source.playbackRate.setTargetAtTime(rate, context.currentTime, fade); }
  }

  /** A little tune on the marimba, in hertz. */
  notes(list: number[]): void {
    list.forEach((hz, i) => {
      const [name, own] = MARIMBA.reduce((a, b) => (Math.abs(Math.log2(b[1] / hz)) < Math.abs(Math.log2(a[1] / hz)) ? b : a));
      this.start(name, { rate: hz / own, loud: CONFIG.sound.notes.loud, after: i * CONFIG.sound.notes.apart, dry: true });
    });
  }

  private start(name: string, { rate = 1, loud = 1, after = 0, from, dry }: How): void {
    const out = this.ready(), buffer = this.loaded.get(name);
    if (!out || !buffer) return;
    const { context, all, room } = out, { far, side, echo } = CONFIG.sound, source = context.createBufferSource(), gain = context.createGain(), pan = context.createStereoPanner();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = loud / (1 + (from?.far ?? 0) * far);
    pan.pan.value = (from?.pan ?? 0) * side;
    source.connect(gain).connect(pan).connect(all);
    if (!dry) { const sent = context.createGain(); sent.gain.value = echo.loud; gain.connect(sent).connect(room); }
    source.start(context.currentTime + after);
  }

  /** Null while sound is off, or where there is none. */
  private ready(): { context: AudioContext; all: GainNode; room: ConvolverNode } | null {
    if (!this.heard) return null;
    try {
      if (!this.out) {
        const context = new AudioContext(), all = context.createGain(), room = context.createConvolver();
        all.gain.value = CONFIG.sound.volume;
        room.buffer = echo(context);
        room.connect(all).connect(context.destination);
        this.out = { context, all, room };
      }
      if (this.out.context.state !== 'running') void this.out.context.resume();
      return this.out;
    } catch { return null; }
  }
}

/** A soft, short echo, so things sound like they are in a place and not inside the speaker. */
function echo(context: AudioContext): AudioBuffer {
  const { seconds, dull, fade } = CONFIG.sound.echo, long = Math.round(context.sampleRate * seconds), buffer = context.createBuffer(2, long, context.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    for (let i = 0, was = 0; i < long; i++) { was += dull * (Math.random() * 2 - 1 - was); data[i] = was * (1 - i / long) ** fade; }
  }
  return buffer;
}
