import { BufferGeometry, DataTexture, Float32BufferAttribute, Mesh, MeshBasicMaterial, SRGBColorSpace, type Object3D } from 'three';
import { CONFIG } from '../config';
import type { TowerDesign } from '../data/towerLights';
import type { Building } from '../data/types';
import type { Mat4 } from '../engine/math';
import { NO_AO_LAYER } from '../engine/toon';
import { towerLamps } from '../models/towerLamps';
import { DOTS, paintDots } from './towerPattern';

/** The lights on the tallest tower. They can only be seen in the dark. */
export class TowerGlow {
  private readonly dots = new Uint8Array((DOTS.wide + 1) * (DOTS.rows + DOTS.needle) * 4);
  private readonly picture = new DataTexture(this.dots, DOTS.wide + 1, DOTS.rows + DOTS.needle);
  private readonly material = new MeshBasicMaterial({ map: this.picture, vertexColors: true, transparent: true, depthWrite: false, fog: false });
  private readonly mesh: Mesh;

  constructor(scene: Object3D, tower: Building, at: Mat4) {
    const { position, uv, color } = towerLamps(tower, DOTS, CONFIG.city.night.tower.wall), g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(position, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setAttribute('color', new Float32BufferAttribute(color, 4));
    this.picture.colorSpace = SRGBColorSpace;
    this.mesh = new Mesh(g, this.material);
    this.mesh.layers.set(NO_AO_LAYER);
    this.mesh.renderOrder = 1;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.matrix.fromArray(at as unknown as number[]);
    scene.add(this.mesh);
  }

  /** `dark` is 0 by day and 1 at night. */
  show(design: TowerDesign | null, dark: number, now: number, calm: boolean): void {
    this.mesh.visible = dark > 0 && !!design;
    if (!this.mesh.visible) return;
    this.material.opacity = dark;
    this.material.color.setScalar(CONFIG.city.night.tower.bright);
    paintDots(design!, calm ? 0 : now, this.dots);
    this.picture.needsUpdate = true;
  }
}
