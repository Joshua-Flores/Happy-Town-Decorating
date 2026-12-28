// Small vector and matrix helpers, moved from the prototype. Matrices are column-major arrays of 16.
export type Vec3 = [number, number, number];
export type VecLike = readonly number[];
export type Mat4 = number[];

export const V = {
  sub: (a: VecLike, b: VecLike): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a: VecLike, b: VecLike): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a: VecLike, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a: VecLike, b: VecLike): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a: VecLike, b: VecLike): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a: VecLike): Vec3 => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
};

export const M4 = {
  id: (): Mat4 => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a: Mat4, b: Mat4): Mat4 {
    const o = new Array<number>(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  move: (x: number, y: number, z: number): Mat4 => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  scale: (x: number, y = x, z = x): Mat4 => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rx: (a: number): Mat4 => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  ry: (a: number): Mat4 => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rz: (a: number): Mat4 => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  of: (...m: Mat4[]): Mat4 => m.reduce(M4.mul),
  pt: (m: Mat4, p: VecLike): Vec3 => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
};

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
