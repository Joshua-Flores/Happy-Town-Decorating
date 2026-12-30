import { CONFIG } from '../config';
import { DECORATIONS, ZONE_HINTS } from '../data/decorations';
import type { DecorationId, Level, Spot } from '../data/types';
import type { Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';
import { aim, hit, type Item } from './aiming';
import type { Site } from './decorator';

/** The party street: ropes to hang things on, ground to stand them on, and the sky. */
export class StreetSite implements Site {
  items: Item<DecorationId>[] = [];
  readonly turnStep = CONFIG.spinKey;
  constructor(private readonly level: Level) { this.startOver(); }

  /** Puts everything away except what is there at the start. */
  startOver(): void { this.items = this.level.items.map(({ kind, spot, rot = 0 }, i) => ({ id: i + 1, kind, spot, rot, born: -9 })); }

  name(kind: DecorationId): string { return DECORATIONS[kind].name; }
  hint(kind: DecorationId): string { return ZONE_HINTS[DECORATIONS[kind].zone]; }
  canTurn(kind: DecorationId): boolean { return DECORATIONS[kind].zone !== 'sky'; }
  aim(kind: DecorationId, spin: number, view: View, d: Vec3): { spot: Spot; rot: number } { const spot = aim(this.level, kind, view.pos, d); return { spot, rot: this.facing(kind, spot, view) + spin }; }
  hit(view: View, d: Vec3): Item | 'client' | null { return hit(this.level, this.items, view.pos, d); }
  spun(item: Item<DecorationId>, view: View): number { return item.rot - this.facing(item.kind, item.spot, view); }

  /** Hanging things face along the street, towards you. Ground things face you. */
  private facing(kind: DecorationId, spot: Spot, { pos, yaw }: View): number {
    return 'rope' in spot && DECORATIONS[kind].zone === 'hang' ? (Math.PI / 2) * (Math.sign(pos[0] - this.level.ropes[spot.rope].x) || 1) : yaw;
  }
}
