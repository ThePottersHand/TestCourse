// A tiny painter's-algorithm rasteriser for hundreds of thousands of textured words.
// Every word is an affine quad sampling a prefiltered mip chain, so depth of field is just a
// coarser mip. cc -O3 -march=native -ffast-math -shared -fPIC raster.c -o libraster.so -lm
#include <math.h>
#include <stdint.h>
#include <string.h>
#include <stdlib.h>
#define MAXMIP 10
typedef struct { int64_t off[MAXMIP]; int32_t w[MAXMIP], h[MAXMIP]; int32_t n; float em; float ax, ay; } Tex; // em: texels per em, (ax,ay): texel of the anchor

static inline float smp(const uint8_t *t, int w, int h, float x, float y) {
  int ix = (int)floorf(x), iy = (int)floorf(y);
  if (ix < -1 || iy < -1 || ix >= w || iy >= h) return 0.f;
  float fx = x - ix, fy = y - iy;
  float a = (ix >= 0 && iy >= 0) ? t[iy * w + ix] : 0, b = (ix + 1 < w && iy >= 0) ? t[iy * w + ix + 1] : 0;
  float c = (ix >= 0 && iy + 1 < h) ? t[(iy + 1) * w + ix] : 0, d = (ix + 1 < w && iy + 1 < h) ? t[(iy + 1) * w + ix + 1] : 0;
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

// geom: n x 6 (cx, cy, ux, uy, vx, vy) screen pixels per em; col: n x 4 (r,g,b,alpha); blur px radius
void draw(int n, const int32_t *ord, const float *geom, const float *col, const float *blur, const int32_t *tid,
          const Tex *tex, const uint8_t *blob, float *buf, int W, int H) {
  for (int q = 0; q < n; q++) {
    int i = ord[q];
    const float *g = geom + 6 * i, *c = col + 4 * i;
    float al = c[3];
    if (al < 0.004f) continue;
    const Tex *T = tex + tid[i];
    float ux = g[2] / T->em, uy = g[3] / T->em, vx = -g[4] / T->em, vy = -g[5] / T->em; // px per texel; texture v runs down
    float det = ux * vy - uy * vx;
    float lu = sqrtf(ux * ux + uy * uy), lv = sqrtf(vx * vx + vy * vy);
    if (fabsf(det) < 1e-7f || lu < 1e-6f) { continue; }
    // minification: use the shorter axis blended with the longer, a compromise between shimmer and blur
    float mn = fmaxf(0.25f * (3.f * fminf(lu, lv) + fmaxf(lu, lv)), 1e-5f);
    float foot = 1.f / mn;                       // texels per pixel
    float want = foot; float bl = blur[i] * foot * 0.9f; if (bl > want) want = bl;
    float lod = log2f(fmaxf(want, 1.f));
    if (lod > T->n - 1.001f) lod = T->n - 1.001f; if (lod < 0) lod = 0;
    int l0 = (int)lod; float fl = lod - l0;
    if (fl < 0.08f) fl = 0; 
    int w0 = T->w[l0], h0 = T->h[l0], w1 = T->w[l0 + 1 < T->n ? l0 + 1 : l0], h1 = T->h[l0 + 1 < T->n ? l0 + 1 : l0];
    const uint8_t *t0 = blob + T->off[l0], *t1 = blob + T->off[l0 + 1 < T->n ? l0 + 1 : l0];
    float k0 = 1.f / (1 << l0), k1 = k0 * .5f;
    // quad corners, expanded by one coarse texel
    float pad = (float)(1 << (l0 + 1));
    float x0 = -T->ax - pad, x1 = T->w[0] - T->ax + pad, y0 = -T->ay - pad, y1 = T->h[0] - T->ay + pad;
    float px[4] = { x0 * ux + y0 * vx, x1 * ux + y0 * vx, x0 * ux + y1 * vx, x1 * ux + y1 * vx };
    float py[4] = { x0 * uy + y0 * vy, x1 * uy + y0 * vy, x0 * uy + y1 * vy, x1 * uy + y1 * vy };
    float mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    for (int k = 0; k < 4; k++) { mnx = fminf(mnx, px[k]); mxx = fmaxf(mxx, px[k]); mny = fminf(mny, py[k]); mxy = fmaxf(mxy, py[k]); }
    int ix0 = (int)floorf(fmaxf(g[0] + mnx, 0)), ix1 = (int)ceilf(fminf(g[0] + mxx, W - 1)), iy0 = (int)floorf(fmaxf(g[1] + mny, 0)), iy1 = (int)ceilf(fminf(g[1] + mxy, H - 1));
    if (ix0 > ix1 || iy0 > iy1) continue;
    float id = 1.f / det, dux = vy * id, duy = -vx * id, dvx = -uy * id, dvy = ux * id; // texel per px
    float r = c[0], gg = c[1], b = c[2], sc = al / 255.f;
    for (int y = iy0; y <= iy1; y++) {
      float dy = y + .5f - g[1];
      // clip the span analytically against the texture box
      float ub = T->ax + dy * duy, vb = T->ay + dy * dvy;   // at dx = 0
      float lo = ix0 + .5f - g[0], hi = ix1 + .5f - g[0];
      float ulo = -pad, uhi = T->w[0] + pad, vlo = -pad, vhi = T->h[0] + pad;
      if (fabsf(dux) > 1e-9f) { float a = (ulo - ub) / dux, e = (uhi - ub) / dux; if (a > e) { float s = a; a = e; e = s; } if (a > lo) lo = a; if (e < hi) hi = e; } else if (ub < ulo || ub > uhi) continue;
      if (fabsf(dvx) > 1e-9f) { float a = (vlo - vb) / dvx, e = (vhi - vb) / dvx; if (a > e) { float s = a; a = e; e = s; } if (a > lo) lo = a; if (e < hi) hi = e; } else if (vb < vlo || vb > vhi) continue;
      int xa = (int)ceilf(lo + g[0] - .5f), xb = (int)floorf(hi + g[0] - .5f);
      if (xa < ix0) xa = ix0; if (xb > ix1) xb = ix1;
      float *p = buf + 3 * (y * W + xa);
      float dx = xa + .5f - g[0];
      float u = ub + dx * dux, v = vb + dx * dvx;
      for (int x = xa; x <= xb; x++, p += 3, u += dux, v += dvx) {
        float s = smp(t0, w0, h0, u * k0 - .5f, v * k0 - .5f);
        if (fl > 0) s += (smp(t1, w1, h1, u * k1 - .5f, v * k1 - .5f) - s) * fl;
        if (s < .5f) continue;
        s *= sc;
        p[0] += (r - p[0]) * s; p[1] += (gg - p[1]) * s; p[2] += (b - p[2]) * s;
      }
    }
  }
}

// bg = day + (night - day) * M ; M given at low res (mw x mh), bilinear
void background(float *buf, const float *day, const float *night, const float *M, int mw, int mh, int W, int H) {
  for (int y = 0; y < H; y++) {
    float fy = (y + .5f) * mh / H - .5f; if (fy < 0) fy = 0; int iy = (int)fy; if (iy > mh - 2) iy = mh - 2; fy -= iy;
    for (int x = 0; x < W; x++) {
      float fx = (x + .5f) * mw / W - .5f; if (fx < 0) fx = 0; int ix = (int)fx; if (ix > mw - 2) ix = mw - 2; fx -= ix;
      const float *m = M + iy * mw + ix;
      float a = m[0] + (m[1] - m[0]) * fx, b = m[mw] + (m[mw + 1] - m[mw]) * fx, s = a + (b - a) * fy;
      int k = 3 * (y * W + x);
      for (int c = 0; c < 3; c++) buf[k + c] = day[k + c] + (night[k + c] - day[k + c]) * s;
    }
  }
}
void accum(float *acc, const float *buf, float w, int n) { for (int i = 0; i < n; i++) acc[i] += buf[i] * w; }

static void boxh(float *a, float *t, int w, int h, int r) {
  float k = 1.f / (2 * r + 1);
  for (int y = 0; y < h; y++) for (int c = 0; c < 3; c++) {
    float *s = a + 3 * y * w + c, *d = t + 3 * y * w + c, sum = 0;
    for (int x = -r; x <= r; x++) sum += s[3 * (x < 0 ? 0 : x >= w ? w - 1 : x)];
    for (int x = 0; x < w; x++) { d[3 * x] = sum * k; int p = x + r + 1, m = x - r; sum += s[3 * (p >= w ? w - 1 : p)] - s[3 * (m < 0 ? 0 : m)]; }
  }
}
static void boxv(float *a, float *t, int w, int h, int r) {
  float k = 1.f / (2 * r + 1); int n = 3 * w; float *sum = calloc(n, sizeof(float));
  for (int y = -r; y <= r; y++) { float *s = a + n * (y < 0 ? 0 : y >= h ? h - 1 : y); for (int x = 0; x < n; x++) sum[x] += s[x]; }
  for (int y = 0; y < h; y++) {
    float *d = t + n * y; for (int x = 0; x < n; x++) d[x] = sum[x] * k;
    int p = y + r + 1, m = y - r; float *sp = a + n * (p >= h ? h - 1 : p), *sm = a + n * (m < 0 ? 0 : m);
    for (int x = 0; x < n; x++) sum[x] += sp[x] - sm[x];
  }
  free(sum);
}
// finishing: glow (bright-over-local for night, amount per pixel by luminance), exposure flash, grain, to 8-bit
void finish(float *acc, uint8_t *out, int W, int H, float glow, float thresh, float flash, const float *flashc, float fade, const float *fadec, uint32_t seed, float grain) {
  int w = W / 4, h = H / 4; 
  if (glow > 0.001f) {
    float *a = malloc(12L * w * h), *t = malloc(12L * w * h);
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) for (int c = 0; c < 3; c++) {
      float s = 0; for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) s += acc[3 * ((4 * y + j) * W + 4 * x + i) + c];
      s = s / 16 - thresh; a[3 * (y * w + x) + c] = s > 0 ? s : 0;
    }
    float *wide = malloc(12L * w * h);
    int r = W / 480 + 1; for (int k = 0; k < 2; k++) { boxh(a, t, w, h, r); boxv(t, a, w, h, r); }
    memcpy(wide, a, 12L * w * h); r = W / 90; for (int k = 0; k < 3; k++) { boxh(wide, t, w, h, r); boxv(t, wide, w, h, r); }
    for (int i = 0; i < 3 * w * h; i++) a[i] = .55f * a[i] + .75f * wide[i];
    for (int y = 0; y < H; y++) {
      float fy = (y + .5f) / 4 - .5f; if (fy < 0) fy = 0; int iy = (int)fy; if (iy > h - 2) iy = h - 2; fy -= iy;
      for (int x = 0; x < W; x++) {
        float fx = (x + .5f) / 4 - .5f; if (fx < 0) fx = 0; int ix = (int)fx; if (ix > w - 2) ix = w - 2; fx -= ix;
        const float *m = a + 3 * (iy * w + ix); float *p = acc + 3 * (y * W + x);
        for (int c = 0; c < 3; c++) { float u = m[c] + (m[c + 3] - m[c]) * fx, d = m[3 * w + c] + (m[3 * w + c + 3] - m[3 * w + c]) * fx; float g = glow * (u + (d - u) * fy); p[c] = 1.f - (1.f - p[c]) * (1.f - (g > 1 ? 1 : g)); }
      }
    }
    free(a); free(t); free(wide);
  }
  uint32_t s = seed * 2654435761u + 12345u;
  for (int i = 0; i < W * H; i++) {
    s ^= s << 13; s ^= s >> 17; s ^= s << 5;
    float n = ((s & 0xffff) + (s >> 16)) * (1.f / 65536.f) - 1.f;
    for (int c = 0; c < 3; c++) {
      float v = acc[3 * i + c]; v += (flashc[c] - v) * flash; v += (fadec[c] - v) * fade; v = v * 255.f + n * grain + .5f;
      out[3 * i + c] = v < 0 ? 0 : v > 255 ? 255 : (uint8_t)v;
    }
  }
}
