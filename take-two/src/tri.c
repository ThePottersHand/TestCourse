// z-buffered triangles. p: n*(x,y,invz); out: depth (1/z, 0 = empty), triangle id, barycentrics (perspective-correct)
#include <math.h>
#include <string.h>
void raster(const float *p, const int *t, int nt, int W, int H, float *zb, int *id, float *bc, int cull) {
  #pragma omp parallel for schedule(static)
  for (int band = 0; band < 16; band++) {
    int y0b = H * band / 16, y1b = H * (band + 1) / 16;
    for (int k = 0; k < nt; k++) {
      const float *a = p + 3 * t[3*k], *b = p + 3 * t[3*k+1], *c = p + 3 * t[3*k+2];
      if (a[2] <= 0 || b[2] <= 0 || c[2] <= 0) continue;
      float ymin = fminf(a[1], fminf(b[1], c[1])), ymax = fmaxf(a[1], fmaxf(b[1], c[1]));
      if (ymax < y0b || ymin > y1b) continue;
      float area = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
      if (fabsf(area) < 1e-9f || (cull && area > 0)) continue;
      float xmin = fminf(a[0], fminf(b[0], c[0])), xmax = fmaxf(a[0], fmaxf(b[0], c[0])), ia = 1.f / area;
      int x0 = (int)fmaxf(0, ceilf(xmin - .5f)), x1 = (int)fminf(W - 1, floorf(xmax - .5f));
      int y0 = (int)fmaxf(y0b, ceilf(ymin - .5f)), y1 = (int)fminf(y1b - 1, floorf(ymax - .5f));
      for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
        float px = x + .5f, py = y + .5f;
        float w0 = ((b[0]-px)*(c[1]-py) - (b[1]-py)*(c[0]-px)) * ia, w1 = ((c[0]-px)*(a[1]-py) - (c[1]-py)*(a[0]-px)) * ia, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        float q = w0*a[2] + w1*b[2] + w2*c[2]; int i = y*W + x;
        if (q > zb[i]) { zb[i] = q; id[i] = k; bc[2*i] = w0*a[2]/q; bc[2*i+1] = w1*b[2]/q; }
      }
    }
  }
}
