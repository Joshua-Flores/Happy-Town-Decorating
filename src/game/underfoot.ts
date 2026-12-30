import type { Surface } from '../data/sounds';
import type { Level, Town } from '../data/types';
import { smooth } from '../models/ground';

type Spot = [number, number];
/** How far a spot is from the line between two others. */
function away([x, z]: Spot, [ax, az]: Spot, [bx, bz]: Spot): number {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

/** Says whether you walk on paving, from the same curves that the roads are drawn with. */
export function pavingOf({ roads, plazas }: Pick<Town, 'roads' | 'plazas'>): (at: Spot) => boolean {
  const lines = roads.map((r) => ({ line: smooth(r.through), half: r.width / 2 }));
  return (at) => plazas.some((p) => Math.hypot(at[0] - p.at[0], at[1] - p.at[1]) < p.r) || lines.some(({ line, half }) => line.some((p, i) => i > 0 && away(at, line[i - 1], p) < half));
}

/** Says what you walk on in town. */
export function townSurface(town: Town, level: Level): (at: Spot) => Surface {
  const onPaving = pavingOf(town), { bridge: b } = town;
  const paved = level.scenery.flatMap((s) => (s.build === 'stones' ? [s] : [])); // the party street, which starts just inside the gate
  return (at) => {
    const [x, z] = at;
    if (Math.abs(x - b.at[0]) <= b.width / 2 && Math.abs(z - b.at[1]) < b.length / 2) return 'bridge';
    if (paved.some((p) => x > p.x[0] && x < p.x[1] && z > p.z[0] && z < p.z[1])) return level.underfoot;
    return onPaving(at) ? 'stone' : 'grass';
  };
}
