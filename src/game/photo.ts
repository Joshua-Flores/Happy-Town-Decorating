import type { DecorationId, Level } from '../data/types';
import type { Renderer } from '../engine/renderer';
import type { Vec3 } from '../engine/math';
import type { Item } from './aiming';
import type { Pet } from './pet';
import type { World } from './world';

/** Poses you and the client, draws one frame and returns it as a picture. The only time you see yourself. */
export function takePhoto(level: Level, world: World, renderer: Renderer, items: Item<DecorationId>[], now: number, calm: boolean, panda: Pet | null): string {
  const { camera, player, panda: friend, client, clear, lamp, fireworks: f } = level.photo;
  const face = (p: Vec3) => Math.atan2(camera.pos[0] - p[0], camera.pos[2] - p[2]);
  const inTheWay = (i: Item) => 'at' in i.spot && i.spot.at[0] < clear.maxX && Math.abs(i.spot.at[2]) < clear.halfZ;
  renderer.aimPhoto(camera);
  world.things.ghost(null);
  world.tintRopes(null);
  world.things.show(items, now, calm, inTheWay as (i: Item) => boolean);
  world.hidePeople();
  world.showPerson('you', 'joy', player.at, face(player.at), player.scale);
  panda?.pose(renderer.scene, friend.at, face(friend.at), true, friend.scale);
  world.showPerson(level.client.model, 'joy', client.at, face(client.at), client.scale);
  world.light(items, 0, { extra: [lamp], hidden: inTheWay, instant: true });
  const shells = items.filter((i) => i.kind === 'fireworks').map((i, n) => ({ ...i, at: [f.x, f.height + (n % 2) * f.step, (n % 2 ? 1 : -1) * (f.side + n * f.spread)] as Vec3 }));
  world.showFireworks(shells, now, true);
  world.draw();
  return renderer.snapshot();
}
