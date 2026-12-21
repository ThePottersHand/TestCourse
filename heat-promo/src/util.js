import * as THREE from 'three';
// Phones and small-memory machines get half-size textures and shadow maps; set before any world is built
export const lite = { on: false };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })]; };
export const tex = (c, { srgb = true, repeat = false, aniso = 8 } = {}) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
};
// Tileable fractal value noise, 0..1
export function fbm(N, cells, oct, seed) {
  const out = new Float32Array(N * N); let amp = 1, tot = 0; const r = rng(seed);
  for (let o = 0; o < oct; o++) {
    const C = cells << o; if (C > N) break;
    const L = new Float32Array(C * C); for (let i = 0; i < L.length; i++) L[i] = r();
    for (let y = 0; y < N; y++) {
      const fy = y / N * C, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = y0 * C, b = ((y0 + 1) % C) * C;
      for (let x = 0; x < N; x++) {
        const fx = x / N * C, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % C;
        const p = L[a + x0] + (L[a + x1] - L[a + x0]) * sx, q = L[b + x0] + (L[b + x1] - L[b + x0]) * sx;
        out[y * N + x] += (p + (q - p) * sy) * amp;
      }
    }
    tot += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
let _n; // shared RGBA noise: r,g,b = independent fbm, a = fine grain
export function noiseTex() {
  if (_n) return _n; const N = 512, d = new Uint8Array(N * N * 4), f = [fbm(N, 4, 7, 1), fbm(N, 4, 7, 2), fbm(N, 8, 6, 3)], r = rng(9);
  for (let i = 0; i < N * N; i++) { for (let k = 0; k < 3; k++) d[i * 4 + k] = clamp((f[k][i] - .5) * 1.7 + .5) * 255; d[i * 4 + 3] = r() * 255; }
  _n = new THREE.DataTexture(d, N, N); _n.wrapS = _n.wrapT = THREE.RepeatWrapping; _n.magFilter = THREE.LinearFilter; _n.minFilter = THREE.LinearMipmapLinearFilter; _n.generateMipmaps = true; _n.needsUpdate = true; return _n;
}
// Paint a per-pixel canvas
export function pixels(N, fn) { const [c, g] = canvas(N), im = g.createImageData(N, N), d = im.data; for (let i = 0; i < N * N; i++) { const p = fn(i, i % N, i / N | 0); d[i * 4] = p[0]; d[i * 4 + 1] = p[1]; d[i * 4 + 2] = p[2]; d[i * 4 + 3] = p[3] ?? 255; } g.putImageData(im, 0, 0); return [c, g]; }
// The scene buffer's alpha marks pixels that travel with the cars (0) or stand still (1), for motion blur.
export const keepAlpha = m => { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.transparent = true; return m; };
export const addAlpha = m => { keepAlpha(m); m.blendDst = THREE.OneFactor; return m; };
export function patch(m, key, fn) { const prev = m.onBeforeCompile, k0 = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); fn(s); }; m.customProgramCacheKey = () => (m.userData.k = (m.userData.k0 ??= '') + key); m.userData.k0 = (m.userData.k0 ?? '') + key; m.customProgramCacheKey = () => m.userData.k0; return m; }
export const moving = m => patch(m, 'mv', s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a=0.;'); });
