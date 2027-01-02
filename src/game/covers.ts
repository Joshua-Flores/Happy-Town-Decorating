import type { Texture } from 'three';
import type { Renderer } from '../engine/renderer';
import { LOOK } from '../engine/surfaces';
import { paintPaper, type Paper } from '../models/papers';
import { richPaper } from '../models/richPapers';

/** What is on a wall or a floor: its picture, and in the richer look how deep it is. */
export interface Cover { map: Texture; relief?: Texture }
export function coverOf(p: Paper, renderer: Renderer, color?: string): Cover {
  const { canvas, relief } = LOOK.rich ? richPaper(p, color) : { canvas: paintPaper(p, color), relief: undefined }, map = renderer.texture(canvas);
  map.repeat.setScalar(1 / p.meters); // walls and floors are measured in meters
  return { map, relief };
}
