// pen strokes: n segments, each (x0,y0,q0,w0, x1,y1,q1,w1) in pixels, q = 1/depth, w = width in px. Hidden ones are dropped by the z-buffer.
#include <math.h>
static int seen(float x, float y, float q, int W, int H, const float *zb, float bias) {
  int X = (int)x, Y = (int)y; if (X < 1 || Y < 1 || X >= W-1 || Y >= H-1) return 1;
  float m = 1e9f; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { float z = zb[(Y+j)*W+X+i]; if (z < m) m = z; }
  return q * (1 + bias) >= m;
}
void ink(const float *s, int n, int W, int H, const float *zb, float bias, float *cov) {
  #pragma omp parallel for schedule(static)
  for (int band = 0; band < 16; band++) { int by0 = H*band/16, by1 = H*(band+1)/16;
    for (int k = 0; k < n; k++) { const float *a = s + 8*k, *b = a + 4; float w = fmaxf(a[3], b[3]); if (w < .04f || a[2] <= 0 || b[2] <= 0) continue;
      float r = w*.5f + 1, y0 = fminf(a[1],b[1]) - r, y1 = fmaxf(a[1],b[1]) + r; if (y1 < by0 || y0 > by1) continue;
      float x0 = fminf(a[0],b[0]) - r, x1 = fmaxf(a[0],b[0]) + r; if (x1 < 0 || x0 > W || x1 - x0 > 600) continue;
      if (zb && !(seen(a[0],a[1],a[2],W,H,zb,bias) && seen(b[0],b[1],b[2],W,H,zb,bias))) continue;
      float dx = b[0]-a[0], dy = b[1]-a[1], l = dx*dx + dy*dy + 1e-9f;
      int X0 = (int)fmaxf(0,x0), X1 = (int)fminf(W-1,x1), Y0 = (int)fmaxf(by0,y0), Y1 = (int)fminf(by1-1,y1);
      for (int y = Y0; y <= Y1; y++) for (int x = X0; x <= X1; x++) { float px = x+.5f-a[0], py = y+.5f-a[1], t = (px*dx+py*dy)/l; t = t < 0 ? 0 : t > 1 ? 1 : t;
        float ex = px-t*dx, ey = py-t*dy, d = sqrtf(ex*ex+ey*ey), ww = a[3]+t*(b[3]-a[3]), c = ww*.5f + .5f - d; if (c <= 0) continue; if (c > 1) c = 1; if (ww < 1) c = fminf(c, ww);
        float *q = cov + y*W + x; if (c > *q) *q = c; } } }
}
