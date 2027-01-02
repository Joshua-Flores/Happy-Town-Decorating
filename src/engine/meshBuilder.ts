import { CONFIG } from '../config';
import { M4, V, type Mat4, type Vec3, type VecLike } from './math';
import { like, materialOf, numberOf, type Material, of } from './surfaces';

// Collects the triangles for one model. Moved from the prototype with the shapes unchanged.
export type Rgb = readonly number[]; // red, green, blue and an optional glow, all in sRGB
type Pts = readonly VecLike[];
type Path = (t: number) => VecLike;
/** Where on the picture of its material a corner of a triangle is, for pictures of this size in meters. */
type Wrap = (size: readonly number[]) => (triangle: readonly number[], corner: number) => readonly [number, number];

/** Lays a picture flat on each side of a shape. Wood grain runs along the longest side, and roof tiles fill a whole row. */
function lay(material: Material, pts: Pts, size: readonly number[]): (triangle: readonly number[], corner: number) => readonly [number, number] {
  const low = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k]))), long = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])) - low[k]), wood = material === 'wood', own = wood ? Math.abs(Math.sin(V.dot(pts[0], [12.9, 78.2, 37.7])) * 43.7) : 0;
  return (t, corner) => {
    const n = V.cross(V.sub(pts[t[1]], pts[t[0]]), V.sub(pts[t[2]], pts[t[0]])).map(Math.abs), side = n[0] > n[1] && n[0] > n[2] ? 0 : n[1] > n[2] ? 1 : 2, p = pts[t[corner]];
    let [a, b] = [[2, 1], [0, 2], [0, 1]][side];
    if (wood && long[a] > long[b] * 1.3) [a, b] = [b, a]; // about square is a wall of planks, which stand up
    if (material === 'tile' && side === 1) return [p[0] / size[0], ((p[2] - low[2]) / long[2]) * Math.max(1, Math.round(long[2] / size[1]))];
    return [p[a] / size[0] + own, p[b] / size[1] + own * 1.7];
  };
}
/** Once or more all the way around, so that there is no seam. */
const whole = (long: number, size: number) => Math.max(1, Math.round(long / size));

/** What people and animals are made of. */
const SOFT = new Set<Material>(['cloth', 'fur', 'skin', 'gloss']);

/** A list of numbers that can grow. Models have millions of them, and this takes half the memory of a normal list. */
class Numbers {
  private room = new Float32Array(1024);
  private used = 0;
  /** Everything in it so far. Ask again after adding more. */
  get all(): Float32Array { return this.room.subarray(0, this.used); }
  set all(list: ArrayLike<number>) { this.room = Float32Array.from(list); this.used = list.length; }
  /** One corner of a triangle. */
  corner(x: number, y: number, z: number, nx: number, ny: number, nz: number, sx: number, sy: number, sz: number, r: number, g: number, b: number, glow: number, u: number, v: number, material: number): void {
    let i = this.used; this.used += MeshBuilder.STRIDE;
    if (this.used > this.room.length) { const old = this.room; this.room = new Float32Array(Math.max(1024, old.length * 2)); this.room.set(old); }
    const a = this.room;
    a[i++] = x; a[i++] = y; a[i++] = z; a[i++] = nx; a[i++] = ny; a[i++] = nz; a[i++] = sx; a[i++] = sy; a[i++] = sz; a[i++] = r; a[i++] = g; a[i++] = b; a[i++] = glow; a[i++] = u; a[i++] = v; a[i] = material;
  }
}

export class MeshBuilder {
  static readonly STRIDE = 16; // position 3, normal 3, outline normal 3, color 3, glow 1, uv 2, material 1
  private readonly full = new Numbers();
  private readonly simple = new Numbers();
  get data(): Float32Array { return this.full.all; }
  set data(list: ArrayLike<number>) { this.full.all = list; }
  /** The same triangles again, but round shapes have fewer of them. Shown when the model is small on the screen. Whatever changes `data` afterwards has to change this too. */
  get far(): Float32Array { return this.simple.all; }
  set far(list: ArrayLike<number>) { this.simple.all = list; }
  private into: 'both' | 'data' | 'far' = 'both';
  count = 0;
  /** It has single leaves or hairs: when it is smaller than this on the screen, in pixels, `far` is enough. 0 is for everything else. */
  near = 0;
  m: Mat4 = M4.id();
  glow = 0;
  /** What everything is made of that doesn't say so itself. */
  base: Material | undefined = 'paint';
  using(base: Material, fn: (g: MeshBuilder) => void): this { const old = this.base; this.base = base; fn(this); this.base = old; return this; }
  with(m: Mat4, fn: (g: MeshBuilder) => void): this { const old = this.m; this.m = M4.mul(old, m); fn(this); this.m = old; return this; }
  /** Draws a round shape twice: as it is, and with about half as many steps around and along it, but never fewer than `least`. */
  private twice(draw: (steps: (n: number, least: number) => number) => void): this {
    const was = this.into;
    const more = this.base && SOFT.has(this.base) ? CONFIG.rich.finer : 1;
    if (was !== 'far') { this.into = 'data'; draw((n) => Math.round(n * more)); }
    if (was !== 'data') { this.into = 'far'; draw((n, least) => Math.min(n, Math.max(least, Math.round(n / 2)))); }
    this.into = was;
    return this;
  }
  /** Something that is drawn in another way when it is far away. */
  either(near: (g: MeshBuilder) => void, far: (g: MeshBuilder) => void): this { const was = this.into; if (was !== 'far') { this.into = 'data'; near(this); } if (was !== 'data') { this.into = 'far'; far(this); } this.into = was; return this; }
  // pts, triangle indices, color per vertex, flat = hard edges
  add(pts: Pts, tris: readonly number[][], color: Rgb | ((i: number) => Rgb), flat = false, uv: Pts | null = null, wrap: Wrap | null = null): this {
    const count = pts.length, { m: M, into } = this, P = new Float64Array(count * 3), same = new Int32Array(count), N = new Float64Array(count * 3);
    let mx = 0, my = 0, mz = 0, vol = 0;
    for (let i = 0; i < count; i++) { const p = M4.pt(M, pts[i]); mx += P[i * 3] = p[0]; my += P[i * 3 + 1] = p[1]; mz += P[i * 3 + 2] = p[2]; }
    mx /= count; my /= count; mz /= count;
    // Corners in the same spot share a normal. `same` is the first corner that is there.
    let slots = 16; while (slots < count * 2) slots *= 2;
    const table = new Int32Array(slots), near = (v: number) => Math.round(v * 2000);
    for (let i = 0; i < count; i++) {
      const x = near(P[i * 3]), y = near(P[i * 3 + 1]), z = near(P[i * 3 + 2]);
      for (let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (slots - 1); ; h = (h + 1) & (slots - 1)) {
        const k = table[h] - 1;
        if (k < 0) { table[h] = i + 1; same[i] = i; break; }
        if (near(P[k * 3]) === x && near(P[k * 3 + 1]) === y && near(P[k * 3 + 2]) === z) { same[i] = k; break; }
      }
    }
    const faces = new Float64Array(tris.length * 3), cross = (a: number, b: number, c: number, o: number) => {
      const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2], bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2];
      faces[o] = ay * bz - az * by; faces[o + 1] = az * bx - ax * bz; faces[o + 2] = ax * by - ay * bx;
    };
    tris.forEach(([a, b, c], f) => { cross(a, b, c, f * 3); vol += (P[a * 3] - mx) * faces[f * 3] + (P[a * 3 + 1] - my) * faces[f * 3 + 1] + (P[a * 3 + 2] - mz) * faces[f * 3 + 2]; });
    const turned = vol < 0 && !uv, T = turned ? tris.map(([a, b, c]) => [a, c, b]) : tris;
    for (let f = 0; f < T.length; f++) {
      const o = f * 3, l = Math.hypot(faces[o], faces[o + 1], faces[o + 2]) || 1, sign = turned ? -1 : 1, k = flat ? sign / l : sign;
      for (const i of T[f]) { const n = same[i] * 3; N[n] += faces[o] * k; N[n + 1] += faces[o + 1] * k; N[n + 2] += faces[o + 2] * k; }
      faces[o] *= sign / l; faces[o + 1] *= sign / l; faces[o + 2] *= sign / l;
    }
    for (let i = 0; i < count; i++) if (same[i] === i) { const o = i * 3, l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1; N[o] /= l; N[o + 1] /= l; N[o + 2] /= l; }
    const laid = new Map<Material, ReturnType<Wrap>>(), { full, simple } = this;
    for (let f = 0; f < T.length; f++) for (let corner = 0; corner < 3; corner++) {
      const t = T[f], i = t[corner], o = i * 3, k = same[i] * 3, sx = N[k], sy = N[k + 1], sz = N[k + 2], nx = flat ? faces[f * 3] : sx, ny = flat ? faces[f * 3 + 1] : sy, nz = flat ? faces[f * 3 + 2] : sz, c = typeof color === 'function' ? color(i) : color, e = c[3] ?? this.glow;
      const made = materialOf(c) ?? (!uv ? this.base : undefined);
      if (made && !laid.has(made)) { const { size } = CONFIG.rich.materials[made]; laid.set(made, wrap && made !== 'leaf' ? wrap(size) : lay(made, pts, size)); }
      const [u, v] = made ? laid.get(made)!(t, corner) : uv ? uv[i] : [0, 0], m = numberOf(made);
      if (into !== 'far') { full.corner(P[o], P[o + 1], P[o + 2], nx, ny, nz, sx, sy, sz, c[0], c[1], c[2], e, u, v, m); this.count++; }
      if (into !== 'data') simple.corner(P[o], P[o + 1], P[o + 2], nx, ny, nz, sx, sy, sz, c[0], c[1], c[2], e, u, v, m);
    }
    return this;
  }
  grid(fn: (u: number, v: number) => VecLike, nu: number, nv: number, color: Rgb | ((u: number, v: number) => Rgb), flat = false): this {
    const pts: VecLike[] = [], uvs: [number, number][] = [], tris: number[][] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pts.push(fn(i / nu, j / nv)); uvs.push([i / nu, j / nv]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; tris.push([a, b, d], [a, d, c]); }
    if (!flat && this.into !== 'far' && nu * nv >= 24) this.fur(fn, nu, nv, color);
    return this.add(pts, tris, typeof color === 'function' ? (i) => color(...uvs[i]) : color, flat, null, ([wide, high]) => {
      const n = 12, far = (at: (t: number) => VecLike) => { let long = 0; for (let i = 0; i < n; i++) long += Math.hypot(...V.sub(at((i + 1) / n), at(i / n))); return long; };
      const around = far((t) => fn(t, 0.5)), closed = Math.hypot(...V.sub(fn(0, 0.5), fn(1, 0.5))) < 1e-4, U = closed ? whole(around, wide) : around / wide, L = far((t) => fn(0.25, t)) / high;
      return (t, corner) => [uvs[t[corner]][0] * U, uvs[t[corner]][1] * L];
    });
  }
  /** Tufts of hair all over a furry surface, which lie along `v`. Only close by. There are thousands, so this does its sums without making lists. */
  private fur(fn: (u: number, v: number) => VecLike, nu: number, nv: number, color: Rgb | ((u: number, v: number) => Rgb)): void {
    const at = (u: number, v: number) => (typeof color === 'function' ? color(u, v) : color), furry = (c: Rgb) => (materialOf(c) ?? this.base) === 'fur';
    if (!furry(at(0.5, 0.5))) return;
    const { long: part, most, least, gap, wide, lift, vary, near } = CONFIG.rich.fur, P = new Float64Array((nu + 1) * (nv + 1) * 3), row = (nu + 1) * 3, m = numberOf('fur'), { full, glow } = this, sizes = new Float64Array(nu * nv);
    let mx = 0, my = 0, mz = 0, area = 0, due = 0, k = 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z] = M4.pt(this.m, fn(i / nu, j / nv)); P[k++] = x; P[k++] = y; P[k++] = z; mx += x; my += y; mz += z; }
    mx /= k / 3; my /= k / 3; mz /= k / 3;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { // half of the two diagonals across each other
      const o = j * row + i * 3, ax = P[o + row + 3] - P[o], ay = P[o + row + 4] - P[o + 1], az = P[o + row + 5] - P[o + 2], bx = P[o + row] - P[o + 3], by = P[o + row + 1] - P[o + 4], bz = P[o + row + 2] - P[o + 5];
      area += sizes[j * nu + i] = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2;
    }
    const long = Math.max(least, Math.min(most, part * Math.sqrt(area / (4 * Math.PI)))), each = (long * gap) ** 2;
    let n = Math.abs(mx * 91 + my * 37 + mz * 53) * 100;
    const rnd = () => { const v = Math.sin(++n * 91.17) * 43758.5; return v - Math.floor(v); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (due += sizes[j * nu + i] / each; due >= 1; due--) {
      const a = rnd(), b = rnd(), c = at((i + a) / nu, (j + b) / nv), o = j * row + i * 3;
      if (!furry(c)) continue;
      const spot = (q: number) => (P[o + q] * (1 - a) + P[o + 3 + q] * a) * (1 - b) + (P[o + row + q] * (1 - a) + P[o + row + 3 + q] * a) * b, x = spot(0), y = spot(1), z = spot(2);
      let cx = P[o + 3] - P[o] + P[o + row + 3] - P[o + row], cy = P[o + 4] - P[o + 1] + P[o + row + 4] - P[o + row + 1], cz = P[o + 5] - P[o + 2] + P[o + row + 5] - P[o + row + 2], l = Math.hypot(cx, cy, cz) || 1; cx /= l; cy /= l; cz /= l; // across
      let dx = P[o + row] - P[o] + P[o + row + 3] - P[o + 3], dy = P[o + row + 1] - P[o + 1] + P[o + row + 4] - P[o + 4], dz = P[o + row + 2] - P[o + 2] + P[o + row + 5] - P[o + 5]; l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; // along
      let ox = cy * dz - cz * dy, oy = cz * dx - cx * dz, oz = cx * dy - cy * dx; l = (Math.hypot(ox, oy, oz) || 1) * (ox * (x - mx) + oy * (y - my) + oz * (z - mz) < 0 ? -1 : 1); ox /= l; oy /= l; oz /= l; // out
      const turn = (rnd() - 0.5) * 0.9, p = Math.cos(turn), q = Math.sin(turn), wx = dx * p + cx * q, wy = dy * p + cy * q, wz = dz * p + cz * q, L = long * (0.7 + rnd() * 0.6), own = 1 - vary + rnd() * vary * 2, w = (L * wide) / 2, sx = (wy * oz - wz * oy) * w, sy = (wz * ox - wx * oz) * w, sz = (wx * oy - wy * ox) * w, low = -L * 0.06, up = L * lift, e = c[3] ?? glow;
      const put = (px: number, py: number, pz: number, light: number) => { full.corner(px, py, pz, ox, oy, oz, ox, oy, oz, Math.min(1, c[0] * light), Math.min(1, c[1] * light), Math.min(1, c[2] * light), e, own * 3 + a, b, m); };
      put(x + ox * low - sx, y + oy * low - sy, z + oz * low - sz, own * 0.97); put(x + ox * low + sx, y + oy * low + sy, z + oz * low + sz, own * 0.97); put(x + wx * L + ox * up, y + wy * L + oy * up, z + wz * L + oz * up, own * 1.08);
      this.count += 3;
    }
    this.near = Math.max(this.near, near);
  }
  /**
   * One pointed leaf or petal, folded a little down the middle. It starts `at` a spot and grows along `way`, with its top towards `up`.
   * It is light at the tip and dark where it starts. `own` is how light it is. `both` is for things that look the same from far away.
   */
  leaf(at: VecLike, up: VecLike, way: VecLike, long: number, wide: number, color: Rgb, own = 1, both = false, far = false, grass = false): this {
    const pt = (p: VecLike) => M4.pt(this.m, p), a0 = pt(at), turn = (d: VecLike) => V.norm(V.sub(pt(V.add(at, d)), a0)), d = turn(way), n0 = turn(up), side = V.norm(V.cross(d, n0)), n = V.cross(side, d), size = Math.hypot(...V.sub(pt(V.add(at, V.norm(way))), a0));
    const made = materialOf(color), m = numberOf(made === 'leaf' ? 'foliage' : made), L = long * size, W = (wide * size) / 2, spot = (t: number, w: number, low: number): Vec3 => V.add(a0, V.add(V.mul(d, t * L), V.add(V.mul(side, w * W), V.mul(n, -low * W))));
    const tip = spot(1, 0, 0.5), put = (into: Numbers, s: number, pts: readonly [Vec3, number][]) => {
      const normal = grass ? n0 : V.norm(V.add(V.mul(n0, 0.75), V.add(V.mul(n, 0.4), V.mul(side, s * 0.3))));
      for (const [p, t] of s < 0 ? [...pts].reverse() : pts) { const k = own * (0.72 + t * 0.38); into.corner(p[0], p[1], p[2], normal[0], normal[1], normal[2], normal[0], normal[1], normal[2], Math.min(1, color[0] * k), Math.min(1, color[1] * k), Math.min(1, color[2] * k), this.glow, t * 0.4 + own, (s + 1) * 0.2, m); }
    };
    for (const s of [-1, 1]) {
      const middle: [Vec3, number] = [spot(0.36, s, 0.4), 0.5], end: [Vec3, number] = [tip, 1], start: [Vec3, number] = [a0, 0];
      if (!far) { const outer: [Vec3, number] = [spot(0.72, s * 0.68, 0.45), 0.8]; put(this.full, s, [start, middle, outer]); put(this.full, s, [start, outer, end]); this.count += 6; }
      if (far || both) put(this.simple, s, [start, middle, end]);
    }
    this.near = Math.max(this.near, CONFIG.rich.foliage.near);
    return this;
  }
  /** Leaves all over a surface: `on` gives a spot on it and which way is out. Far away there are fewer, but larger. */
  private cover(on: (i: number, n: number) => { at: Vec3; out: Vec3 } | null, area: number, long: number, color: Rgb, seed: number): void {
    const { bush: { cover, wide }, far: { part, big }, vary } = CONFIG.rich.foliage, many = Math.round((area * cover) / (long * long * wide * 0.5)), rnd = (k: number) => { const v = Math.sin(k * 91.17 + seed * 7.3) * 43758.5; return v - Math.floor(v); };
    for (const far of [false, true]) {
      const n = Math.max(6, Math.round(many * (far ? part : 1))), l = long * (far ? big : 1);
      for (let i = 0; i < n; i++) {
        const spot = on(i, n);
        if (!spot) continue;
        const { at, out } = spot, a = (rnd(i) - 0.5) * 1.7 + (out[1] > 0.93 ? i * 2.4 : 0), down = V.norm(V.sub([Math.sin(seed + i) * 0.05, -1, Math.cos(seed + i) * 0.05], V.mul(out, -out[1]))), across = V.cross(out, down);
        const way = V.norm(V.add(V.mul(V.add(V.mul(down, Math.cos(a)), V.mul(across, Math.sin(a))), 0.85), V.mul(out, 0.5)));
        this.leaf(at, out, way, l * (0.8 + rnd(i + 0.3) * 0.4), l * wide, color, 1 - vary + rnd(i + 0.6) * vary * 2, false, far);
      }
    }
  }
  /** A bush, or the leaves of a tree: dark inside, with leaves that hang over each other. A small one is a few long leaves. */
  private bush(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: Rgb): this {
    const { bush: b, clump, core } = CONFIG.rich.foliage, r = (rx + ry + rz) / 3, seed = x * 3.1 + z * 5.7 + y, rnd = (k: number) => { const v = Math.sin(k * 57.3 + seed * 11.9) * 43758.5; return v - Math.floor(v); };
    if (r < clump.over) return this.round(x, y, z, rx, ry, rz, color, 9, 6);
    if (r < clump.under) {
      for (let i = 0; i < clump.leaves; i++) { const a = i * 2.4 + rnd(i), up = 0.25 + rnd(i + 0.4) * 1.1, long = r * clump.long * (0.7 + rnd(i + 0.7) * 0.5); this.leaf([x, y - ry * 0.7, z], V.norm([-Math.cos(a) * Math.sin(up), Math.cos(up), -Math.sin(a) * Math.sin(up)]), [Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)], long, long * clump.wide, color, 0.85 + rnd(i + 0.2) * 0.3, true); }
      return this;
    }
    const inside = like(color, [color[0] * core, color[1] * core, color[2] * core]), k = 0.9;
    this.round(x, y, z, rx * k, ry * k, rz * k, inside, 14, 10);
    this.cover((i, n) => { const up = 1 - ((i + 0.5) / n) * 1.86, q = Math.sqrt(Math.max(0, 1 - up * up)), a = i * 2.399963 + seed, u: Vec3 = [Math.cos(a) * q, up, Math.sin(a) * q]; return { at: [x + u[0] * rx * k, y + u[1] * ry * k, z + u[2] * rz * k], out: V.norm([u[0] / rx, u[1] / ry, u[2] / rz]) }; }, 4 * Math.PI * r * r * 0.93, Math.max(b.least, Math.min(b.most, r * b.long)), color, seed);
    return this;
  }
  /** The branches of a pine tree around one of its cones, which is this wide at the bottom and this high. */
  needles(wide: number, high: number, color: Rgb, seed: number, long = 0.3): this {
    this.cover((i, n) => { const t = (i + 0.5) / n, v = 1 - Math.sqrt(1 - t), a = i * 2.399963 + seed, r = wide * (1 - v) * 0.97; return { at: [Math.cos(a) * r, v * high * 0.85 + 0.08, Math.sin(a) * r], out: V.norm([Math.cos(a), wide / high, Math.sin(a)]) }; }, Math.PI * wide * Math.hypot(wide, high) * 0.9, long, color, seed);
    return this;
  }
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: Rgb | ((u: number, v: number) => Rgb), nu = 16, nv = 10): this { return typeof color !== 'function' && materialOf(color) === 'leaf' ? (Math.min(rx, ry, rz) < 0.24 * Math.max(rx, ry, rz) ? this.round(x, y, z, rx, ry, rz, of('foliage', color), nu, nv) /* flat ones are painted, or floating */ : this.bush(x, y, z, rx, ry, rz, color)) : this.round(x, y, z, rx, ry, rz, color, nu, nv); }
  private round(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: Rgb | ((u: number, v: number) => Rgb), nu: number, nv: number): this { return this.twice((steps) => this.grid((u, v) => { const a = u * 6.28318, b = v * Math.PI, s = Math.sin(b); return [x + rx * s * Math.cos(a), y + ry * Math.cos(b), z + rz * s * Math.sin(a)]; }, steps(nu, 6), steps(nv, 4), color)); }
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
      g.add(pts, tris, color, nu < 7, null, ([wide, high]) => {
        const U = whole(Math.PI * (r + r2), wide);
        return (t, corner) => {
          const p = pts[t[corner]];
          if (Math.max(...t) >= b) return [p[0] / wide, p[2] / high]; // the top and the bottom
          const turn = Math.floor(t[corner] / 2) / n, last = t.some((i) => Math.floor(i / 2) === n - 1);
          return [(last && turn === 0 ? 1 : turn) * U, p[1] / high];
        };
      });
    }));
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: Rgb): this {
    const X = w / 2, Z = d / 2, p = [[-X, 0, -Z], [X, 0, -Z], [X, h, -Z], [-X, h, -Z], [-X, 0, Z], [X, 0, Z], [X, h, Z], [-X, h, Z]].map((q) => [q[0] + x, q[1] + y, q[2] + z]);
    if (materialOf(color) === 'leaf' && Math.min(w, h, d) < 0.1) color = of('paint', color);
    if (materialOf(color) === 'leaf') { // a hedge
      const faces: [Vec3, Vec3, Vec3][] = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]]], half = [X, h / 2, Z], size = (v: Vec3) => Math.abs(V.dot(v, half)), part = (k: number) => { const t = Math.sin(k * 37.7 + x) * 9871.3; return t - Math.floor(t); };
      faces.forEach(([out, a, b], f) => this.cover((i) => ({ at: V.add(V.add([x, y + h / 2, z], V.mul(out, size(out) * 0.97)), V.add(V.mul(a, (part(i + f) * 2 - 1) * size(a)), V.mul(b, (part(i + f + 0.5) * 2 - 1) * size(b)))), out }), 4 * size(a) * size(b), 0.2, color, f + x));
      color = like(color, [color[0] * 0.6, color[1] * 0.6, color[2] * 0.6]);
    }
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
