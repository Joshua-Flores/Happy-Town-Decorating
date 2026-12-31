// The shape of the ice: a rectangle with round corners. When `corner` is half the width, the ends are half circles and it is an oval.
export interface RinkShape { at: [number, number]; half: [number, number]; corner: number }

/** How far a spot is outside the ice in meters (inside is below 0), and the way straight out from there. */
export function outOf({ at, half: [a, b], corner }: RinkShape, [x, z]: readonly [number, number]): { far: number; way: [number, number] } {
  const dx = x - at[0], dz = z - at[1], sx = dx < 0 ? -1 : 1, sz = dz < 0 ? -1 : 1, qx = Math.abs(dx) - (a - corner), qz = Math.abs(dz) - (b - corner), l = Math.hypot(Math.max(qx, 0), Math.max(qz, 0));
  if (l > 0) return { far: l - corner, way: [(sx * Math.max(qx, 0)) / l, (sz * Math.max(qz, 0)) / l] };
  return { far: Math.max(qx, qz) - corner, way: qx > qz ? [sx, 0] : [0, sz] };
}

/** Spots all the way around the edge, evenly far apart, starting in the middle of the north side. `off` goes that much further out. */
export function around({ half: [a, b], corner }: Pick<RinkShape, 'half' | 'corner'>): (part: number, off?: number) => [number, number] {
  const u = a - corner, v = b - corner, arc = (Math.PI / 2) * corner, sides = [u, arc, v * 2, arc, u * 2, arc, v * 2, arc, u], long = sides.reduce((s, l) => s + l, 0);
  return (part, off = 0) => {
    let s = (((part % 1) + 1) % 1) * long, i = 0;
    while (i < 8 && s > sides[i]) s -= sides[i++];
    const turn = (cx: number, cz: number, from: number): [number, number] => { const t = from + s / corner; return [cx + Math.cos(t) * (corner + off), cz + Math.sin(t) * (corner + off)]; };
    return [[s, -b - off], turn(u, -v, -Math.PI / 2), [a + off, -v + s], turn(u, v, 0), [u - s, b + off], turn(-u, v, Math.PI / 2), [-a - off, v - s], turn(-u, -v, Math.PI), [-u + s, -b - off]][i] as [number, number];
  };
}
/** How far it is all the way around, in meters. */
export const lengthOf = ({ half: [a, b], corner }: Pick<RinkShape, 'half' | 'corner'>): number => 4 * (a - corner + b - corner) + 2 * Math.PI * corner;
