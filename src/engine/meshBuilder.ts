import { M4, V, type Mat4, type Vec3, type VecLike } from './math';

// Collects the triangles for one model. Moved from the prototype with the shapes unchanged.
export type Rgb = readonly number[]; // red, green, blue and an optional glow, all in sRGB
type Pts = readonly VecLike[];
type Path = (t: number) => VecLike;

export class MeshBuilder {
  static readonly STRIDE = 15; // position 3, normal 3, outline normal 3, color 3, glow 1, uv 2
  data: number[] = [];
  /** The same triangles again, but round shapes have fewer of them. Shown when the model is small on the screen. Whatever changes `data` afterwards has to change this too. */
  far: number[] = [];
  private into: 'both' | 'data' | 'far' = 'both';
  count = 0;
  m: Mat4 = M4.id();
  glow = 0;
  with(m: Mat4, fn: (g: MeshBuilder) => void): this { const old = this.m; this.m = M4.mul(old, m); fn(this); this.m = old; return this; }
  /** Draws a round shape twice: as it is, and with about half as many steps around and along it, but never fewer than `least`. */
  private twice(draw: (steps: (n: number, least: number) => number) => void): this {
    this.into = 'data'; draw((n) => n);
    this.into = 'far'; draw((n, least) => Math.min(n, Math.max(least, Math.round(n / 2))));
    this.into = 'both';
    return this;
  }
  // pts, triangle indices, color per vertex, flat = hard edges
  add(pts: Pts, tris: readonly number[][], color: Rgb | ((i: number) => Rgb), flat = false, uv: Pts | null = null): this {
    const P = pts.map((p) => M4.pt(this.m, p)), keys = P.map((p) => p.map((v) => Math.round(v * 2000)).join());
    const mid = V.mul(P.reduce(V.add, [0, 0, 0]), 1 / P.length);
    let vol = 0;
    for (const [a, b, c] of tris) vol += V.dot(V.sub(P[a], mid), V.cross(V.sub(P[b], mid), V.sub(P[c], mid)));
    const T = vol < 0 && !uv ? tris.map(([a, b, c]) => [a, c, b]) : tris, sum: Record<string, Vec3> = {}, face: Vec3[] = [];
    for (const t of T) {
      const n = V.cross(V.sub(P[t[1]], P[t[0]]), V.sub(P[t[2]], P[t[0]])); face.push(V.norm(n));
      for (const i of t) { const k = keys[i]; sum[k] = V.add(sum[k] || [0, 0, 0], flat ? V.norm(n) : n); }
    }
    T.forEach((t, f) => t.forEach((i) => {
      const s = V.norm(sum[keys[i]]), n = flat ? face[f] : s, c = typeof color === 'function' ? color(i) : color, e = c[3] ?? this.glow;
      const [u, v] = uv ? uv[i] : [0, 0];
      if (this.into !== 'far') { this.data.push(...P[i], ...n, ...s, c[0], c[1], c[2], e, u, v); this.count++; }
      if (this.into !== 'data') this.far.push(...P[i], ...n, ...s, c[0], c[1], c[2], e, u, v);
    }));
    return this;
  }
  grid(fn: (u: number, v: number) => VecLike, nu: number, nv: number, color: Rgb | ((u: number, v: number) => Rgb), flat = false): this {
    const pts: VecLike[] = [], uvs: [number, number][] = [], tris: number[][] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pts.push(fn(i / nu, j / nv)); uvs.push([i / nu, j / nv]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; tris.push([a, b, d], [a, d, c]); }
    return this.add(pts, tris, typeof color === 'function' ? (i) => color(...uvs[i]) : color, flat);
  }
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: Rgb | ((u: number, v: number) => Rgb), nu = 16, nv = 10): this { return this.twice((steps) => this.grid((u, v) => { const a = u * 6.28318, b = v * Math.PI, s = Math.sin(b); return [x + rx * s * Math.cos(a), y + ry * Math.cos(b), z + rz * s * Math.sin(a)]; }, steps(nu, 6), steps(nv, 4), color)); }
  // profile: [radius, y] pairs, spun around the y axis
  lathe(profile: Pts, color: Rgb | ((u: number, v: number) => Rgb), nu = 20, wave?: (a: number, v: number) => number): this {
    const n = profile.length - 1;
    return this.twice((steps) => this.grid((u, v) => { const [r, y] = profile[Math.round(v * n)], a = u * 6.28318, w = wave ? wave(a, v) : 1; return [Math.cos(a) * r * w, y, Math.sin(a) * r * w]; }, steps(nu, 8), n, color));
  }
  cyl(x: number, y: number, z: number, r: number, h: number, color: Rgb, r2 = r, nu = 12): this {
    return this.with(M4.move(x, y, z), (g) => g.twice((steps) => {
      const pts: Vec3[] = [], tris: number[][] = [], n = steps(nu, 6);
      for (let i = 0; i < n; i++) { const a = i / n * 6.28318; pts.push([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r2, h, Math.sin(a) * r2]); }
      const b = pts.length; pts.push([0, 0, 0], [0, h, 0]);
      for (let i = 0; i < n; i++) { const a = i * 2, c = (i + 1) % n * 2; tris.push([a, c, c + 1], [a, c + 1, a + 1], [b, c, a], [b + 1, a + 1, c + 1]); }
      g.add(pts, tris, color, nu < 7);
    }));
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: Rgb): this {
    const X = w / 2, Z = d / 2, p = [[-X, 0, -Z], [X, 0, -Z], [X, h, -Z], [-X, h, -Z], [-X, 0, Z], [X, 0, Z], [X, h, Z], [-X, h, Z]].map((q) => [q[0] + x, q[1] + y, q[2] + z]);
    return this.add(p, [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [3, 7, 6], [3, 6, 2], [1, 2, 6], [1, 6, 5], [0, 4, 7], [0, 7, 3]], color, true);
  }
  tube(path: Path, radius: number | ((t: number) => number), color: Rgb | ((u: number, v: number) => Rgb), nv = 24, nu = 8): this {
    const rad = typeof radius === 'function' ? radius : () => radius, e = 0.004, z = path(0)[2], facing = [0.13, 0.31, 0.5, 0.77, 1].every((v) => Math.abs(path(v)[2] - z) < 1e-6); // a ring or a bow that faces you would twist where it goes straight up
    return this.twice((steps) => this.grid((u, v) => {
      const p = path(v), t = V.norm(V.sub(path(Math.min(1, v + e)), path(Math.max(0, v - e)))), up = facing ? [0, 0, 1] : Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      const s = V.norm(V.cross(t, up)), n = V.cross(s, t), a = u * 6.28318, r = Math.max(0.0005, rad(v) * (v === 0 || v === 1 ? 0.55 : 1));
      return V.add(p, V.add(V.mul(s, Math.cos(a) * r), V.mul(n, Math.sin(a) * r)));
    }, steps(nu, 4), steps(nv, 2), color));
  }
  panel(w: number, h: number, z: number, flip = false, tint: Rgb = [1, 1, 1]): this { const x = w / 2; return this.add([[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]], [[0, 1, 2], [0, 2, 3]], tint, true, flip ? [[1, 1], [0, 1], [0, 0], [1, 0]] : [[0, 1], [1, 1], [1, 0], [0, 0]]); }
}
