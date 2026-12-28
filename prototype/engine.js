// Tiny WebGL2 toon renderer. Everything is a mesh with vertex colors; outlines are an inverted hull.
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
const M4 = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  move: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  scale: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rx: (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  ry: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rz: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  of: (...m) => m.reduce(M4.mul),
  pt: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
  view: (pos, yaw, pitch) => M4.of(M4.rx(-pitch), M4.ry(-yaw), M4.move(-pos[0], -pos[1], -pos[2]))
};
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

// Collects triangles for one model.
class Mesh {
  constructor() { this.data = []; this.count = 0; this.m = M4.id(); this.glow = 0; }
  with(m, fn) { const old = this.m; this.m = M4.mul(old, m); fn(this); this.m = old; return this; }
  // pts, triangle indices, color per vertex, flat = hard edges
  add(pts, tris, color, flat = false, uv = null) {
    const P = pts.map((p) => M4.pt(this.m, p)), key = (p) => p.map((v) => Math.round(v * 2000)).join();
    const mid = V.mul(P.reduce(V.add, [0, 0, 0]), 1 / P.length);
    let vol = 0;
    for (const [a, b, c] of tris) vol += V.dot(V.sub(P[a], mid), V.cross(V.sub(P[b], mid), V.sub(P[c], mid)));
    const T = vol < 0 && !uv ? tris.map(([a, b, c]) => [a, c, b]) : tris, sum = {}, face = [];
    for (const t of T) {
      const n = V.cross(V.sub(P[t[1]], P[t[0]]), V.sub(P[t[2]], P[t[0]])); face.push(V.norm(n));
      for (const i of t) { const k = key(P[i]); sum[k] = V.add(sum[k] || [0, 0, 0], flat ? V.norm(n) : n); }
    }
    T.forEach((t, f) => t.forEach((i) => {
      const s = V.norm(sum[key(P[i])]), n = flat ? face[f] : s, c = typeof color === 'function' ? color(i) : color, e = c[3] ?? this.glow;
      this.data.push(...P[i], ...n, ...s, c[0], c[1], c[2], e, ...(uv ? uv[i] : [0, 0])); this.count++;
    }));
    return this;
  }
  grid(fn, nu, nv, color, flat) {
    const pts = [], uvs = [], tris = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pts.push(fn(i / nu, j / nv)); uvs.push([i / nu, j / nv]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; tris.push([a, b, d], [a, d, c]); }
    return this.add(pts, tris, typeof color === 'function' ? (i) => color(...uvs[i]) : color, flat);
  }
  ball(x, y, z, rx, ry, rz, color, nu = 16, nv = 10) { return this.grid((u, v) => { const a = u * 6.28318, b = v * Math.PI, s = Math.sin(b); return [x + rx * s * Math.cos(a), y + ry * Math.cos(b), z + rz * s * Math.sin(a)]; }, nu, nv, color); }
  // profile: [radius, y] pairs, spun around the y axis
  lathe(profile, color, nu = 20, wave) {
    const n = profile.length - 1;
    return this.grid((u, v) => { const [r, y] = profile[Math.round(v * n)], a = u * 6.28318, w = wave ? wave(a, v) : 1; return [Math.cos(a) * r * w, y, Math.sin(a) * r * w]; }, nu, n, color);
  }
  cyl(x, y, z, r, h, color, r2 = r, nu = 12) {
    return this.with(M4.move(x, y, z), (g) => {
      const pts = [], tris = [];
      for (let i = 0; i < nu; i++) { const a = i / nu * 6.28318; pts.push([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r2, h, Math.sin(a) * r2]); }
      const b = pts.length; pts.push([0, 0, 0], [0, h, 0]);
      for (let i = 0; i < nu; i++) { const a = i * 2, c = (i + 1) % nu * 2; tris.push([a, c, c + 1], [a, c + 1, a + 1], [b, c, a], [b + 1, a + 1, c + 1]); }
      g.add(pts, tris, color, nu < 7);
    });
  }
  box(x, y, z, w, h, d, color) {
    const X = w / 2, Z = d / 2, p = [[-X, 0, -Z], [X, 0, -Z], [X, h, -Z], [-X, h, -Z], [-X, 0, Z], [X, 0, Z], [X, h, Z], [-X, h, Z]].map((q) => [q[0] + x, q[1] + y, q[2] + z]);
    return this.add(p, [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [3, 7, 6], [3, 6, 2], [1, 2, 6], [1, 6, 5], [0, 4, 7], [0, 7, 3]], color, true);
  }
  tube(path, radius, color, nv = 24, nu = 8) {
    const rad = typeof radius === 'function' ? radius : () => radius, e = 0.004;
    return this.grid((u, v) => {
      const p = path(v), t = V.norm(V.sub(path(Math.min(1, v + e)), path(Math.max(0, v - e)))), up = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      const s = V.norm(V.cross(t, up)), n = V.cross(s, t), a = u * 6.28318, r = Math.max(0.0005, rad(v) * (v === 0 || v === 1 ? 0.55 : 1));
      return V.add(p, V.add(V.mul(s, Math.cos(a) * r), V.mul(n, Math.sin(a) * r)));
    }, nu, nv, color);
  }
  panel(w, h, z, flip, tint = [1, 1, 1]) { const x = w / 2; return this.add([[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]], [[0, 1, 2], [0, 2, 3]], tint, true, flip ? [[1, 1], [0, 1], [0, 0], [1, 0]] : [[0, 1], [1, 1], [1, 0], [0, 0]]); }
}

const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 m;layout(location=3)in vec4 c;layout(location=4)in vec2 uv;
uniform mat4 VP,W;uniform vec3 eye;uniform float line;out vec3 wp,wn;out vec4 col;out vec2 tc;
void main(){vec4 q=W*vec4(p,1.);wp=q.xyz;wn=mat3(W)*n;col=c;tc=uv;
if(line>0.){float d=distance(q.xyz,eye);q.xyz+=normalize(mat3(W)*m)*line*(.45+.11*min(d,16.));}gl_Position=VP*q;}`;
const FS = `#version 300 es
precision highp float;in vec3 wp,wn;in vec4 col;in vec2 tc;uniform vec3 eye,sun,flash,tint;uniform float line,alpha,time;uniform int kind,nl;uniform vec4 L[10];uniform vec3 LC[10];uniform sampler2D tex;out vec4 o;
void main(){float dist=distance(wp,eye);vec3 haze=vec3(.80,.45,.45);
if(kind==2){float r=length(tc);o=vec4(.16,.08,.24,.42*(1.-smoothstep(.45,1.,r))*alpha);return;}
if(kind==3){vec3 d=normalize(wp-eye);float a=atan(d.x,d.z)/6.28318,h=asin(clamp(d.y,-1.,1.));vec3 s=texture(tex,vec2(a*2.,1.-clamp(h/.95,0.,.995))).rgb;s=mix(s,vec3(.36,.31,.58),smoothstep(.75,1.25,h));if(h<0.)s=vec3(.84,.5,.42);o=vec4(s+flash*.35,1.);return;}
if(line>0.){o=vec4(mix(vec3(.17,.09,.19),haze,smoothstep(14.,60.,dist)*.6),alpha);return;}
vec3 N=normalize(wn);vec3 b=col.rgb;if(kind==1||kind==4)b*=texture(tex,tc).rgb;
float k=dot(N,sun);vec3 c;
if(kind==1)c=b*vec3(1.02,.98,1.);
else c=b*mix(vec3(.60,.50,.74),vec3(1.02,.91,.86),smoothstep(-.06,.05,k))+b*.07*smoothstep(.62,.68,k);
for(int i=0;i<nl;i++){vec3 d=L[i].xyz-wp;float r=length(d);float a=clamp(1.-r/L[i].w,0.,1.);a*=a;a*=.35+.65*smoothstep(-.15,.35,dot(N,d/max(r,.01)));c+=b*LC[i]*a*.62;}
c+=b*flash*(.35+.4*max(N.y,0.));c=mix(c,b*1.12+vec3(.04,.01,0.),col.a);c+=tint;
o=vec4(mix(c,haze,smoothstep(16.,70.,dist)*.55),alpha);}`;
const PVS = `#version 300 es
layout(location=0)in vec4 d;layout(location=1)in vec2 s;uniform mat4 VP;uniform vec3 at,c1,c2;uniform float t,px;out vec4 col;
void main(){float inner=step(.5,s.y),u=max(0.,t-d.w*(.03+.13*min(1.,t*3.)));float reach=mix(7.2,3.9,inner)*(.86+.2*s.x);
vec3 q=at+d.xyz*reach*(1.-exp(-4.2*u))-vec3(0.,2.6*u*u,0.);gl_Position=VP*vec4(q,1.);
float fade=t<.45?1.:1.-(t-.45)/.55,head=1.-d.w;float tw=.7+.3*sin(t*60.+s.x*40.);
col=vec4(mix(mix(c1,c2,inner),vec3(1.,.97,.88),pow(head,7.)*.6),fade*(.3+.7*head)*tw);
gl_PointSize=clamp(px*(.17+.24*head)/gl_Position.w,1.5,60.);}`;
const PFS = `#version 300 es
precision highp float;in vec4 col;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.35,1.,r));o=vec4(col.rgb,col.a*a);}`;

class Engine {
  constructor(canvas) {
    this.cv = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) throw new Error('no webgl');
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); });
      gl.linkProgram(p); const u = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    this.main = prog(VS, FS); this.spark = prog(PVS, PFS);
    this.white = this.texture(null);
    const d = [], G = 2.399963;
    for (let i = 0; i < 150; i++) {
      const inner = i >= 100, n = inner ? 50 : 100, k = inner ? i - 100 : i, y = 1 - (k + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = k * G, s = Math.abs(Math.sin(i * 12.9)) ;
      for (let j = 0; j < 9; j++) d.push(Math.cos(a) * r, y, Math.sin(a) * r, j / 8, s, inner ? 1 : 0);
    }
    this.sparks = d.length / 6; this.sparkVao = this.vao(d, [[0, 4], [1, 2]], 6);
  }
  vao(data, attrs, stride) {
    const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    let o = 0; for (const [i, n] of attrs) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); o += n; }
    gl.bindVertexArray(null); return v;
  }
  upload(mesh, opts = {}) { return { vao: this.vao(mesh.data, [[0, 3], [1, 3], [2, 3], [3, 4], [4, 2]], 15), count: mesh.count, kind: 0, line: 0.011, ...opts }; }
  texture(src, mirror) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    const fill = (img) => {
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mirror ? gl.MIRRORED_REPEAT : gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, mirror ? gl.CLAMP_TO_EDGE : gl.REPEAT);
      const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    };
    if (typeof src === 'string') fetch(src).then((r) => r.blob()).then((b) => createImageBitmap(b)).then(fill).catch(() => { const i = new Image(); i.onload = () => fill(i); i.src = src; }); else if (src) fill(src);
    return t;
  }
  // things: [{model, m, alpha, tint, noline}]
  render(cam, things, lights, shells, flash, time) {
    const gl = this.gl, cv = this.cv, dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0.84, 0.5, 0.42, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    const VP = this.VP = M4.mul(M4.persp(cam.fov, w / h, 0.05, 160), M4.view(cam.pos, cam.yaw, cam.pitch)), { p, u } = this.main;
    gl.useProgram(p); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.eye, cam.pos); gl.uniform3fv(u.sun, V.norm([-0.55, 0.62, 0.5])); gl.uniform3fv(u.flash, flash); gl.uniform1f(u.time, time); gl.uniform1i(u.tex, 0);
    const near = lights.map((l) => ({ ...l, d: Math.hypot(...V.sub(l.at, cam.pos)) })).sort((a, b) => a.d - b.d).slice(0, 10);
    gl.uniform1i(u.nl, near.length);
    if (near.length) { gl.uniform4fv(u.L, near.flatMap((l) => [...l.at, l.r])); gl.uniform3fv(u.LC, near.flatMap((l) => l.c)); }
    const draw = (t, line) => {
      gl.uniformMatrix4fv(u.W, false, t.m); gl.uniform1f(u.line, line); gl.uniform1i(u.kind, t.model.kind); gl.uniform1f(u.alpha, t.alpha ?? 1); gl.uniform3fv(u.tint, t.tint || [0, 0, 0]);
      gl.bindTexture(gl.TEXTURE_2D, t.model.tex || this.white); gl.bindVertexArray(t.model.vao); gl.drawArrays(gl.TRIANGLES, 0, t.model.count);
    };
    const solid = things.filter((t) => (t.alpha ?? 1) === 1 && t.model.kind !== 2), soft = things.filter((t) => (t.alpha ?? 1) < 1 || t.model.kind === 2);
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    for (const t of solid) draw(t, 0);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
    for (const t of solid) if (t.model.line) draw(t, t.model.line);
    gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const t of soft) { if (t.model.kind === 2) gl.depthMask(false); draw(t, 0); gl.depthMask(true); if (t.model.line) { gl.enable(gl.CULL_FACE); draw(t, t.model.line); gl.disable(gl.CULL_FACE); } }
    if (shells.length) {
      const s = this.spark; gl.useProgram(s.p); gl.depthMask(false); gl.bindVertexArray(this.sparkVao); gl.uniformMatrix4fv(s.u.VP, false, VP); gl.uniform1f(s.u.px, h * 1.5);
      for (const f of shells) { gl.uniform3fv(s.u.at, f.at); gl.uniform3fv(s.u.c1, f.c1); gl.uniform3fv(s.u.c2, f.c2); gl.uniform1f(s.u.t, f.t); gl.drawArrays(gl.POINTS, 0, this.sparks); }
      gl.depthMask(true);
    }
    gl.bindVertexArray(null);
  }
  screen(p) { const m = this.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (w <= 0.05) return null; const q = M4.pt(m, p); return [(q[0] / w * 0.5 + 0.5) * this.cv.clientWidth, (0.5 - q[1] / w * 0.5) * this.cv.clientHeight]; }
}
