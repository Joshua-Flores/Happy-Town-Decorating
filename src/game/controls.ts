import { CONFIG } from '../config';
import { touch } from '../device';
import type { Steps } from './movement';

export interface ControlEvents {
  look(dx: number, dy: number): void;
  dragStart(): void;
  /** `again` is true for the second click of a double click. */
  click(again: boolean): void;
  walkKey(): void;
  spin(amount: number): void;
  cancel(): void;
  remove(): void;
  /** A number key, counted from 0. */
  number(n: number): void;
  /** E, Enter or the space bar. */
  act(key: string): void;
  /** M. */
  map(): void;
  trayDrop(): void;
  isHolding(): boolean;
  isPaused(): boolean;
}

/** Mouse, fingers and keyboard. Knows nothing about parties. */
export class Controls {
  readonly mouse = { x: innerWidth / 2, y: innerHeight / 2, in: false };
  /** Pressing the mouse on the street; `moved` once it has become a drag. */
  down: { id: number; x: number; y: number; px: number; py: number; moved: boolean } | null = null;
  private readonly keys = new Set<string>();
  private clicks = 1;
  /** When and where the last tap was. */
  private tapped = { at: -Infinity, x: 0, y: 0 };
  private finger = false;
  private trayStart: [number, number] | null = null;

  constructor(private readonly canvas: HTMLCanvasElement, on: ControlEvents) {
    const point = (e: PointerEvent) => Object.assign(this.mouse, { x: e.clientX, y: e.clientY, in: true });
    canvas.addEventListener('pointerdown', (e) => {
      if (on.isPaused() || e.button !== 0 || this.down) return; // one finger looks around, and a second one changes nothing
      this.finger = e.pointerType !== 'mouse';
      this.focus(); canvas.setPointerCapture(e.pointerId);
      this.down = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, moved: false };
      point(e);
    });
    canvas.addEventListener('mousedown', (e) => { this.clicks = e.detail; });
    canvas.addEventListener('pointermove', (e) => {
      const d = this.down;
      if (d && d.id !== e.pointerId) return;
      point(e);
      if (!d) return;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > (this.finger ? CONFIG.touch.dragStart : CONFIG.dragStart)) { d.moved = true; d.px = e.clientX; d.py = e.clientY; on.dragStart(); }
      if (d.moved) { on.look(e.clientX - d.px, e.clientY - d.py); d.px = e.clientX; d.py = e.clientY; canvas.classList.add('turn'); }
    });
    canvas.addEventListener('pointerup', (e) => {
      const d = this.down;
      if (!d || d.id !== e.pointerId) return;
      this.release();
      if (!d.moved) on.click(this.finger ? this.tappedTwice(e) : this.clicks > 1);
    });
    canvas.addEventListener('pointercancel', (e) => { if (this.down?.id === e.pointerId) this.release(); });
    canvas.addEventListener('pointerleave', () => { if (!this.down) this.mouse.in = false; });
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.finger && this.down) return; // holding a finger down shows where something will go, and isn't a right click
      this.release(); // Ctrl+click on a Mac is a right click too, and must not also count as a click
      on.cancel();
    });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); on.spin(Math.sign(e.deltaY) * CONFIG.spinWheel); }, { passive: false });
    addEventListener('pointerup', (e) => {
      const s = this.trayStart; this.trayStart = null;
      if (s && on.isHolding() && e.target === canvas && Math.hypot(e.clientX - s[0], e.clientY - s[1]) > CONFIG.trayDrag) { point(e); on.trayDrop(); }
    });
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || on.isPaused()) return;
      const k = e.key.toLowerCase();
      if (/^(w|a|s|d|arrow\w+|shift)$/.test(k)) {
        this.keys.add(k);
        if (k !== 'shift') on.walkKey();
        if (k.startsWith('arrow')) e.preventDefault();
      } else if (k === 'r') on.spin(CONFIG.spinKey);
      else if (k === 'escape') on.cancel();
      else if (k === 'm') { if (!e.repeat) on.map(); }
      else if (k === 'delete' || k === 'backspace') on.remove();
      else if (/^(e|enter| )$/.test(k) && e.target instanceof Element && !e.target.closest('button')) { e.preventDefault(); if (!e.repeat) on.act(k); } // on a button, these press the button
      else if (/^[1-9]$/.test(k)) on.number(Number(k) - 1);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());
  }

  /** Points at a spot without pressing. A finger that has let go isn't pointing at anything. */
  pointAt(x: number, y: number): void { Object.assign(this.mouse, { x, y, in: !touch }); }
  pressTray(x: number, y: number): void { this.trayStart = [x, y]; }
  /** Lets go of every key, for when a menu opens while you are walking. */
  stop(): void { this.keys.clear(); this.release(); }
  focus(): void { this.canvas.focus({ preventScroll: true }); }

  /** Not going anywhere. */
  readonly still: Steps = { forward: 0, side: 0, turn: 0, run: false, edge: 0 };

  steps(holding: boolean): Steps {
    const on = (...k: string[]) => (k.some((n) => this.keys.has(n)) ? 1 : 0), { mouse } = this;
    let edge = 0;
    if (holding && mouse.in && !this.down) {
      const e = innerWidth * CONFIG.edgeSize;
      edge = mouse.x < e ? 1 - mouse.x / e : mouse.x > innerWidth - e ? -(1 - (innerWidth - mouse.x) / e) : 0;
    }
    return { forward: on('w', 'arrowup') - on('s', 'arrowdown'), side: on('d') - on('a'), turn: on('arrowleft') - on('arrowright'), run: this.keys.has('shift'), edge };
  }

  /** For fingers, the browser only counts clicks after the tap has already happened. */
  private tappedTwice(e: PointerEvent): boolean {
    const { seconds, apart } = CONFIG.touch.doubleTap, { at, x, y } = this.tapped, now = e.timeStamp / 1000;
    this.tapped = { at: now, x: e.clientX, y: e.clientY };
    return now - at < seconds && Math.hypot(e.clientX - x, e.clientY - y) < apart;
  }

  private release(): void { this.down = null; this.canvas.classList.remove('turn'); }
}
