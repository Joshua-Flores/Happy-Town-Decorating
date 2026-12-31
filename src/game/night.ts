import { CONFIG } from '../config';
import { mendDesign, type TowerDesign } from '../data/towerLights';

const KEY = 'happy-town.tower';

/** Whether it is night in New York, and how she lit the tower. It is remembered in the browser. */
export class Night {
  design: TowerDesign;
  /** She has lit the tower before, so from now on she can choose between day and night. */
  lit = false;
  on = false;
  /** How dark it is right now: 0 is day and 1 is night. The street, the penthouse and the bus all follow it. */
  level = 0;

  constructor() {
    let saved: { lit?: unknown; on?: unknown; design?: unknown } | null = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* starts from the beginning */ }
    this.design = mendDesign(saved?.design);
    this.lit = saved?.lit === true;
    this.on = this.lit && saved?.on === true;
    this.level = this.on ? 1 : 0;
  }
  /** It gets dark slowly, or light again. `dark` is what it is going to be. */
  step(dt: number, calm: boolean, dark = this.on): void { const go = calm ? 1 : dt / CONFIG.city.night.seconds; this.level = dark ? Math.min(1, this.level + go) : Math.max(0, this.level - go); }
  /** For the HUD: null as long as she can't choose. */
  get choice(): boolean | null { return this.lit ? this.on : null; }
  set(change: Partial<Pick<Night, 'design' | 'lit' | 'on'>>): void {
    Object.assign(this, change);
    try { localStorage.setItem(KEY, JSON.stringify({ lit: this.lit, on: this.on, design: this.design })); } catch { /* not remembered next time */ }
  }
}
