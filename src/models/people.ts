import { FIRST_LOOK, type Look } from '../data/looks';
import { M4 } from '../engine/math';
import type { MeshBuilder } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { avatar } from './avatar';
import { armPath, face, hairCap, hand, head, HEAD, MOUTH, SIDES, tuft, wireLens, type Mood } from './body';
import { build, C, rgb, shade } from './palette';

/** The people who live in Happy Town. Your own character is in avatar.ts. */
export type Who = 'mei' | 'zookeeper' | 'doorman' | 'mapSeller';

/** The zookeeper, with braids that show under the hat, and boots. */
const KEEPER: Look = { ...FIRST_LOOK, skin: 'honey', eyes: 'smiley', hair: 'braids', hairColor: 'auburn', fringe: 'swept', paint: 'freckles', top: 'tee', topColor: 'lime', bottom: 'overalls', bottomColor: 'brown', shoes: 'boots', shoeColor: 'brown' };
/** The doorman in New York. */
const DOORMAN: Look = { ...FIRST_LOOK, skin: 'cocoa', eyes: 'round', eyeColor: 'brown', hair: 'short', fringe: 'none', hairColor: 'silver', top: 'long', topColor: 'teal', bottom: 'pants', bottomColor: 'black', shoes: 'boots', shoeColor: 'black' };
/** She sells maps at the bus stop in New York. */
const MAP_SELLER: Look = { ...FIRST_LOOK, skin: 'honey', eyes: 'round', eyeColor: 'green', hair: 'braids', fringe: 'swept', hairColor: 'black', top: 'stripes', topColor: 'teal', bottom: 'pants', bottomColor: 'denim', shoes: 'boots', shoeColor: 'brown', hat: 'cap', hatColor: 'red', back: 'none' };
/** A bag over her shoulder, with maps sticking out. */
function mapBag(g: MeshBuilder): void {
  const strap = of('leather', rgb('#8A5A34'));
  g.tube((t) => { const a = -2.2 + t * 4.4; return [Math.sin(a) * 0.2 + 0.02, 0.62 + Math.cos(a) * 0.24, Math.sin(t * Math.PI) * 0.12 + 0.09]; }, 0.018, strap, 20, 6);
  g.box(0.27, 0.36, 0.03, 0.1, 0.2, 0.24, strap); g.box(0.27, 0.5, 0.03, 0.112, 0.07, 0.25, shade(strap, 0.8));
  for (const [z, c] of [[-0.03, '#8CCB5E'], [0.03, '#6CB9EC'], [0.09, '#F6D58A']] as const) g.box(0.27, 0.5, z, 0.05, 0.16, 0.045, rgb(c));
}
/** A round cap with a gold band, and gold buttons and braid on the coat. */
function uniform(g: MeshBuilder): void {
  const coat = rgb('#1F7A6B'), gold = C.gold;
  g.with(M4.of(M4.move(0, HEAD + 0.135, -0.02), M4.rx(-0.06)), (q) => {
    q.lathe([[0.272, 0.0], [0.278, 0.07], [0.31, 0.12], [0.315, 0.155], [0.27, 0.185], [0.001, 0.2]], coat, 32); q.lathe([[0.28, 0.012], [0.287, 0.02], [0.287, 0.06], [0.28, 0.068]], gold, 32);
    q.with(M4.of(M4.move(0, 0.008, 0.2), M4.rx(0.24)), (p) => p.ball(0, 0, 0.05, 0.19, 0.014, 0.13, C.ink, 20, 7)); q.ball(0, 0.105, 0.298, 0.032, 0.032, 0.012, gold, 12, 8);
  });
  for (let i = 0; i < 3; i++) for (const s of SIDES) g.ball(s * 0.052, 0.77 - i * 0.085, 0.182 + i * 0.008, 0.015, 0.015, 0.01, gold, 9, 6);
  for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.17, 0.845, 0), M4.rz(-s * 0.5)), (q) => { q.box(0, 0, 0, 0.1, 0.022, 0.12, gold); for (let i = 0; i < 5; i++) q.cyl(s * 0.05, -0.035, -0.045 + i * 0.022, 0.007, 0.04, gold, 0.007, 5); }); }
}
/** A hat with a wide brim and a green band. */
function sunHat(g: MeshBuilder): void {
  const straw = rgb('#E9CF94'), band = rgb('#3F9B7A');
  g.with(M4.of(M4.move(0, HEAD + 0.13, -0.025), M4.rx(-0.13)), (q) => {
    q.lathe([[0.262, 0.0], [0.4, -0.012], [0.47, 0.012], [0.475, 0.026], [0.4, 0.012], [0.27, 0.026], [0.268, 0.09], [0.25, 0.16], [0.19, 0.212], [0.001, 0.222]], straw, 36);
    q.lathe([[0.274, 0.024], [0.28, 0.03], [0.276, 0.078], [0.268, 0.084]], band, 36);
    q.with(M4.of(M4.move(0.0, 0.056, 0.282), M4.rx(-0.05)), (p) => { p.ball(0, -0.006, 0, 0.022, 0.018, 0.008, C.white, 12, 7); for (const [x, y] of [[-0.026, 0.012], [-0.01, 0.024], [0.01, 0.024], [0.026, 0.012]]) p.ball(x, y, 0, 0.0085, 0.01, 0.006, C.white, 8, 6); });
  });
}

export const PEOPLE: Record<Who, (mood: Mood) => MeshBuilder> = {
  mei: (mood) => build((g) => {
    const joy = mood === 'joy', hair = of('hair', C.silver), coat = of('cloth', C.red), skin = of('skin', C.skin), hy = HEAD;
    for (const s of SIDES) {
      g.tube((t) => [s * 0.095, 0.05 + t * 0.42, 0], 0.075, C.black, 4, 10); g.ball(s * 0.095, 0.045, 0.035, 0.07, 0.045, 0.115, C.ink, 14, 8);
      const p = armPath(s, mood, [[s * 0.17, 0.8, 0], [s * 0.27, 0.62, 0.06], [s * 0.06, 0.62, 0.23]]);
      g.tube((t) => p(t * 0.94), 0.062, coat, 8, 10);
      hand(g, p(1), skin);
    }
    g.lathe([[0.26, 0.36], [0.245, 0.45], [0.2, 0.66], [0.18, 0.8], [0.12, 0.89], [0.001, 0.92]], (u) => (Math.abs(u - 0.25) < 0.02 ? C.deep : coat), 28);
    for (let i = 0; i < 4; i++) g.ball(0.03, 0.8 - i * 0.1, 0.19 + i * 0.014, 0.02, 0.02, 0.012, C.gold, 10, 6);
    const clipboard = joy ? M4.of(M4.move(0.44, 1.16, 0.06), M4.rz(-0.25)) : M4.of(M4.move(0, 0.63, 0.255), M4.rx(-0.12));
    g.with(clipboard, (q) => { q.box(0, -0.13, 0, 0.21, 0.27, 0.018, C.wood); q.box(0, -0.11, 0.012, 0.17, 0.22, 0.008, C.white); q.box(0, 0.11, 0.016, 0.08, 0.035, 0.016, C.gold); for (let i = 0; i < 4; i++) q.box(0, 0.06 - i * 0.042, 0.018, 0.12, 0.008, 0.002, C.red); });
    if (!joy) for (const s of SIDES) if (!(mood === 'happy' && s === 1)) g.ball(s * 0.08, 0.62, 0.28, 0.045, 0.04, 0.03, skin, 10, 7);
    head(g, skin);
    hairCap(g, hair);
    for (const s of SIDES) { tuft(g, hair, s * 0.12, hy + 0.15, 0.165, s * 1.0, 0.052, 0.14); tuft(g, hair, s * 0.225, hy + 0.01, 0.06, s * 0.1, 0.032, 0.14); }
    g.ball(0, hy + 0.32, -0.03, 0.105, 0.09, 0.105, hair, 16, 10);
    g.tube((t) => [Math.cos(t * 6.2832) * 0.08, hy + 0.255, -0.03 + Math.sin(t * 6.2832) * 0.08], 0.02, C.red, 18, 7);
    face(g, { mood, eye: rgb('#6B4A36'), brow: shade(hair, 0.72), mouth: MOUTH, nose: shade(skin, 0.88) });
    for (const s of SIDES) wireLens(g, s * 0.092, C.gold);
    g.tube((t) => [-0.026 + t * 0.052, hy + 0.0, 0.226], 0.007, C.gold, 3, 6);
  }, 'cloth'),
  zookeeper: (mood) => avatar(KEEPER, mood, true, sunHat),
  doorman: (mood) => avatar(DOORMAN, mood, true, uniform),
  mapSeller: (mood) => avatar(MAP_SELLER, mood, true, mapBag),
};
