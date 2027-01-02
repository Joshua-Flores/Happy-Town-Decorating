import { M4 } from '../engine/math';
import type { MeshBuilder } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { build, C, lit, PI, rgb, shade } from './palette';

/** The hall in the fashion house, in meters. The stage is at the back, and the runway goes from there towards the camera. */
export const HALL = { half: 6.4, back: -8, front: 9.5, high: 5.6, stage: { up: 0.42, half: 3.9, from: -7.6, to: -4.2 }, runway: { half: 1.25, to: 4 } };

const PINK = of('velvet', rgb('#F3A9C6')), ROSE = of('velvet', rgb('#E4639A')), GOLD = of('metal', rgb('#E2B04A')), CREAM = rgb('#FFF3EA'), LIGHT = lit(of('glass', rgb('#FFF1CC')), 0.6);

export const fashionHall = (): MeshBuilder => build((g) => {
  const { half, back, front, high, stage, runway } = HALL, long = front - back, mid = (front + back) / 2;
  g.box(0, -0.1, mid, half * 2, 0.1, long, of('marble', rgb('#B9879F')));
  for (const s of [-1, 1]) {
    g.box(s * (half + 0.1), 0, mid, 0.2, high, long, rgb('#F7D3E0')); g.box(s * (half - 0.03), 0, mid, 0.08, 1.05, long, CREAM); g.box(s * (half - 0.05), 1.05, mid, 0.12, 0.09, long, GOLD);
    // Tall mirrors with gold frames.
    for (let i = 0; i < 5; i++) { const z = -5.6 + i * 3; g.box(s * (half - 0.04), 1.4, z, 0.08, 2.9, 1.5, GOLD); g.box(s * (half - 0.09), 1.5, z, 0.04, 2.7, 1.3, of('steel', rgb('#DDF0F6'))); g.ball(s * (half - 0.1), 4.42, z, 0.09, 0.16, 0.3, GOLD, 12, 8); g.ball(s * (half - 0.14), 2.6, z + 1.5, 0.12, 0.17, 0.12, LIGHT, 12, 8); }
  }
  g.box(0, 0, back - 0.1, half * 2, high, 0.2, ROSE);
  g.box(0, high, mid, half * 2 + 0.4, 0.2, long, CREAM);
  // Curtains, with a gap in the middle that everyone comes out of.
  for (const s of [-1, 1]) g.grid((u, v) => { const x = 0.55 + u * (half - 0.6), y = stage.up + v * (high - stage.up - 0.6); return [s * x, y, back + 0.36 + Math.sin(u * 62) * 0.1]; }, 110, 4, (u) => (Math.sin(u * 62) > 0 ? PINK : shade(PINK, 0.88)));
  g.box(0, stage.up, back + 0.12, 1.3, high - 1, 0.06, rgb('#6B2C52'));
  for (let i = 0; i < 16; i++) g.ball(-half + 0.4 + i * ((half * 2 - 0.8) / 15), high - 0.62, back + 0.5, half / 15, 0.42, 0.12, ROSE, 12, 8);
  g.box(0, high - 0.6, back + 0.42, half * 2, 0.6, 0.3, ROSE); g.box(0, high - 0.66, back + 0.6, half * 2, 0.07, 0.05, GOLD);
  // The stage and the runway, with a row of lights along the edges.
  const top = of('gloss', rgb('#FFFAF6')), side = shade(PINK, 0.94), y = stage.up;
  g.box(0, 0, (stage.from + stage.to) / 2, stage.half * 2, y - 0.03, stage.to - stage.from, side); g.box(0, y - 0.03, (stage.from + stage.to) / 2, stage.half * 2 + 0.1, 0.03, stage.to - stage.from + 0.1, top);
  g.box(0, 0, (stage.to + runway.to) / 2, runway.half * 2, y - 0.03, runway.to - stage.to, side); g.box(0, y - 0.03, (stage.to + runway.to) / 2 + 0.05, runway.half * 2 + 0.1, 0.03, runway.to - stage.to, top);
  for (const s of [-1, 1]) { for (let z = stage.to + 0.35; z < runway.to; z += 0.55) g.ball(s * (runway.half + 0.03), y - 0.16, z, 0.05, 0.06, 0.06, LIGHT, 10, 7); for (let x = runway.half + 0.35; x < stage.half; x += 0.55) g.ball(s * x, y - 0.16, stage.to + 0.03, 0.06, 0.06, 0.05, LIGHT, 10, 7); }
  for (let x = -1; x <= 1; x += 0.5) g.ball(x, y - 0.16, runway.to + 0.03, 0.06, 0.06, 0.05, LIGHT, 10, 7);
  // Big lamps that shine on the runway.
  for (const s of [-1, 1]) { g.box(s * 2.6, high - 0.35, 0, 0.1, 0.1, 11, C.dark); for (let i = 0; i < 5; i++) g.with(M4.of(M4.move(s * 2.6, high - 0.55, -4.4 + i * 2.2), M4.rz(s * -0.55)), (q) => { q.cyl(0, -0.4, 0, 0.2, 0.42, C.dark, 0.13, 14); q.cyl(0, -0.42, 0, 0.17, 0.03, LIGHT, 0.17, 14); }); }
  // Flowers in big vases on both sides of the stage.
  for (const s of [-1, 1]) g.with(M4.move(s * 5.15, 0, stage.to - 0.5), (q) => { q.lathe([[0.2, 0], [0.34, 0.3], [0.3, 0.75], [0.18, 0.95], [0.24, 1.05]], GOLD, 22); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.12 + (i % 4) * 0.13; q.ball(Math.cos(a) * r, 1.62 - r * 0.7 + (i % 3) * 0.08, Math.sin(a) * r, 0.17, 0.15, 0.17, [ROSE, C.white, PINK][i % 3], 12, 8); } q.ball(0, 1.2, 0, 0.42, 0.22, 0.42, C.leaf, 14, 9); });
});

/** A gold chair with a pink seat. Its front is +z. */
export const showChair = (): MeshBuilder => build((g) => {
  for (const x of [-0.19, 0.19]) { for (const z of [-0.18, 0.18]) g.cyl(x, 0, z, 0.018, 0.4, GOLD, 0.02, 8); g.cyl(x, 0.4, -0.19, 0.018, 0.5, GOLD, 0.016, 8); }
  g.box(0, 0.36, 0, 0.44, 0.05, 0.42, GOLD); g.ball(0, 0.41, 0, 0.21, 0.045, 0.2, ROSE, 16, 8);
  g.tube((t) => [Math.cos(PI * t) * 0.19, 0.88 + Math.sin(PI * t) * 0.09, -0.19], 0.018, GOLD, 14, 7); g.ball(0, 0.72, -0.19, 0.13, 0.16, 0.03, ROSE, 14, 9);
});
