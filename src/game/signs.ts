import type { Outdoors } from '../data/types';
import { M4, type Mat4 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { LOOK } from '../engine/surfaces';
import { makeModel, Prop } from '../engine/toon';
import { paintLabel, type SignPicture } from '../models/labels';
import { board, BOARD, signPost } from '../models/town';

const made = (fn: (g: MeshBuilder) => void) => { const g = new MeshBuilder(); fn(g); return makeModel(g); };

/** A flat painted sign, standing on its lower edge. */
export function paintedWords(renderer: Renderer, text: string, picture: SignPicture, wide: number, high: number, arrow = false, wood = false): Prop {
  const map = renderer.texture(paintLabel(text, picture, Math.round((192 * wide) / high), 192, () => { map.needsUpdate = true; }, arrow, wood)), g = new MeshBuilder();
  g.panel(wide, high, 0);
  return new Prop(makeModel(g, { line: 0, map, mapGlow: wood && LOOK.rich ? 0.12 : 0.3, castShadow: false }));
}

/** Signposts, with a board for each place that points the right way. */
export function standSigns(signs: Outdoors['signs'], renderer: Renderer, stand: (p: Prop, m: Mat4) => void): void {
  const arrow = made((g) => board(g)), plain = made((g) => board(g, true));
  for (const { at: [x, z], facing, boards } of signs) {
    stand(new Prop(made((g) => signPost(g, boards.length))), M4.move(x, 0, z));
    boards.forEach(({ text, picture, toward }, i) => {
      // How far to the reader's right it points: 1 is right, -1 is left, near 0 is straight on.
      const dx = toward[0] - x, dz = toward[1] - z, right = (Math.cos(facing) * dx - Math.sin(facing) * dz) / Math.hypot(dx, dz), ahead = Math.abs(right) < 0.55, left = !ahead && right < 0;
      const m = M4.of(M4.move(x, 1.72 + (boards.length - 1 - i) * 0.56, z), M4.ry(facing), M4.move(ahead ? 0 : left ? -0.3 : 0.3, 0, 0.12), M4.ry(left ? Math.PI : 0));
      stand(new Prop(ahead ? plain : arrow), m);
      const front = M4.of(M4.ry(left ? Math.PI : 0), M4.move(0, -BOARD.high / 2, 0.052)), words = () => paintedWords(renderer, text, picture, BOARD.wide, BOARD.high, ahead, true);
      stand(words(), M4.of(m, front));
      if (!ahead) stand(words(), M4.of(m, M4.ry(Math.PI), front)); // left and right are true from behind too
    });
  }
}
