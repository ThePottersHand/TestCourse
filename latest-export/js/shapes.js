/* Shapes: procedural line-art library (the Aussie edition). Every drawing is a set of polylines that the morph engine can flow between. */
(function () {
  'use strict';
  const V = window.V, M = V.M, R = V.R;
  const Sh = (V.Sh = {});
  const hex = M.hex;
  Sh.C = {
    gold: hex('#ffcd00'), amber: hex('#ffa400'), green: hex('#19e37b'), lime: hex('#9dff3a'), teal: hex('#1fe0c4'), sky: hex('#45b4ff'),
    blue: hex('#2f6bff'), red: hex('#ff3b3b'), ochre: hex('#ff7a2a'), pink: hex('#ff5fa8'), purple: hex('#a46bff'), white: [1, 1, 1],
    cream: hex('#ffe9c7'), slate: hex('#9fb4c8'), hivis: hex('#ffe11a'), orange: hex('#ff8a00'), brown: hex('#c8874a'), term: hex('#39ff14'),
  };
  const C = Sh.C;

  // ------------------------------------------------------------ primitive point generators
  const seg = (n, f) => { const o = []; for (let i = 0; i <= n; i++) o.push(f(i / n)); return o; };
  Sh.line = (x0, y0, x1, y1, z0 = 0, z1 = z0) => [[x0, y0, z0], [x1, y1, z1]];
  Sh.pl = (pts, z = 0) => pts.map((p) => [p[0], p[1], p[2] == null ? z : p[2]]);
  Sh.arc = (cx, cy, r, a0, a1, n, z = 0) => seg(n || Math.max(8, Math.ceil(Math.abs(a1 - a0) * r * 40 + 6)), (t) => {
    const a = a0 + (a1 - a0) * t; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
  });
  Sh.ell = (cx, cy, rx, ry, a0 = 0, a1 = M.TAU, rotA = 0, n, z = 0) => seg(n || 48, (t) => {
    const a = a0 + (a1 - a0) * t, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rotA), s = Math.sin(rotA);
    return [cx + x * c - y * s, cy + x * s + y * c, z];
  });
  Sh.circ = (cx, cy, r, n, z = 0) => Sh.arc(cx, cy, r, 0, M.TAU, n || Math.max(16, Math.ceil(r * 90 + 10)), z).slice(0, -1);
  Sh.rrect = (cx, cy, w, h, r = 0, z = 0) => {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
    r = Math.min(r, w / 2, h / 2);
    if (r <= 0) return [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    const o = [];
    const q = (ax, ay, a0) => { for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * (Math.PI / 2); o.push([ax + Math.cos(a) * r, ay + Math.sin(a) * r, z]); } };
    q(x1 - r, y0 + r, -Math.PI / 2); q(x1 - r, y1 - r, 0); q(x0 + r, y1 - r, Math.PI / 2); q(x0 + r, y0 + r, Math.PI);
    return o;
  };
  Sh.bez = (p0, p1, p2, p3, n = 24) => seg(n, (t) => {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1], (p0[2] || 0)];
  });
  Sh.spline = (pts, n = 10, closed = false) => {
    const o = [], N = pts.length;
    const P = (i) => closed ? pts[(i + N) % N] : pts[M.clamp(i, 0, N - 1)];
    const L = closed ? N : N - 1;
    for (let i = 0; i < L; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        o.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), f(p0[2] || 0, p1[2] || 0, p2[2] || 0, p3[2] || 0)]);
      }
    }
    if (!closed) o.push([...pts[N - 1].slice(0, 2), pts[N - 1][2] || 0]);
    return o;
  };
  Sh.star = (cx, cy, r1, r2, n = 5, rot = Math.PI / 2, z = 0) => {
    const o = [];
    for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, r = i % 2 ? r2 : r1; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]); }
    return o;
  };
  Sh.helix = (a, b, r, turns, n = 300) => {
    // coil from a to b (3D), radius r
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
    const t = d.map((x) => x / L);
    let u = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let nx = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const ln = Math.hypot(...nx); nx = nx.map((x) => x / ln);
    const ny = [t[1] * nx[2] - t[2] * nx[1], t[2] * nx[0] - t[0] * nx[2], t[0] * nx[1] - t[1] * nx[0]];
    return seg(n, (s) => {
      const ang = s * turns * M.TAU, c = Math.cos(ang) * r, si = Math.sin(ang) * r;
      return [a[0] + d[0] * s + nx[0] * c + ny[0] * si, a[1] + d[1] * s + nx[1] * c + ny[1] * si, a[2] + d[2] * s + nx[2] * c + ny[2] * si];
    });
  };
  Sh.tf = (pts, o = {}) => {
    const s = o.s == null ? 1 : o.s, sx = (o.sx == null ? 1 : o.sx) * s, sy = (o.sy == null ? 1 : o.sy) * s, r = o.r || 0;
    const c = Math.cos(r), sn = Math.sin(r), x = o.x || 0, y = o.y || 0, z = o.z || 0;
    return pts.map((p) => { const px = p[0] * sx, py = p[1] * sy; return [x + px * c - py * sn, y + px * sn + py * c, (p[2] || 0) * s + z]; });
  };

  // shape builder
  Sh.make = () => {
    const strokes = [];
    const S = {
      strokes,
      add(p, c, o = {}) { strokes.push({ p, c: c || C.white, w: o.w == null ? 0.011 : o.w, closed: !!o.closed, a: o.a == null ? 1 : o.a }); return S; },
      closed(p, c, o = {}) { o.closed = true; return S.add(p, c, o); },
      merge(other, tf) { for (const s of other.strokes) strokes.push(Object.assign({}, s, { p: tf ? Sh.tf(s.p, tf) : s.p })); return S; },
    };
    return S;
  };
  Sh.xform = (shape, tf) => { const S = Sh.make(); S.merge(shape, tf); return S; };

  // ------------------------------------------------------------ outline helpers
  // closed outline around a polyline of half-width r (a cartoon limb), round caps at both ends
  Sh.limb = (pts, r, r2) => {
    const n = pts.length, L = [], Rr = [];
    const rad = (i) => (r2 == null ? r : r + (r2 - r) * (i / (n - 1)));
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = rad(i);
      L.push([pts[i][0] - dy * w, pts[i][1] + dx * w, 0]); Rr.push([pts[i][0] + dy * w, pts[i][1] - dx * w, 0]);
    }
    const e = pts[n - 1], ep = pts[n - 2], s = pts[0], sp = pts[1];
    const ae = Math.atan2(e[1] - ep[1], e[0] - ep[0]), as = Math.atan2(s[1] - sp[1], s[0] - sp[0]);
    const capE = Sh.arc(e[0], e[1], rad(n - 1), ae + Math.PI / 2, ae - Math.PI / 2, 8).slice(1, -1);
    const capS = Sh.arc(s[0], s[1], rad(0), as + Math.PI / 2, as - Math.PI / 2, 8).slice(1, -1);
    return L.concat(capE, Rr.reverse(), capS);
  };
  // straight segments clipped to an ellipse (hatching / scoring inside a round shape)
  Sh.hatchEll = (cx, cy, rx, ry, ang, gap) => {
    const out = [], c = Math.cos(ang), s = Math.sin(ang), R = Math.max(rx, ry);
    for (let d = -R; d <= R; d += gap) {
      // line: points p = (cx,cy) + d*n + t*dir, n = (-s, c), dir = (c, s); solve ((x)/rx)^2 + ((y)/ry)^2 = 1
      const nx = -s * d, ny = c * d;
      const A = (c * c) / (rx * rx) + (s * s) / (ry * ry), B = 2 * ((nx * c) / (rx * rx) + (ny * s) / (ry * ry)), Cc = (nx * nx) / (rx * rx) + (ny * ny) / (ry * ry) - 1;
      const disc = B * B - 4 * A * Cc;
      if (disc <= 0) continue;
      const t0 = (-B - Math.sqrt(disc)) / (2 * A), t1 = (-B + Math.sqrt(disc)) / (2 * A);
      out.push([[cx + nx + c * t0, cy + ny + s * t0, 0], [cx + nx + c * t1, cy + ny + s * t1, 0]]);
    }
    return out;
  };
  const PI = Math.PI, TAU = M.TAU;
  const mirror = (pts) => pts.map((p) => [-p[0], p[1], p[2] || 0]);

  // ================================================================ PEOPLE & BIRDS
  // The bloke: bucket hat, sunnies, zinc on the nose, singlet, stubbies, thongs. Front view, feet at y = -0.85.
  // o.pose: 'idle' | 'cheer' | 'shrug' | 'facepalm' | 'mow' | 'wave'; o.mood: 'grin' | 'o' | 'frown' | 'flat'
  const ARMS = {
    idle: [[0.27, -0.05], [0.3, -0.27]], cheer: [[0.36, 0.33], [0.42, 0.58]], shrug: [[0.36, -0.02], [0.5, 0.13]],
    wave: [[0.38, 0.22], [0.42, 0.48]], mow: [[0.3, -0.04], [0.2, -0.2]], hips: [[0.35, 0.0], [0.19, -0.15]],
    facepalm: [[0.33, 0.06], [0.07, 0.42]], phone: [[0.34, 0.02], [0.16, 0.36]],
  };
  Sh.bloke = (o = {}) => {
    const S = Sh.make();
    const hat = o.hat || C.gold, skin = o.skin || C.cream, sing = o.singlet || C.sky, shorts = o.shorts || C.green, thong = o.thong || C.gold, shade = o.shades || C.teal;
    const pose = o.pose || 'idle', mood = o.mood || 'grin';
    S.add(Sh.spline([[-0.15, 0.6], [-0.135, 0.74], [-0.07, 0.815], [0.07, 0.815], [0.135, 0.74], [0.15, 0.6]], 6), hat, { w: 0.014 });
    S.closed(Sh.ell(0, 0.6, 0.29, 0.055, 0, TAU, 0, 44).slice(0, -1), hat, { w: 0.014 });
    S.add(Sh.spline([[-0.146, 0.648], [0, 0.668], [0.146, 0.648]], 8), C.green, { w: 0.01 });
    S.add(Sh.spline([[0.14, 0.565], [0.152, 0.46], [0.125, 0.345], [0.055, 0.272], [0, 0.262], [-0.055, 0.272], [-0.125, 0.345], [-0.152, 0.46], [-0.14, 0.565]], 6), skin, { w: 0.012 });
    S.add(Sh.arc(0.153, 0.45, 0.034, -PI * 0.5, PI * 0.45, 10), skin, { w: 0.01 });
    S.add(Sh.arc(-0.153, 0.45, 0.034, PI * 0.55, PI * 1.5, 10), skin, { w: 0.01 });
    S.closed(Sh.rrect(-0.068, 0.485, 0.112, 0.068, 0.026), shade, { w: 0.012 });
    S.closed(Sh.rrect(0.068, 0.485, 0.112, 0.068, 0.026), shade, { w: 0.012 });
    S.add([[-0.012, 0.5, 0], [0.012, 0.5, 0]], shade, { w: 0.01 });
    S.add([[0.124, 0.5, 0], [0.15, 0.495, 0]], shade, { w: 0.008 });
    S.add([[-0.124, 0.5, 0], [-0.15, 0.495, 0]], shade, { w: 0.008 });
    S.add(Sh.spline([[0.0, 0.455], [0.016, 0.418], [-0.006, 0.402]], 5), C.white, { w: 0.017 });
    if (mood === 'o') S.closed(Sh.ell(0, 0.335, 0.03, 0.038, 0, TAU, 0, 16).slice(0, -1), skin, { w: 0.011 });
    else if (mood === 'frown') S.add(Sh.arc(0, 0.3, 0.055, PI * 0.2, PI * 0.8, 10), skin, { w: 0.011 });
    else if (mood === 'flat') S.add([[-0.045, 0.34, 0], [0.045, 0.34, 0]], skin, { w: 0.011 });
    else S.add(Sh.arc(0, 0.385, 0.065, -PI * 0.82, -PI * 0.18, 12), skin, { w: 0.012 });
    S.add([[-0.05, 0.28, 0], [-0.056, 0.212, 0]], skin, { w: 0.01 });
    S.add([[0.05, 0.28, 0], [0.056, 0.212, 0]], skin, { w: 0.01 });
    // shoulders, singlet
    S.add([[-0.1, 0.212, 0], [-0.205, 0.175, 0]], skin, { w: 0.011 });
    S.add([[0.1, 0.212, 0], [0.205, 0.175, 0]], skin, { w: 0.011 });
    S.closed(Sh.spline([[-0.1, 0.212], [-0.125, 0.12], [-0.188, 0.04], [-0.192, -0.2], [0, -0.21], [0.192, -0.2], [0.188, 0.04], [0.125, 0.12], [0.1, 0.212], [0.055, 0.14], [0, 0.118], [-0.055, 0.14]], 4, true), sing, { w: 0.013 });
    // stubbies
    S.closed(Sh.pl([[-0.192, -0.2], [-0.215, -0.465], [-0.03, -0.465], [0, -0.3], [0.03, -0.465], [0.215, -0.465], [0.192, -0.2]]), shorts, { w: 0.013 });
    S.add([[-0.05, -0.23, 0], [0.05, -0.23, 0]], shorts, { w: 0.008 });
    // legs + thongs
    for (const sx of [-1, 1]) {
      S.closed(Sh.limb([[0.12 * sx, -0.47], [0.125 * sx, -0.64], [0.13 * sx, -0.795]], 0.038, 0.032), skin, { w: 0.011 });
      S.closed(Sh.rrect(0.14 * sx, -0.835, 0.13, 0.036, 0.016), thong, { w: 0.012 });
      S.add(Sh.pl([[0.1 * sx, -0.818], [0.14 * sx, -0.79], [0.18 * sx, -0.818]]), thong, { w: 0.008 });
    }
    // arms (right arm uses ARMS[pose]; the left mirrors it unless the pose is one-handed)
    const ar = o.armR || ARMS[pose] || ARMS.idle;
    const al = o.armL || (pose === 'facepalm' || pose === 'phone' || pose === 'wave' ? ARMS.idle : ar).map((p) => [-p[0], p[1]]);
    for (const [sx, arm] of [[1, ar], [-1, al]]) {
      const sh = [0.2 * sx, 0.15];
      S.closed(Sh.limb([sh, arm[0], arm[1]], 0.037, 0.03), skin, { w: 0.011 });
      S.closed(Sh.circ(arm[1][0], arm[1][1], 0.045, 14), skin, { w: 0.011 });
    }
    return S;
  };
  // head and shoulders (ID photos, clones, the crowd)
  Sh.blokeBust = (o = {}) => {
    const S = Sh.make(), B = Sh.bloke(o);
    for (const s of B.strokes) {
      let maxY = -9, minY = 9;
      for (const p of s.p) { maxY = Math.max(maxY, p[1]); minY = Math.min(minY, p[1]); }
      if (minY > 0.1) S.strokes.push(s);
    }
    S.add(Sh.spline([[-0.3, -0.05], [-0.25, 0.12], [-0.1, 0.2]], 6), o.singlet || C.sky, { w: 0.013 });
    S.add(Sh.spline([[0.3, -0.05], [0.25, 0.12], [0.1, 0.2]], 6), o.singlet || C.sky, { w: 0.013 });
    S.add(Sh.spline([[-0.1, 0.2], [0, 0.11], [0.1, 0.2]], 6), o.singlet || C.sky, { w: 0.013 });
    return S;
  };

  // The bin chicken (Australian white ibis), side view facing left. Feet at y = -0.58.
  // o: hood, vest (hi-vis), hardhat, headphones, peck (neck angle), walk (stride phase), wingUp
  Sh.ibis = (o = {}) => {
    const S = Sh.make();
    const W = o.col || C.white, K = o.dark || C.slate;
    const body = Sh.spline([[0.34, 0.06], [0.18, 0.2], [-0.04, 0.22], [-0.19, 0.12], [-0.22, -0.02], [-0.11, -0.13], [0.14, -0.15], [0.36, -0.08], [0.52, -0.06]], 5, true);
    S.closed(body, W, { w: 0.013 });
    S.add(Sh.spline([[-0.1, 0.09], [0.14, 0.12], [0.43, -0.03]], 8), W, { w: 0.009 });
    for (let i = 0; i < 4; i++) S.add(Sh.spline([[0.38 + i * 0.02, -0.03 - i * 0.012], [0.5 + i * 0.03, -0.12 - i * 0.02], [0.6 + i * 0.03, -0.22 - i * 0.02]], 5), K, { w: 0.01 });
    // neck + head + beak, rotated about the base of the neck by o.peck
    const base = [-0.18, 0.07], pk = o.peck || 0, c = Math.cos(pk), sn = Math.sin(pk);
    const R = (pts) => pts.map((p) => { const x = p[0] - base[0], y = p[1] - base[1]; return [base[0] + x * c - y * sn, base[1] + x * sn + y * c, 0]; });
    S.add(R(Sh.spline([[-0.22, 0.02], [-0.3, 0.18], [-0.29, 0.33], [-0.31, 0.41]], 6)), K, { w: 0.011 });
    S.add(R(Sh.spline([[-0.13, 0.15], [-0.22, 0.25], [-0.22, 0.38], [-0.245, 0.45]], 6)), K, { w: 0.011 });
    S.closed(R(Sh.circ(-0.29, 0.45, 0.062, 18)), K, { w: 0.012 });
    S.closed(R(Sh.circ(-0.305, 0.465, 0.012, 8)), C.red, { w: 0.008 });
    S.closed(R(Sh.spline([[-0.335, 0.475], [-0.5, 0.43], [-0.62, 0.28], [-0.69, 0.09], [-0.66, 0.085], [-0.58, 0.24], [-0.48, 0.36], [-0.34, 0.415]], 5, true)), K, { w: 0.011 });
    if (o.hood) {
      S.add(R(Sh.spline([[-0.36, 0.5], [-0.33, 0.57], [-0.25, 0.58], [-0.19, 0.5], [-0.17, 0.36], [-0.12, 0.22], [-0.04, 0.17]], 6)), o.hoodCol || C.term, { w: 0.016 });
      S.add(R(Sh.spline([[-0.36, 0.5], [-0.37, 0.42], [-0.33, 0.36]], 4)), o.hoodCol || C.term, { w: 0.014 });
    }
    if (o.hardhat) {
      S.closed(R(Sh.pl([...Sh.arc(-0.28, 0.48, 0.085, 0, PI, 12), [-0.4, 0.48], [-0.4, 0.465], [-0.16, 0.465], [-0.16, 0.48]])), C.hivis, { w: 0.012 });
    }
    if (o.headphones) {
      S.add(R(Sh.arc(-0.29, 0.46, 0.085, 0.1, PI - 0.1, 14)), C.pink, { w: 0.012 });
      S.closed(R(Sh.rrect(-0.29, 0.43, 0.045, 0.07, 0.02)), C.pink, { w: 0.012 });
    }
    if (o.vest) {
      S.closed(Sh.spline([[-0.17, 0.13], [0.0, 0.2], [0.16, 0.16], [0.2, -0.02], [0.12, -0.14], [-0.1, -0.12], [-0.2, -0.01]], 4, true), C.orange, { w: 0.014 });
      S.add(Sh.pl([[-0.14, 0.06], [-0.02, -0.03], [0.14, 0.05]]), C.hivis, { w: 0.012 });
      S.add(Sh.pl([[-0.12, -0.04], [-0.02, -0.11], [0.12, -0.05]]), C.hivis, { w: 0.012 });
    }
    // legs (backward knees), stride by o.walk
    const st = o.walk == null ? 0 : Math.sin(o.walk);
    const leg = (hx, ph) => {
      const sw = st * ph * 0.08;
      const knee = [hx + 0.03 + sw * 0.5, -0.33], foot = [hx - 0.02 + sw, -0.56 + Math.max(0, st * ph) * 0.05];
      S.add(Sh.pl([[hx, -0.12], knee, foot]), K, { w: 0.01 });
      S.add(Sh.pl([[foot[0] - 0.09, foot[1] - 0.015], foot, [foot[0] + 0.05, foot[1] - 0.01]]), K, { w: 0.009 });
    };
    leg(0.0, 1); leg(0.09, -1);
    return S;
  };
  // a man in a suit at a lectern (the spokesperson), and the lectern with microphones
  Sh.lectern = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.pl([[-0.42, 0.05], [0.42, 0.05], [0.34, -0.8], [-0.34, -0.8]]), c, { w: 0.013 });
    S.add([[-0.48, 0.05, 0], [0.48, 0.05, 0]], c, { w: 0.016 });
    S.closed(Sh.circ(0, -0.25, 0.14, 28), o.seal || C.gold, { w: 0.011 });
    S.closed(Sh.star(0, -0.25, 0.09, 0.04, 7), o.seal || C.gold, { w: 0.008 });
    for (const sx of [-1, 1]) {
      S.add(Sh.spline([[0.08 * sx, 0.05], [0.12 * sx, 0.2], [0.07 * sx, 0.32]], 8), C.slate, { w: 0.008 });
      S.closed(Sh.rrect(0.065 * sx, 0.36, 0.05, 0.09, 0.022), C.slate, { w: 0.01 });
    }
    return S;
  };

  // ================================================================ GROCERIES (verse 1)
  Sh.chook = () => {
    const S = Sh.make();
    S.closed(Sh.ell(0, -0.42, 0.85, 0.16, 0, TAU, 0, 60).slice(0, -1), C.white, { w: 0.012 });
    S.closed(Sh.spline([[-0.55, -0.32], [-0.6, -0.05], [-0.42, 0.2], [-0.1, 0.3], [0.25, 0.26], [0.5, 0.08], [0.56, -0.18], [0.4, -0.36], [0, -0.4], [-0.4, -0.38]], 5, true), C.amber, { w: 0.014 });
    S.add(Sh.spline([[-0.3, 0.12], [0.0, 0.2], [0.3, 0.12]], 8), C.amber, { w: 0.008 });
    for (const sx of [-1, 1]) {
      S.closed(Sh.spline([[0.38 * sx, -0.1], [0.55 * sx, 0.15], [0.72 * sx, 0.3], [0.82 * sx, 0.28], [0.75 * sx, 0.18], [0.6 * sx, 0.0], [0.5 * sx, -0.2]], 4, true), C.amber, { w: 0.013 });
      S.closed(Sh.circ(0.83 * sx, 0.34, 0.045, 12), C.cream, { w: 0.01 });
      S.closed(Sh.circ(0.88 * sx, 0.29, 0.045, 12), C.cream, { w: 0.01 });
    }
    for (let i = 0; i < 3; i++) S.add(Sh.spline([[-0.2 + i * 0.2, 0.42], [-0.16 + i * 0.2, 0.52], [-0.22 + i * 0.2, 0.62], [-0.18 + i * 0.2, 0.72]], 5), C.white, { w: 0.008, a: 0.7 });
    return S;
  };
  Sh.loaf = () => {
    const S = Sh.make();
    S.closed(Sh.spline([[-0.75, -0.4], [-0.78, 0.05], [-0.62, 0.32], [-0.2, 0.42], [0.25, 0.42], [0.62, 0.32], [0.78, 0.05], [0.75, -0.4]], 5, true), C.amber, { w: 0.014 });
    for (let i = -2; i <= 2; i++) S.add(Sh.spline([[i * 0.25 - 0.08, 0.25], [i * 0.25 + 0.05, 0.36], [i * 0.25 + 0.15, 0.3]], 5), C.brown, { w: 0.01 });
    const r = R.rng(7);
    for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 1.3, y = -0.3 + r() * 0.55; S.closed(Sh.ell(x, y, 0.022, 0.012, 0, TAU, r() * 3, 8).slice(0, -1), C.cream, { w: 0.007 }); }
    S.add([[-0.75, -0.4, 0], [0.75, -0.4, 0]], C.amber, { w: 0.012 });
    return S;
  };
  // a box with a tag (generic "private details")
  Sh.ausMapPts = () => {
    const AUS = [[113.7, -22.0], [114.2, -26.3], [114.9, -29.0], [115.7, -31.9], [115.0, -33.6], [115.1, -34.4], [117.9, -35.1], [121.9, -33.9], [124.0, -32.9], [126.0, -32.3], [129.0, -31.7], [131.2, -31.5], [134.2, -32.9], [135.9, -34.8], [137.7, -32.8], [137.9, -34.0], [137.0, -35.3], [138.5, -34.9], [138.1, -35.7], [139.6, -36.2], [140.8, -38.0], [143.5, -38.8], [144.9, -38.1], [146.3, -39.1], [147.6, -38.0], [149.9, -37.5], [150.2, -35.7], [151.2, -33.9], [152.5, -32.4], [153.6, -28.6], [153.1, -27.3], [153.0, -25.2], [151.3, -23.9], [149.2, -21.1], [146.8, -19.3], [145.8, -16.9], [145.3, -14.9], [143.5, -14.0], [142.5, -10.7], [141.6, -12.6], [141.5, -15.5], [140.8, -17.5], [139.3, -17.4], [137.7, -16.2], [135.6, -14.8], [136.8, -12.2], [135.8, -12.0], [132.6, -11.3], [131.0, -12.4], [130.0, -13.4], [129.4, -14.9], [128.1, -15.0], [126.8, -13.9], [125.0, -14.6], [124.0, -16.4], [122.2, -17.9], [121.0, -19.5], [118.6, -20.3], [116.7, -20.6], [114.6, -21.8]];
    const TAS = [[144.6, -40.7], [148.3, -40.9], [148.3, -42.2], [147.3, -43.5], [146.0, -43.6], [145.2, -42.2]];
    return { AUS, TAS };
  };
  // map projection: lon/lat -> design units (continent about 1.8 wide, centred)
  Sh.proj = (lon, lat, k = 0.046) => [(lon - 133.6) * k * 0.9, (lat + 27.2) * k, 0];
  Sh.CITIES = { Perth: [115.86, -31.95], Darwin: [130.84, -12.46], Brisbane: [153.03, -27.47], Sydney: [151.21, -33.87], Melbourne: [144.96, -37.81], Adelaide: [138.6, -34.93], Hobart: [147.33, -42.88], Cairns: [145.77, -16.92], Alice: [133.88, -23.7], Broome: [122.24, -17.96], Canberra: [149.13, -35.28], Townsville: [146.8, -19.26], Kalgoorlie: [121.47, -30.75], Newman: [119.73, -23.36], Wagga: [147.37, -35.12], 'Coober Pedy': [134.75, -29.01], Bondi: [151.27, -33.89], Mackay: [149.19, -21.14], Geraldton: [114.61, -28.77], Mildura: [142.16, -34.2], Katherine: [132.26, -14.47], Longreach: [144.25, -23.44], Albany: [117.88, -35.02], Ceduna: [133.68, -32.13] };
  Sh.ausMap = (o = {}) => {
    const S = Sh.make(), k = o.k || 0.046, col = o.col || C.gold;
    const { AUS, TAS } = Sh.ausMapPts();
    S.closed(Sh.spline(AUS.map(([lo, la]) => Sh.proj(lo, la, k)), 3, true), col, { w: o.w || 0.014 });
    S.closed(Sh.spline(TAS.map(([lo, la]) => Sh.proj(lo, la, k)), 3, true), col, { w: o.w || 0.014 });
    if (o.half) for (const seg of Sh.hatchEll(-0.35, 0.05, 0.5, 0.55, 0.8, 0.07)) S.add(seg, o.hatchCol || C.red, { w: 0.007, a: 0.8 });
    return S;
  };
  Sh.checkout = () => {
    const S = Sh.make(), c = C.white;
    S.closed(Sh.pl([[-1.15, -0.12], [0.25, -0.12], [0.42, -0.4], [-1.25, -0.4]]), c, { w: 0.013 });
    S.add(Sh.pl([[-1.25, -0.4], [-1.25, -0.5], [0.42, -0.5], [0.42, -0.4]]), c, { w: 0.011 });
    S.closed(Sh.pl([[0.42, -0.12], [0.95, -0.12], [1.0, -0.4], [0.42, -0.4]]), c, { w: 0.013 });
    S.closed(Sh.pl([[0.53, -0.2], [0.85, -0.2], [0.88, -0.33], [0.5, -0.33]]), C.red, { w: 0.011 });
    S.add([[0.55, -0.265, 0], [0.84, -0.265, 0]], C.red, { w: 0.008 });
    S.add([[0.69, -0.21, 0], [0.69, -0.32, 0]], C.red, { w: 0.008 });
    S.closed(Sh.pl([[1.0, -0.4], [1.0, -0.12], [1.55, -0.12], [1.6, -0.4]]), c, { w: 0.012 });
    S.add([[1.3, -0.12, 0], [1.3, 0.38, 0]], c, { w: 0.012 });
    S.closed(Sh.rrect(1.3, 0.55, 0.52, 0.34, 0.03), C.sky, { w: 0.013 });
    S.closed(Sh.rrect(1.3, 0.55, 0.44, 0.26, 0.02), C.sky, { w: 0.007, a: 0.6 });
    for (let i = 0; i < 4; i++) S.add([[0.3 + i * 0.02, -0.4 - 0.0, 0], [0.3 + i * 0.02, -0.5, 0]], c, { w: 0.006 });
    return S;
  };
  Sh.loyaltyCard = () => {
    const S = Sh.make();
    S.closed(Sh.rrect(0, 0, 1.3, 0.8, 0.07), C.gold, { w: 0.016 });
    S.closed(Sh.star(-0.35, 0.1, 0.2, 0.085, 5), C.gold, { w: 0.013 });
    S.add(Sh.spline([[-0.65, -0.18], [-0.2, -0.05], [0.25, -0.2], [0.65, -0.08]], 8), C.green, { w: 0.012 });
    for (let i = 0; i < 16; i++) S.add([[0.1 + i * 0.03, -0.37, 0], [0.1 + i * 0.03, -0.25 - (i % 3) * 0.015, 0]], C.white, { w: i % 2 ? 0.005 : 0.009 });
    S.add([[0.0, 0.25, 0], [0.5, 0.25, 0]], C.white, { w: 0.01 });
    S.add([[0.0, 0.14, 0], [0.38, 0.14, 0]], C.white, { w: 0.008 });
    return S;
  };
  Sh.ham = () => {
    const S = Sh.make();
    S.closed(Sh.ell(0, -0.42, 0.9, 0.16, 0, TAU, 0, 60).slice(0, -1), C.white, { w: 0.012 });
    S.closed(Sh.spline([[-0.6, -0.3], [-0.64, 0.05], [-0.45, 0.33], [-0.05, 0.43], [0.32, 0.3], [0.5, 0.06], [0.48, -0.22], [0.1, -0.36], [-0.3, -0.36]], 5, true), C.pink, { w: 0.015 });
    for (const sg of Sh.hatchEll(-0.06, 0.02, 0.42, 0.28, 0.7, 0.13)) S.add(sg, C.amber, { w: 0.008 });
    for (const sg of Sh.hatchEll(-0.06, 0.02, 0.42, 0.28, -0.7, 0.13)) S.add(sg, C.amber, { w: 0.008 });
    S.add(Sh.pl([[0.45, 0.1], [0.72, 0.25]]), C.cream, { w: 0.012 });
    S.add(Sh.pl([[0.47, 0.02], [0.75, 0.17]]), C.cream, { w: 0.012 });
    S.closed(Sh.circ(0.79, 0.23, 0.07, 14), C.cream, { w: 0.012 });
    S.add(Sh.pl([[0.6, 0.29], [0.63, 0.13], [0.65, 0.3], [0.68, 0.14], [0.7, 0.31], [0.72, 0.16]]), C.white, { w: 0.008 });
    S.add(Sh.pl([[-0.62, 0.0], [-0.1, 0.1], [0.42, 0.18]]), C.red, { w: 0.014 });
    S.closed(Sh.spline([[-0.1, 0.1], [-0.25, 0.26], [-0.32, 0.12], [-0.1, 0.1], [0.05, 0.27], [0.12, 0.12]], 4, true), C.red, { w: 0.011 });
    return S;
  };
  Sh.laptop = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.rrect(0, 0.22, 1.2, 0.76, 0.04), c, { w: 0.014 });
    S.closed(Sh.rrect(0, 0.23, 1.06, 0.62, 0.01), o.screen || C.term, { w: 0.009 });
    S.closed(Sh.pl([[-0.62, -0.17], [0.62, -0.17], [0.76, -0.3], [-0.76, -0.3]]), c, { w: 0.014 });
    S.add([[-0.12, -0.27, 0], [0.12, -0.27, 0]], c, { w: 0.008 });
    for (let i = 0; i < 3; i++) S.add([[-0.55 + i * 0.03, -0.195 - i * 0.025, 0], [0.55 - i * 0.03, -0.195 - i * 0.025, 0]], c, { w: 0.005, a: 0.6 });
    return S;
  };
  // driver-licence-style ID card with the bloke's photo (labels are drawn as text by the shots)
  Sh.idCard = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold;
    S.closed(Sh.rrect(0, 0, 1.36, 0.86, 0.06), c, { w: 0.016 });
    S.add([[-0.62, 0.27, 0], [0.62, 0.27, 0]], c, { w: 0.01 });
    S.closed(Sh.rrect(-0.4, -0.1, 0.4, 0.5, 0.02), C.white, { w: 0.011 });
    S.merge(Sh.blokeBust({ pose: 'idle' }), { s: 0.48, x: -0.4, y: -0.34 });
    for (let i = 0; i < 4; i++) S.add([[-0.1, 0.12 - i * 0.11, 0], [0.55 - (i % 2) * 0.17, 0.12 - i * 0.11, 0]], C.white, { w: 0.009, a: 0.75 });
    S.closed(Sh.rrect(0.45, -0.3, 0.15, 0.11, 0.02), C.amber, { w: 0.009 });
    return S;
  };

  // ================================================================ HOMES & EXPORTS (chorus)
  // Queenslander: a timber house up on stumps with a verandah and a tin roof
  Sh.house = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white, roof = o.roof || C.red;
    for (const x of [-0.95, -0.48, 0, 0.48, 0.95]) S.add([[x, -0.62, 0], [x, -0.34, 0]], C.brown, { w: 0.011 });
    S.add([[-1.08, -0.34, 0], [1.08, -0.34, 0]], c, { w: 0.014 });
    S.add([[-1.08, -0.08, 0], [-0.22, -0.08, 0]], c, { w: 0.011 });
    S.add([[0.22, -0.08, 0], [1.08, -0.08, 0]], c, { w: 0.011 });
    for (let i = 0; i < 12; i++) { const x = -1.02 + i * 0.07; S.add([[x, -0.34, 0], [x, -0.08, 0]], c, { w: 0.005, a: 0.7 }); S.add([[-x, -0.34, 0], [-x, -0.08, 0]], c, { w: 0.005, a: 0.7 }); }
    for (const x of [-1.08, -0.22, 0.22, 1.08]) S.add([[x, -0.34, 0], [x, 0.28, 0]], c, { w: 0.012 });
    S.closed(Sh.pl([[-1.25, 0.28], [-0.6, 0.78], [0.6, 0.78], [1.25, 0.28]]), roof, { w: 0.015 });
    for (let i = 1; i < 6; i++) { const x = -0.9 + i * 0.3; S.add([[x, 0.3, 0], [x * 0.75, 0.76, 0]], roof, { w: 0.006, a: 0.7 }); }
    S.closed(Sh.rrect(0, 0.0, 0.26, 0.5, 0.0), C.gold, { w: 0.012 });
    S.closed(Sh.circ(0.08, -0.02, 0.016, 8), C.gold, { w: 0.008 });
    for (const sx of [-1, 1]) { S.closed(Sh.rrect(0.62 * sx, 0.07, 0.3, 0.26, 0), C.sky, { w: 0.011 }); S.add([[0.62 * sx, -0.06, 0], [0.62 * sx, 0.2, 0]], C.sky, { w: 0.007 }); }
    for (let i = 0; i < 5; i++) S.add([[-0.16 - i * 0.03, -0.38 - i * 0.055, 0], [0.16 + i * 0.03, -0.38 - i * 0.055, 0]], c, { w: 0.007 });
    S.add(Sh.pl([[-0.16, -0.34], [-0.31, -0.62]]), c, { w: 0.009 });
    S.add(Sh.pl([[0.16, -0.34], [0.31, -0.62]]), c, { w: 0.009 });
    return S;
  };
  Sh.cake = () => {
    const S = Sh.make();
    S.closed(Sh.ell(0, -0.45, 0.75, 0.13, 0, TAU, 0, 50).slice(0, -1), C.white, { w: 0.012 });
    S.closed(Sh.pl([[-0.55, -0.38], [-0.55, 0.05], [0.55, 0.05], [0.55, -0.38]]), C.pink, { w: 0.014 });
    S.add(Sh.spline([[-0.55, -0.05], [-0.4, -0.12], [-0.25, -0.03], [-0.1, -0.12], [0.05, -0.03], [0.2, -0.12], [0.35, -0.03], [0.55, -0.1]], 4), C.white, { w: 0.01 });
    S.closed(Sh.ell(0, 0.05, 0.55, 0.1, 0, TAU, 0, 40).slice(0, -1), C.pink, { w: 0.012 });
    for (let i = 0; i < 4; i++) {
      const x = -0.3 + i * 0.2;
      S.add([[x, 0.1, 0], [x, 0.36, 0]], [C.sky, C.gold, C.green, C.pink][i], { w: 0.016 });
      S.closed(Sh.spline([[x, 0.38], [x - 0.04, 0.46], [x, 0.56], [x + 0.04, 0.46]], 4, true), C.amber, { w: 0.01 });
    }
    return S;
  };
  // container line art (a 20-foot box in 3D), size ~2.0 x 0.8 x 0.8
  Sh.container = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold, L = 1.0, Hh = 0.42, D = 0.42;
    const v = (x, y, z) => [x * L, y * Hh, z * D];
    const E = [[[-1, -1, 1], [1, -1, 1]], [[1, -1, 1], [1, 1, 1]], [[1, 1, 1], [-1, 1, 1]], [[-1, 1, 1], [-1, -1, 1]], [[-1, -1, -1], [1, -1, -1]], [[1, -1, -1], [1, 1, -1]], [[1, 1, -1], [-1, 1, -1]], [[-1, 1, -1], [-1, -1, -1]], [[-1, -1, 1], [-1, -1, -1]], [[1, -1, 1], [1, -1, -1]], [[1, 1, 1], [1, 1, -1]], [[-1, 1, 1], [-1, 1, -1]]];
    for (const [a, b] of E) S.add([v(...a), v(...b)], c, { w: 0.014 });
    for (let i = 1; i < 14; i++) { const x = -1 + i / 7; S.add([v(x, -0.92, 1), v(x, 0.92, 1)], c, { w: 0.006, a: 0.55 }); }
    S.add([v(1, -0.9, 1), v(1, 0.9, 1)], c, { w: 0.008 });
    return S;
  };
  Sh.crane = (o = {}) => {
    const S = Sh.make(), c = o.col || C.ochre;
    S.add(Sh.pl([[-0.7, -0.9], [-0.55, 0.55]]), c, { w: 0.016 });
    S.add(Sh.pl([[0.1, -0.9], [-0.05, 0.55]]), c, { w: 0.016 });
    S.add(Sh.pl([[-0.62, -0.2], [0.03, -0.2]]), c, { w: 0.012 });
    S.add(Sh.pl([[-0.66, -0.55], [-0.04, 0.15], [-0.6, 0.15], [0.06, -0.55]]), c, { w: 0.008, a: 0.7 });
    S.add(Sh.pl([[-1.2, 0.55], [1.7, 0.55]]), c, { w: 0.018 });
    S.add(Sh.pl([[-1.2, 0.68], [1.2, 0.68]]), c, { w: 0.012 });
    for (let i = 0; i < 10; i++) { const x = -1.2 + i * 0.24; S.add([[x, 0.55, 0], [x + 0.12, 0.68, 0], [x + 0.24, 0.55, 0]], c, { w: 0.006, a: 0.7 }); }
    S.add(Sh.pl([[-0.3, 0.68], [-0.3, 1.0], [1.7, 0.55]]), c, { w: 0.008 });
    S.closed(Sh.rrect(-0.85, 0.78, 0.35, 0.2, 0.02), c, { w: 0.011 });
    return S;
  };
  Sh.ship = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.pl([[-1.7, -0.32], [1.35, -0.32], [1.65, -0.05], [-1.82, -0.05]]), c, { w: 0.016 });
    S.add([[-1.7, -0.2, 0], [1.45, -0.2, 0]], C.red, { w: 0.01 });
    S.closed(Sh.pl([[1.0, -0.05], [1.0, 0.45], [1.32, 0.45], [1.32, -0.05]]), c, { w: 0.013 });
    for (let i = 0; i < 3; i++) S.add([[1.05, 0.08 + i * 0.12, 0], [1.27, 0.08 + i * 0.12, 0]], C.sky, { w: 0.008 });
    S.add([[1.2, 0.45, 0], [1.2, 0.62, 0]], c, { w: 0.01 });
    const cols = [C.gold, C.green, C.red, C.sky, C.ochre, C.teal];
    for (let col = 0; col < 9; col++) for (let row = 0; row < 3 - (col % 4 === 3 ? 1 : 0); row++) {
      S.closed(Sh.rrect(-1.55 + col * 0.28 + 0.14, -0.05 + row * 0.16 + 0.08, 0.26, 0.14, 0), cols[(col * 3 + row) % cols.length], { w: 0.008 });
    }
    return S;
  };
  Sh.priceTag = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold;
    S.closed(Sh.pl([[-0.6, 0.28], [0.36, 0.28], [0.64, 0], [0.36, -0.28], [-0.6, -0.28]]), c, { w: 0.016 });
    S.closed(Sh.circ(0.4, 0, 0.05, 12), c, { w: 0.01 });
    S.add(Sh.spline([[0.4, 0.05], [0.55, 0.3], [0.8, 0.45], [1.0, 0.42]], 8), C.white, { w: 0.007 });
    return S;
  };

  // ================================================================ THE POST (verse 2)
  Sh.van = (o = {}) => {
    const S = Sh.make(), c = o.col || C.red;
    S.closed(Sh.pl([[-1.0, -0.3], [-1.0, 0.45], [0.35, 0.45], [0.62, 0.12], [0.95, 0.04], [0.98, -0.3]]), c, { w: 0.016 });
    S.closed(Sh.pl([[0.4, 0.38], [0.58, 0.14], [0.4, 0.14]]), C.sky, { w: 0.01 });
    S.add([[0.35, 0.45, 0], [0.35, -0.3, 0]], c, { w: 0.009 });
    S.add([[-1.0, 0.0, 0], [0.98, 0.0, 0]], C.white, { w: 0.012 });
    for (const x of [-0.62, 0.6]) { S.closed(Sh.circ(x, -0.32, 0.17, 26), C.white, { w: 0.014 }); S.closed(Sh.circ(x, -0.32, 0.07, 12), C.white, { w: 0.008 }); }
    S.closed(Sh.rrect(0.9, -0.12, 0.08, 0.06, 0.01), C.gold, { w: 0.008 });
    return S;
  };
  Sh.cabinet = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.rrect(0, -0.1, 0.8, 1.4, 0.02), c, { w: 0.015 });
    for (let i = 1; i < 3; i++) S.add([[-0.4, 0.6 - i * 0.467, 0], [0.4, 0.6 - i * 0.467, 0]], c, { w: 0.011 });
    for (let i = 0; i < 3; i++) S.closed(Sh.rrect(0, 0.42 - i * 0.467, 0.24, 0.05, 0.02), c, { w: 0.009 });
    S.closed(Sh.pl([[-0.4, 0.6], [-0.55, 0.42], [0.25, 0.42], [0.4, 0.6]]), c, { w: 0.011 });
    for (let i = 0; i < 5; i++) S.closed(Sh.pl([[-0.38 + i * 0.13, 0.48], [-0.38 + i * 0.13, 0.72 + (i % 2) * 0.04], [-0.26 + i * 0.13, 0.72 + (i % 2) * 0.04], [-0.24 + i * 0.13, 0.48]]), C.amber, { w: 0.008 });
    return S;
  };
  Sh.folder = (o = {}) => {
    const S = Sh.make(), c = o.col || C.amber;
    S.closed(Sh.pl([[-0.4, -0.28], [-0.4, 0.26], [-0.18, 0.26], [-0.13, 0.32], [0.08, 0.32], [0.12, 0.26], [0.4, 0.26], [0.4, -0.28]]), c, { w: 0.013 });
    for (let i = 0; i < 3; i++) S.add([[-0.28, 0.1 - i * 0.1, 0], [0.28 - i * 0.06, 0.1 - i * 0.1, 0]], C.white, { w: 0.007, a: 0.7 });
    return S;
  };
  Sh.door = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.pl([[-0.5, -0.9], [-0.5, 0.85], [0.5, 0.85], [0.5, -0.9]]), c, { w: 0.016 });
    S.closed(Sh.rrect(0, -0.03, 0.86, 1.62, 0), C.slate, { w: 0.012 });
    for (let i = -6; i <= 6; i++) {
      S.add([[-0.43, -0.84 + (i + 6) * 0.135, 0], [-0.43 + 0.86, -0.84 + (i + 6) * 0.135 + 0.86, 0]].map((p) => [M.clamp(p[0], -0.43, 0.43), p[1], 0]), C.slate, { w: 0.005, a: 0.6 });
    }
    S.closed(Sh.circ(0.33, -0.05, 0.03, 10), C.gold, { w: 0.01 });
    S.add([[-0.6, -0.9, 0], [0.6, -0.9, 0]], c, { w: 0.012 });
    return S;
  };
  Sh.parcel = (o = {}) => {
    const S = Sh.make(), c = o.col || C.brown;
    S.closed(Sh.pl([[-0.5, -0.45], [0.35, -0.45], [0.35, 0.25], [-0.5, 0.25]]), c, { w: 0.015 });
    S.closed(Sh.pl([[-0.5, 0.25], [-0.25, 0.45], [0.6, 0.45], [0.35, 0.25]]), c, { w: 0.013 });
    S.closed(Sh.pl([[0.35, -0.45], [0.6, -0.25], [0.6, 0.45], [0.35, 0.25]]), c, { w: 0.013 });
    S.add([[-0.075, -0.45, 0], [-0.075, 0.25, 0], [0.18, 0.45, 0]], C.amber, { w: 0.02 });
    S.closed(Sh.rrect(-0.28, -0.15, 0.36, 0.22, 0.01), C.white, { w: 0.01 });
    for (let i = 0; i < 3; i++) S.add([[-0.42, -0.1 - i * 0.05, 0], [-0.16 - i * 0.04, -0.1 - i * 0.05, 0]], C.white, { w: 0.006 });
    return S;
  };
  // airliner, top view, nose pointing +x
  Sh.plane = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.spline([[0.62, 0], [0.55, 0.05], [0.2, 0.06], [-0.45, 0.055], [-0.6, 0.03], [-0.62, 0], [-0.6, -0.03], [-0.45, -0.055], [0.2, -0.06], [0.55, -0.05]], 4, true), c, { w: 0.014 });
    for (const s of [1, -1]) {
      S.closed(Sh.pl([[0.18, 0.05 * s], [-0.2, 0.62 * s], [-0.32, 0.62 * s], [-0.12, 0.05 * s]]), c, { w: 0.013 });
      S.closed(Sh.pl([[-0.46, 0.04 * s], [-0.6, 0.24 * s], [-0.66, 0.24 * s], [-0.58, 0.03 * s]]), c, { w: 0.011 });
      S.closed(Sh.rrect(-0.02, 0.28 * s, 0.14, 0.05, 0.02), c, { w: 0.009 });
    }
    return S;
  };
  Sh.globe = (o = {}) => {
    const S = Sh.make(), c = o.col || C.sky;
    S.closed(Sh.circ(0, 0, 0.6, 60), c, { w: 0.014 });
    for (const k of [-0.5, 0, 0.5]) S.closed(Sh.ell(0, 0, 0.6 * Math.cos(Math.asin(Math.abs(k))) * 0.999, 0.6 * 0.18, 0, TAU, 0, 40).map((p) => [p[0], p[1] + k * 0.6, 0]).slice(0, -1), c, { w: 0.007, a: 0.6 });
    for (const k of [0.35, 0.75]) S.closed(Sh.ell(0, 0, 0.6 * k, 0.6, 0, TAU, 0, 40).slice(0, -1), c, { w: 0.007, a: 0.6 });
    return S;
  };

  // ================================================================ TRAVEL (verse 3)
  Sh.passport = (o = {}) => {
    const S = Sh.make(), c = o.col || C.teal;
    S.closed(Sh.rrect(0, 0, 0.78, 1.06, 0.05), c, { w: 0.016 });
    S.add([[-0.33, -0.5, 0], [-0.33, 0.5, 0]], c, { w: 0.007, a: 0.6 });
    S.closed(Sh.circ(0.02, 0.08, 0.2, 36), C.gold, { w: 0.012 });
    S.closed(Sh.star(0.02, 0.08, 0.13, 0.06, 7), C.gold, { w: 0.01 });
    S.closed(Sh.rrect(0.02, -0.38, 0.14, 0.09, 0.02), C.gold, { w: 0.009 });
    return S;
  };
  Sh.palm = (o = {}) => {
    const S = Sh.make(), c = o.col || C.green;
    S.add(Sh.spline([[0.1, -0.9], [0.05, -0.4], [-0.05, 0.1], [-0.15, 0.45]], 10), C.brown, { w: 0.02 });
    for (let i = 0; i < 6; i++) S.add([[0.0, -0.85 + i * 0.22, 0], [0.12, -0.86 + i * 0.22, 0]].map((p) => [p[0] - i * 0.04, p[1], 0]), C.brown, { w: 0.006, a: 0.6 });
    const top = [-0.15, 0.45];
    for (let i = 0; i < 7; i++) {
      const a = -0.25 + i * (PI + 0.5) / 6, len = 0.55 + (i % 2) * 0.12;
      const tip = [top[0] + Math.cos(a) * len, top[1] + Math.sin(a) * len * 0.55 - 0.22];
      const mid = [top[0] + Math.cos(a) * len * 0.5, top[1] + Math.sin(a) * len * 0.45 + 0.08];
      S.add(Sh.spline([top, mid, tip], 8), c, { w: 0.014 });
    }
    S.closed(Sh.circ(-0.1, 0.36, 0.05, 10), C.brown, { w: 0.01 });
    S.closed(Sh.circ(-0.2, 0.37, 0.05, 10), C.brown, { w: 0.01 });
    return S;
  };
  Sh.deckchair = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.add(Sh.pl([[-0.5, -0.6], [0.2, 0.2]]), c, { w: 0.013 });
    S.add(Sh.pl([[-0.1, -0.6], [-0.45, -0.1]]), c, { w: 0.013 });
    S.add(Sh.pl([[0.35, -0.6], [0.05, 0.0]]), c, { w: 0.013 });
    S.closed(Sh.pl([[-0.45, -0.1], [0.2, 0.2], [0.32, -0.2], [-0.35, -0.38]]), C.red, { w: 0.012 });
    for (let i = 1; i < 4; i++) S.add([[-0.45 + i * 0.16, -0.1 + i * 0.075, 0], [-0.35 + i * 0.17, -0.38 + i * 0.045, 0]], C.white, { w: 0.007 });
    return S;
  };
  Sh.sun = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold;
    S.closed(Sh.circ(0, 0, 0.28, 40), c, { w: 0.016 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; S.add([[Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0], [Math.cos(a) * (0.5 + (i % 2) * 0.08), Math.sin(a) * (0.5 + (i % 2) * 0.08), 0]], c, { w: 0.013 }); }
    return S;
  };
  Sh.mower = (o = {}) => {
    const S = Sh.make(), c = o.col || C.red;
    S.closed(Sh.spline([[-0.45, -0.32], [-0.48, -0.15], [-0.3, -0.05], [0.25, -0.05], [0.45, -0.15], [0.45, -0.32]], 4, true), c, { w: 0.015 });
    S.closed(Sh.rrect(-0.05, 0.02, 0.3, 0.14, 0.04), C.slate, { w: 0.011 });
    for (const x of [-0.32, 0.32]) { S.closed(Sh.circ(x, -0.38, 0.1, 18), C.white, { w: 0.012 }); S.closed(Sh.circ(x, -0.38, 0.03, 8), C.white, { w: 0.008 }); }
    S.add(Sh.pl([[0.3, -0.08], [0.85, 0.55], [0.75, 0.6]]), C.white, { w: 0.013 });
    S.add(Sh.pl([[0.36, -0.12], [0.9, 0.5]]), C.white, { w: 0.008 });
    S.closed(Sh.spline([[0.45, -0.1], [0.8, -0.05], [0.88, 0.25], [0.6, 0.25]], 5, true), C.green, { w: 0.012 });
    return S;
  };
  Sh.eiffel = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold;
    S.add(Sh.spline([[-0.45, -0.9], [-0.22, -0.35], [-0.08, 0.3], [-0.02, 0.85]], 8), c, { w: 0.013 });
    S.add(Sh.spline([[0.45, -0.9], [0.22, -0.35], [0.08, 0.3], [0.02, 0.85]], 8), c, { w: 0.013 });
    S.add(Sh.pl([[-0.3, -0.5], [0.3, -0.5]]), c, { w: 0.012 });
    S.add(Sh.pl([[-0.14, 0.05], [0.14, 0.05]]), c, { w: 0.011 });
    S.add(Sh.arc(0, -0.9, 0.25, 0.1, PI - 0.1, 14), c, { w: 0.01 });
    for (let i = 0; i < 6; i++) { const y = -0.45 + i * 0.13, w = 0.25 - i * 0.035; S.add([[-w, y, 0], [w, y + 0.13, 0]], c, { w: 0.005, a: 0.6 }); S.add([[w, y, 0], [-w, y + 0.13, 0]], c, { w: 0.005, a: 0.6 }); }
    return S;
  };
  Sh.postcard = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.rrect(0, 0, 1.5, 0.98, 0.02), c, { w: 0.015 });
    S.add([[0.12, 0.38, 0], [0.12, -0.4, 0]], c, { w: 0.008 });
    S.closed(Sh.rrect(0.56, 0.27, 0.2, 0.24, 0.0), C.red, { w: 0.01 });
    for (let i = 0; i < 4; i++) S.add([[0.22, -0.02 - i * 0.1, 0], [0.66, -0.02 - i * 0.1, 0]], c, { w: 0.007, a: 0.7 });
    return S;
  };
  // a split-flap departures board frame (the flaps themselves are text)
  Sh.board = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold;
    S.closed(Sh.rrect(0, 0, 3.2, 1.6, 0.03), c, { w: 0.016 });
    S.add([[-1.5, 0.55, 0], [1.5, 0.55, 0]], c, { w: 0.01 });
    return S;
  };

  // ================================================================ HARBOUR (chorus 2, finale)
  Sh.harbour = (o = {}) => {
    const S = Sh.make(), c = o.col || C.sky;
    const x0 = -1.75, x1 = 0.15, yd = -0.18;
    const arch = (ht, n = 40) => { const pts = []; for (let i = 0; i <= n; i++) { const u = i / n, x = M.mix(x0, x1, u); pts.push([x, yd + 0.04 + Math.sin(u * PI) * ht, 0]); } return pts; };
    S.add(arch(0.62), c, { w: 0.016 });
    S.add(arch(0.5), c, { w: 0.012 });
    S.add([[x0 - 0.35, yd, 0], [x1 + 0.35, yd, 0]], c, { w: 0.014 });
    for (let i = 1; i < 16; i++) { const u = i / 16, x = M.mix(x0, x1, u); S.add([[x, yd, 0], [x, yd + 0.04 + Math.sin(u * PI) * 0.5, 0]], c, { w: 0.006, a: 0.7 }); }
    for (let i = 0; i < 16; i++) { const u0 = i / 16, u1 = (i + 1) / 16; S.add([[M.mix(x0, x1, u0), yd + 0.04 + Math.sin(u0 * PI) * (i % 2 ? 0.62 : 0.5), 0], [M.mix(x0, x1, u1), yd + 0.04 + Math.sin(u1 * PI) * (i % 2 ? 0.5 : 0.62), 0]], c, { w: 0.006, a: 0.6 }); }
    for (const x of [x0 - 0.05, x1 + 0.05]) S.closed(Sh.pl([[x - 0.1, yd - 0.02], [x - 0.08, yd + 0.38], [x + 0.08, yd + 0.38], [x + 0.1, yd - 0.02]]), C.white, { w: 0.012 });
    // the Opera House (sails)
    const oc = o.sails || C.white, base = -0.26;
    S.add([[0.55, base, 0], [1.75, base, 0]], oc, { w: 0.013 });
    const sail = (xb, w, ht, lean) => S.add(Sh.spline([[xb - w, base], [xb - w * 0.3 + lean * 0.3, base + ht * 0.7], [xb + lean, base + ht], [xb + w * 0.6, base + ht * 0.25], [xb + w, base]], 6), oc, { w: 0.013 });
    sail(0.78, 0.17, 0.42, 0.06); sail(0.98, 0.2, 0.55, 0.08); sail(1.2, 0.17, 0.42, 0.06); sail(1.42, 0.15, 0.36, 0.05); sail(1.6, 0.11, 0.26, 0.04);
    // city towers behind
    const r = R.rng(31);
    for (let i = 0; i < 9; i++) { const x = -1.55 + i * 0.2 + r() * 0.05, hgt = 0.35 + r() * 0.5, w = 0.07 + r() * 0.05; S.closed(Sh.pl([[x - w, yd + 0.05], [x - w, yd + hgt], [x + w, yd + hgt], [x + w, yd + 0.05]]), C.gold, { w: 0.006, a: 0.5 }); }
    return S;
  };

  // ================================================================ SUPERMARKET + POWER (verse 4)
  Sh.trolley = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.pl([[-0.6, 0.35], [0.55, 0.35], [0.42, -0.25], [-0.45, -0.25]]), c, { w: 0.015 });
    for (let i = 1; i < 7; i++) { const u = i / 7; S.add([[M.mix(-0.6, 0.55, u), 0.35, 0], [M.mix(-0.45, 0.42, u), -0.25, 0]], c, { w: 0.006, a: 0.7 }); }
    for (let i = 1; i < 3; i++) { const v = i / 3; S.add([[M.mix(-0.6, -0.45, v), M.mix(0.35, -0.25, v), 0], [M.mix(0.55, 0.42, v), M.mix(0.35, -0.25, v), 0]], c, { w: 0.006, a: 0.7 }); }
    S.add(Sh.pl([[0.55, 0.35], [0.72, 0.5], [0.85, 0.5]]), c, { w: 0.014 });
    S.add(Sh.pl([[0.42, -0.25], [0.5, -0.48], [-0.42, -0.48], [-0.45, -0.25]]), c, { w: 0.012 });
    for (const x of [-0.38, 0.42]) S.closed(Sh.circ(x, -0.56, 0.07, 14), c, { w: 0.012 });
    return S;
  };
  Sh.downArrow = (o = {}) => {
    const S = Sh.make(), c = o.col || C.red;
    S.closed(Sh.pl([[-0.18, 0.7], [0.18, 0.7], [0.18, 0.0], [0.45, 0.0], [0, -0.6], [-0.45, 0.0], [-0.18, 0.0]]), c, { w: 0.02 });
    return S;
  };
  Sh.pylon = (o = {}) => {
    const S = Sh.make(), c = o.col || C.slate;
    S.add(Sh.pl([[-0.35, -0.9], [-0.12, 0.3], [-0.06, 0.75], [0, 0.95]]), c, { w: 0.012 });
    S.add(Sh.pl([[0.35, -0.9], [0.12, 0.3], [0.06, 0.75], [0, 0.95]]), c, { w: 0.012 });
    for (let i = 0; i < 5; i++) { const y0 = -0.9 + i * 0.24, y1 = y0 + 0.24, w0 = 0.35 - i * 0.046, w1 = 0.35 - (i + 1) * 0.046; S.add([[-w0, y0, 0], [w1, y1, 0]], c, { w: 0.006 }); S.add([[w0, y0, 0], [-w1, y1, 0]], c, { w: 0.006 }); }
    for (const [y, w] of [[0.3, 0.6], [0.6, 0.45]]) { S.add([[-w, y, 0], [w, y, 0]], c, { w: 0.012 }); for (const s of [-1, 1]) S.add([[s * w, y, 0], [s * w, y - 0.1, 0]], C.white, { w: 0.008 }); }
    return S;
  };
  Sh.ghost = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    const pts = [...Sh.arc(0, 0.2, 0.42, 0, PI, 24)];
    for (let i = 0; i <= 6; i++) pts.push([-0.42 + i * 0.14, -0.55 + (i % 2 ? 0.1 : 0), 0]);
    S.closed(Sh.spline(pts.map((p) => [p[0], p[1]]), 3, true), c, { w: 0.016 });
    S.closed(Sh.ell(-0.14, 0.25, 0.06, 0.09, 0, TAU, 0, 14).slice(0, -1), c, { w: 0.012 });
    S.closed(Sh.ell(0.14, 0.25, 0.06, 0.09, 0, TAU, 0, 14).slice(0, -1), c, { w: 0.012 });
    S.closed(Sh.ell(0, 0.02, 0.08, 0.1, 0, TAU, 0, 14).slice(0, -1), c, { w: 0.012 });
    return S;
  };
  Sh.horseshoe = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold;
    const outer = Sh.arc(0, 0.05, 0.5, -0.35, PI + 0.35, 30), inner = Sh.arc(0, 0.05, 0.3, PI + 0.4, -0.4, 24);
    S.closed(outer.concat(inner), c, { w: 0.016 });
    for (let i = 0; i < 6; i++) { const a = -0.15 + (i / 5) * (PI + 0.3); S.closed(Sh.circ(Math.cos(a) * 0.4, 0.05 + Math.sin(a) * 0.4, 0.025, 8), c, { w: 0.008 }); }
    return S;
  };
  Sh.meter = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.rrect(0, 0, 0.9, 1.2, 0.06), c, { w: 0.015 });
    S.closed(Sh.circ(0, 0.12, 0.36, 50), C.sky, { w: 0.012 });
    S.closed(Sh.rrect(0, -0.4, 0.6, 0.16, 0.02), C.gold, { w: 0.011 });
    return S;
  };
  Sh.aircon = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.rrect(0, 0, 1.7, 0.45, 0.12), c, { w: 0.016 });
    S.add([[-0.75, -0.12, 0], [0.75, -0.12, 0]], c, { w: 0.01 });
    for (let i = 0; i < 6; i++) S.add([[-0.7 + i * 0.28, -0.17, 0], [-0.66 + i * 0.28, -0.21, 0]], c, { w: 0.007 });
    S.closed(Sh.circ(0.7, 0.08, 0.02, 8), C.green, { w: 0.01 });
    return S;
  };
  // pokie machine (cabinet; the reels are drawn by the shot)
  Sh.pokie = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold;
    S.closed(Sh.pl([[-0.72, -0.95], [-0.72, 0.6], [0.72, 0.6], [0.72, -0.95]]), c, { w: 0.018 });
    S.closed(Sh.pl([[-0.72, 0.6], ...Sh.arc(0, 0.6, 0.72, PI, 0, 30).slice(1, -1), [0.72, 0.6]]), C.red, { w: 0.016 });
    S.closed(Sh.rrect(0, 0.12, 1.2, 0.56, 0.03), C.white, { w: 0.014 });
    S.add([[-0.2, -0.16, 0], [-0.2, 0.4, 0]], C.white, { w: 0.008 });
    S.add([[0.2, -0.16, 0], [0.2, 0.4, 0]], C.white, { w: 0.008 });
    for (let i = 0; i < 4; i++) S.closed(Sh.rrect(-0.45 + i * 0.3, -0.38, 0.18, 0.1, 0.03), [C.green, C.gold, C.red, C.sky][i], { w: 0.011 });
    S.closed(Sh.rrect(0, -0.75, 0.9, 0.22, 0.05), c, { w: 0.012 });
    S.add([[0.72, 0.0, 0], [0.86, 0.0, 0], [0.86, 0.5, 0]], C.white, { w: 0.014 });
    S.closed(Sh.circ(0.86, 0.58, 0.07, 14), C.red, { w: 0.013 });
    return S;
  };

  // ================================================================ VERSE 5
  Sh.tpRoll = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.ell(0, 0.35, 0.36, 0.11, 0, TAU, 0, 40).slice(0, -1), c, { w: 0.015 });
    S.closed(Sh.ell(0, 0.35, 0.11, 0.035, 0, TAU, 0, 20).slice(0, -1), C.brown, { w: 0.011 });
    S.add([[-0.36, 0.35, 0], [-0.36, -0.35, 0]], c, { w: 0.015 });
    S.add([[0.36, 0.35, 0], [0.36, -0.35, 0]], c, { w: 0.015 });
    S.add(Sh.ell(0, -0.35, 0.36, 0.11, PI, TAU, 0, 24), c, { w: 0.015 });
    if (o.sheet !== false) {
      S.closed(Sh.pl([[-0.3, -0.38], [-0.3, -0.95], [0.3, -0.95], [0.3, -0.38]]), c, { w: 0.012 });
      for (let i = 1; i < 4; i++) S.add([[-0.28, -0.38 - i * 0.14, 0], [0.28, -0.38 - i * 0.14, 0]], c, { w: 0.005, a: 0.5 });
    }
    return S;
  };
  Sh.kangaroo = (o = {}) => {
    const S = Sh.make(), c = o.col || C.ochre;
    S.closed(Sh.spline([[-0.9, -0.58], [-0.6, -0.45], [-0.35, -0.25], [-0.2, 0.0], [-0.05, 0.22], [0.12, 0.36], [0.2, 0.48], [0.2, 0.62], [0.16, 0.8], [0.25, 0.66], [0.32, 0.64], [0.48, 0.54], [0.5, 0.5], [0.4, 0.46], [0.3, 0.4], [0.28, 0.22], [0.36, 0.14], [0.38, 0.06], [0.3, 0.1], [0.24, 0.05], [0.22, -0.2], [0.18, -0.38], [0.1, -0.56], [0.45, -0.6], [0.46, -0.65], [-0.1, -0.65], [-0.12, -0.55], [-0.08, -0.4], [-0.25, -0.38], [-0.6, -0.52], [-0.92, -0.61]], 4, true), c, { w: 0.016 });
    S.closed(Sh.circ(0.36, 0.565, 0.018, 8), c, { w: 0.01 });
    return S;
  };
  Sh.minePit = (o = {}) => {
    const S = Sh.make(), c = o.col || C.ochre;
    for (let i = 0; i < 6; i++) S.closed(Sh.ell(0, -0.05 - i * 0.06, 1.45 - i * 0.22, 0.5 - i * 0.075, 0, TAU, 0, 60).slice(0, -1), c, { w: i ? 0.009 : 0.015, a: 1 - i * 0.08 });
    S.add(Sh.spline([[1.3, -0.15], [0.6, -0.45], [-0.5, -0.38], [-0.9, -0.15], [-0.3, -0.12], [0.3, -0.25]], 8), C.gold, { w: 0.008 });
    S.closed(Sh.rrect(0.15, -0.36, 0.14, 0.07, 0.01), C.gold, { w: 0.008 });
    return S;
  };
  Sh.padlock = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold, op = o.open || 0;
    S.closed(Sh.rrect(0, -0.2, 0.7, 0.56, 0.06), c, { w: 0.017 });
    const lift = op * 0.18;
    S.add([[-0.2, 0.08 + lift * (1 - op * 0.0), 0], ...Sh.arc(0, 0.3 + lift, 0.2, PI, 0, 20).slice(1, -1), [0.2, 0.08 + lift + (op > 0 ? 0.0 : 0), 0]], c, { w: 0.018 });
    S.closed(Sh.circ(0, -0.15, 0.06, 12), c, { w: 0.011 });
    S.add([[0, -0.2, 0], [0, -0.32, 0]], c, { w: 0.014 });
    return S;
  };
  Sh.check = (o = {}) => { const S = Sh.make(); S.add(Sh.pl([[-0.3, 0.0], [-0.08, -0.25], [0.35, 0.3]]), o.col || C.green, { w: o.w || 0.03 }); return S; };

  // ================================================================ CHRISTMAS (chorus 3)
  Sh.letterbox = (o = {}) => {
    const S = Sh.make(), c = o.col || C.red;
    S.closed(Sh.pl([[-0.35, -0.1], [-0.35, 0.3], ...Sh.arc(0, 0.3, 0.35, PI, 0, 20).slice(1, -1), [0.35, 0.3], [0.35, -0.1]]), c, { w: 0.016 });
    S.closed(Sh.rrect(0, 0.32, 0.4, 0.06, 0.02), C.white, { w: 0.01 });
    S.add([[0, -0.1, 0], [0, -0.9, 0]], C.brown, { w: 0.03 });
    S.add(Sh.pl([[0.35, 0.1], [0.5, 0.1], [0.5, 0.45], [0.38, 0.45], [0.38, 0.32]]), C.gold, { w: 0.011 });
    return S;
  };
  Sh.envelope = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.rrect(0, 0, 0.9, 0.56, 0.02), c, { w: 0.015 });
    S.add(Sh.pl([[-0.45, 0.28], [0, -0.05], [0.45, 0.28]]), c, { w: 0.012 });
    return S;
  };
  Sh.bell = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold;
    S.closed(Sh.spline([[-0.36, -0.2], [-0.3, -0.1], [-0.26, 0.15], [-0.14, 0.32], [0, 0.36], [0.14, 0.32], [0.26, 0.15], [0.3, -0.1], [0.36, -0.2]], 5, true), c, { w: 0.016 });
    S.add([[-0.36, -0.2, 0], [0.36, -0.2, 0]], c, { w: 0.016 });
    S.closed(Sh.circ(0, -0.28, 0.06, 12), c, { w: 0.012 });
    S.closed(Sh.circ(0, 0.4, 0.04, 10), c, { w: 0.01 });
    return S;
  };
  Sh.xmasTree = (o = {}) => {
    const S = Sh.make(), c = o.col || C.green;
    const tiers = [[0.75, -0.45, 0.62], [0.55, -0.05, 0.48], [0.36, 0.32, 0.38]];
    for (const [w, y, h] of tiers) S.closed(Sh.pl([[-w, y], [0, y + h], [w, y]]), c, { w: 0.016 });
    S.closed(Sh.rrect(0, -0.6, 0.18, 0.3, 0), C.brown, { w: 0.013 });
    S.closed(Sh.star(0, 0.78, 0.14, 0.06, 5), C.gold, { w: 0.013 });
    return S;
  };
  Sh.certificate = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold;
    S.closed(Sh.rrect(0, 0, 1.7, 1.12, 0.0), c, { w: 0.016 });
    S.closed(Sh.rrect(0, 0, 1.56, 0.98, 0.0), c, { w: 0.007, a: 0.7 });
    S.closed(Sh.star(0.55, -0.3, 0.17, 0.12, 14), C.red, { w: 0.012 });
    S.add(Sh.pl([[0.5, -0.42], [0.45, -0.62], [0.52, -0.57], [0.56, -0.64], [0.58, -0.43]]), C.red, { w: 0.01 });
    return S;
  };
  Sh.hourglass = (o = {}) => {
    const S = Sh.make(), c = o.col || C.gold;
    S.add([[-0.35, 0.6, 0], [0.35, 0.6, 0]], C.brown, { w: 0.02 });
    S.add([[-0.35, -0.6, 0], [0.35, -0.6, 0]], C.brown, { w: 0.02 });
    S.closed(Sh.spline([[-0.27, 0.58], [-0.22, 0.3], [-0.04, 0.03], [-0.22, -0.3], [-0.27, -0.58], [0.27, -0.58], [0.22, -0.3], [0.04, 0.03], [0.22, 0.3], [0.27, 0.58]], 4, true), c, { w: 0.014 });
    return S;
  };
  Sh.email = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    S.closed(Sh.rrect(0, 0, 1.9, 1.2, 0.04), c, { w: 0.015 });
    S.add([[-0.95, 0.42, 0], [0.95, 0.42, 0]], c, { w: 0.01 });
    return S;
  };
  Sh.heart = (o = {}) => {
    const S = Sh.make();
    S.closed(Sh.spline([[0, -0.4], [-0.38, -0.05], [-0.42, 0.2], [-0.22, 0.36], [0, 0.22], [0.22, 0.36], [0.42, 0.2], [0.38, -0.05]], 6, true), o.col || C.pink, { w: 0.018 });
    return S;
  };

  // ================================================================ THE LAND (finale)
  Sh.gumTree = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white, lc = o.leaf || C.green;
    S.add(Sh.spline([[-0.05, -0.9], [0.0, -0.4], [-0.1, 0.0], [-0.35, 0.35], [-0.5, 0.55]], 8), c, { w: 0.018 });
    S.add(Sh.spline([[0.08, -0.9], [0.1, -0.4], [0.05, -0.05], [0.25, 0.3], [0.45, 0.5]], 8), c, { w: 0.018 });
    S.add(Sh.spline([[-0.1, 0.0], [0.05, 0.25], [0.05, 0.62]], 8), c, { w: 0.012 });
    for (const [x, y, rx, ry] of [[-0.55, 0.58, 0.3, 0.16], [0.45, 0.55, 0.32, 0.15], [0.05, 0.75, 0.3, 0.17], [-0.25, 0.4, 0.2, 0.1], [0.3, 0.32, 0.18, 0.09]]) {
      S.closed(Sh.spline([[x - rx, y], [x - rx * 0.5, y + ry], [x + rx * 0.4, y + ry * 0.9], [x + rx, y + ry * 0.1], [x + rx * 0.6, y - ry * 0.8], [x - rx * 0.6, y - ry * 0.6]], 4, true), lc, { w: 0.012 });
    }
    return S;
  };
  Sh.flag = (o = {}) => {
    const S = Sh.make();
    S.add([[0, -0.9, 0], [0, 0.6, 0]], C.white, { w: 0.014 });
    S.closed(Sh.pl([[0, 0.6], [0.55, 0.6], [0.55, 0.38], [0, 0.38]]), C.red, { w: 0.014 });
    S.closed(Sh.pl([[0, 0.38], [0.55, 0.38], [0.55, 0.16], [0, 0.16]]), C.gold, { w: 0.014 });
    return S;
  };
  Sh.wave = (o = {}) => {
    const S = Sh.make(), c = o.col || C.sky;
    S.add(Sh.spline([[-1.6, -0.5], [-0.9, -0.42], [-0.3, -0.1], [0.05, 0.3], [0.0, 0.45], [-0.18, 0.4], [-0.15, 0.25]], 8), c, { w: 0.018 });
    S.add(Sh.spline([[0.05, 0.3], [0.5, 0.0], [1.0, -0.35], [1.6, -0.45]], 8), c, { w: 0.016 });
    for (let i = 0; i < 3; i++) S.add(Sh.spline([[-1.6, -0.62 - i * 0.1], [-0.5, -0.58 - i * 0.1], [0.5, -0.6 - i * 0.1], [1.6, -0.56 - i * 0.1]], 8), c, { w: 0.009, a: 0.7 });
    return S;
  };
  Sh.southernCross = (o = {}) => {
    const S = Sh.make(), c = o.col || C.white;
    for (const [x, y, r] of [[0, 0.62, 0.09], [0, -0.62, 0.1], [-0.42, 0.06, 0.08], [0.34, 0.16, 0.075], [0.13, -0.16, 0.045]]) S.closed(Sh.star(x, y, r, r * 0.42, 7), c, { w: 0.012 });
    return S;
  };
  Sh.sign = (o = {}) => {
    // a yellow diamond road sign on a post (kangaroo crossing)
    const S = Sh.make(), c = o.col || C.gold;
    S.closed(Sh.pl([[0, 0.95], [0.55, 0.4], [0, -0.15], [-0.55, 0.4]]), c, { w: 0.018 });
    S.add([[0, -0.15, 0], [0, -0.95, 0]], C.slate, { w: 0.02 });
    S.merge(Sh.kangaroo({ col: c }), { s: 0.42, x: -0.02, y: 0.4 });
    return S;
  };

  // registry for morph chains / carousels
  Sh.all = () => ({
    bloke: Sh.bloke(), cheer: Sh.bloke({ pose: 'cheer' }), shrug: Sh.bloke({ pose: 'shrug', mood: 'flat' }), facepalm: Sh.bloke({ pose: 'facepalm', mood: 'frown' }),
    bust: Sh.blokeBust(), ibis: Sh.ibis(), hacker: Sh.ibis({ hood: true }), expert: Sh.ibis({ vest: true, hardhat: true }),
    chook: Sh.chook(), loaf: Sh.loaf(), map: Sh.ausMap(), mapHalf: Sh.ausMap({ half: true }), checkout: Sh.checkout(), card: Sh.loyaltyCard(), ham: Sh.ham(),
    laptop: Sh.laptop(), id: Sh.idCard(), house: Sh.house(), cake: Sh.cake(), container: Sh.container(), crane: Sh.crane(), ship: Sh.ship(), tag: Sh.priceTag(),
    van: Sh.van(), cabinet: Sh.cabinet(), folder: Sh.folder(), door: Sh.door(), parcel: Sh.parcel(), plane: Sh.plane(), globe: Sh.globe(),
    passport: Sh.passport(), palm: Sh.palm(), deckchair: Sh.deckchair(), sun: Sh.sun(), mower: Sh.mower(), eiffel: Sh.eiffel(), postcard: Sh.postcard(),
    harbour: Sh.harbour(), trolley: Sh.trolley(), arrow: Sh.downArrow(), pylon: Sh.pylon(), ghost: Sh.ghost(), horseshoe: Sh.horseshoe(), meter: Sh.meter(), aircon: Sh.aircon(),
    pokie: Sh.pokie(), tp: Sh.tpRoll(), roo: Sh.kangaroo(), mine: Sh.minePit(), padlock: Sh.padlock(), padlockOpen: Sh.padlock({ open: 1 }),
    letterbox: Sh.letterbox(), envelope: Sh.envelope(), bell: Sh.bell(), tree: Sh.xmasTree(), cert: Sh.certificate(), hourglass: Sh.hourglass(), email: Sh.email(), heart: Sh.heart(),
    gum: Sh.gumTree(), flag: Sh.flag(), wave: Sh.wave(), cross: Sh.southernCross(), sign: Sh.sign(), lectern: Sh.lectern(),
  });
})();
