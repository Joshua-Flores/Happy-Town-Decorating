import type { Object3D } from 'three';
import { CONFIG } from '../config';
import type { Vec3 } from '../engine/math';
import { walkingModels } from '../models';
import { GROWN_UP, KID } from '../models/avatar';
import type { Passerby } from './crowd';
import { WalkingBody } from './walkingBody';

/** Draws the people who walk around. */
export class CrowdBodies {
  private readonly bodies = new Map<string, WalkingBody>();
  constructor(private readonly scene: Object3D) {}

  hide(): void { for (const b of this.bodies.values()) b.visible = false; }

  /** They are made one at a time, so the first frames don't take long. Whoever is too close to the camera is left out. */
  show(people: Passerby[], lit: Passerby | null, eye: Vec3, now: number, calm: boolean): void {
    const { step, hide } = CONFIG.town.people;
    let made = false;
    people.forEach((p, i) => {
      const { grown, look, id } = p.who;
      let body = this.bodies.get(id);
      if (!body) {
        if (made) return;
        made = true;
        this.bodies.set(id, (body = new WalkingBody(this.scene, walkingModels(look, grown), grown ? GROWN_UP : KID)));
      }
      if (Math.hypot(eye[0] - p.at[0], eye[2] - p.at[1]) < hide) { body.visible = false; return; }
      body.highlight(p === lit);
      body.show(p.feet, p.facing, p.walked, p.pace / p.speed, now + i, calm, { ...step, long: grown ? step.long.grown : step.long.kid }, p.size);
    });
  }
}
