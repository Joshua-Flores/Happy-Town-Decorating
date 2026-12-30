import { CONFIG } from '../config';
import { hexOf } from '../data/colors';
import { FURNITURE } from '../data/furniture';
import type { Renderer } from '../engine/renderer';
import { disposeModel } from '../engine/toon';
import { freshFurniture } from '../models';
import type { FurnitureModelId } from '../models/furniture';
import { FLOORINGS, paintPaper, WALLPAPERS } from '../models/papers';
import { pictureKey, type Picture } from './api';

/** Pictures of things for the house. They arrive one per frame, so the game never stutters. */
export class ThingPictures {
  private waiting: Picture[] = [];
  private done: (key: string, src: string) => void = () => {};
  private readonly made = new Map<string, string>();
  constructor(private readonly renderer: Renderer) {}

  /** Pictures are still being made. */
  get isBusy(): boolean { return this.waiting.length > 0; }
  /** A new batch replaces whatever is still waiting. */
  ask(things: Picture[], done: (key: string, src: string) => void): void { this.waiting = [...things]; this.done = done; }
  /** Call just before the frame is drawn, because pictures are made on the same canvas. */
  draw(): void {
    for (let thing = this.waiting.shift(); thing; thing = this.waiting.shift()) {
      const key = pictureKey(thing), had = this.made.get(key), src = had ?? this.picture(thing);
      this.made.set(key, src);
      this.done(key, src);
      if (!had) return;
    }
  }
  private picture({ id, color, big }: Picture): string {
    const { zone, size: [w, h, d] } = FURNITURE[id], { size: small, big: large, tilt, turn, roomy } = CONFIG.home.pictures, size = big ? large : small;
    if (zone === 'wallpaper' || zone === 'flooring') {
      const canvas = document.createElement('canvas'), all = { ...WALLPAPERS, ...FLOORINGS };
      canvas.width = canvas.height = size;
      canvas.getContext('2d')!.drawImage(paintPaper(all[id as keyof typeof all], color && hexOf(color)), 0, 0, size, size);
      return canvas.toDataURL('image/webp', 0.9);
    }
    // Wide enough for whichever is bigger, seen from this side: its width or its height.
    const wide = w * Math.cos(turn) + d * Math.sin(turn), high = h * Math.cos(tilt) + (d * Math.cos(turn) + w * Math.sin(turn)) * Math.sin(tilt), y = zone === 'wall' ? 0 : zone === 'ceiling' ? -h / 2 : h / 2;
    const model = freshFurniture(id as FurnitureModelId, color, true), src = this.renderer.portrait(model, { y, high: Math.max(wide, high) * roomy, turn: zone === 'wall' ? turn * 0.6 : turn, tilt: zone === 'floor' || zone === 'small' ? tilt : 0.1 }, size);
    disposeModel(model);
    return src;
  }
}
