/* Shots (vertical 9:16 cut for YouTube Shorts): the choreography. The design plane spans x in [-1,1] and
   y in [-1.78,1.78]. Words and key drawings stay inside the area Shorts leaves clear (see SAFE). Each shot
   is a function of time, synced to beats and sung words; most scenes hold for two lyric lines so nothing
   flashes past. The 16:9 cut lives in shots-landscape.js. */
(function () {
  'use strict';
  const V = window.V, M = V.M, E = V.E, R = V.R, Rn = V.Rn, St = V.St, Tx = V.Tx, Bg = V.Bg, Sh = V.Sh, Mat = V.Mat, T = V.T;
  const C = Sh.C, hex = M.hex;
  const Shots = (V.Shots = { list: [], rewinds: [] });
  let D, H, SH, SHX = {};
  let HH = 1.78; // half height of the frame in design units (set at init)
  // Shorts draws its buttons down the right-hand side below the middle, and the title and captions along the bottom
  const SAFE = { bottom: -0.95, right: 0.74, rightFrom: 0.18, top: 1.62 };

  // ================================================================ shared pieces
  const NAVY = hex('#0b1f4d'), CORP_BLUE = hex('#1f5fd1'), INK = [0.13, 0.11, 0.16];
  const lineS = (li) => T.lines[li].s, lineE = (li) => T.lines[li].e;
  const nearestBeat = (x) => T.beats.reduce((b, v) => (Math.abs(v - x) < Math.abs(b - x) ? v : b), T.beats[0]);
  const nrm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  // time of the occ-th token of line li that starts with w
  const wt = (li, w, occ = 0) => { let n = 0; for (const tk of D.TOK[li].toks) if (nrm(tk.txt).startsWith(w) && n++ === occ) return tk.t0; return lineS(li); };

  function outback(S, t, o = {}) { const u = Bg.outbackDefaults(); Object.assign(u, o); S.bg('outback', u); return u; }
  function corpBg(S, t, o = {}) {
    S.bg('corporate', Object.assign({ u_c1: hex('#bcd6ff'), u_c2: hex('#f6f9ff'), u_acc: CORP_BLUE, u_corrupt: 0, u_dots: 1, u_sweep: 1 }, o));
  }
  function paperBg(S, alpha = 1, o = {}) {
    S.bg('paper', { u_paper: o.paper || [0.96, 0.95, 0.92], u_boil: 0, u_vig2: o.vig == null ? 0.25 : o.vig, u_halftone: o.halftone || 0, u_lines: o.lines || 0, u_tint2: o.tint2 || [0.85, 0.8, 0.75], u_alpha: alpha });
  }
  function ring(b, x, y, r, col, w = 0.012, a = 1, n = 72) {
    const p = [];
    for (let i = 0; i < n; i++) { const q = (i / n) * M.TAU; p.push([x + Math.cos(q) * r, y + Math.sin(q) * r, 0]); }
    St.emitRaw(b, [{ p, c: col, w, closed: true, a }]);
  }
  function writeOn(k, L, soft = 0.08) {
    return (g) => {
      const x = (g.cx + L.width / 2) / Math.max(L.width, 1e-3);
      const a = M.clamp((k - x) / soft + 1);
      return a <= 0 ? null : { a };
    };
  }
  // on-screen display text drawn after post (crisp)
  function osd(S, str, x, y, size = 0.1, a = 1, col = [1, 1, 1], font = 'term', align = 'left') {
    const L = D.txt(font, str, size, { align });
    S.osd(() => Tx.draw(L, { style: 'fill', col, col2: [0, 0, 0], outline: 3, glow: 0, model: Mat.translate(x, y, 0), alpha: a }));
    return L;
  }
  function osdRect(S, x, y, w, h, col, a = 1) {
    S.osd(() => V.Fx.card(St.flatCam(), { mode: 'flat', tint: col, model: Mat.translate(x, y, 0), size: [w, h], alpha: a }));
  }
  // a flat panel behind neon (keeps drawings and words readable over a bright sky)
  function plate(S, x, y, w, h, a = 0.55, layer = 'scene') {
    if (a > 0) S.card(H.flat(), { mode: 'flat', tint: [0, 0, 0], model: Mat.translate(x, y, 0), size: [w, h], alpha: a }, layer);
  }
  // morph chain: list of {shape, t (keyword time), lead, dur}; the next drawing is fully formed `dur - lead` after its keyword
  function chainAt(list, t) {
    const start = (e) => e.t - (e.lead == null ? 0.3 : e.lead), dur = (e) => e.dur || 0.5;
    let i = 0;
    while (i < list.length - 1 && t >= start(list[i + 1]) + dur(list[i + 1])) i++;
    const cur = list[i], nxt = list[i + 1];
    if (!nxt) return [cur.shape, null, 0, i];
    const k = M.clamp((t - start(nxt)) / dur(nxt));
    return k > 0 ? [cur.shape, nxt.shape, k, i] : [cur.shape, null, 0, i];
  }
  const chainIdx = (list, t) => { let i = -1; for (let k = 0; k < list.length; k++) if (t >= list[k].t - (list[k].lead == null ? 0.3 : list[k].lead)) i = k; return i; };
  // a neon-coloured stroke list redrawn for a light background: white-ish strokes take `col`, coloured ones keep theirs
  function recol(strokes, col) {
    return strokes.map((s) => { const c = s.c || [1, 1, 1]; return Math.min(c[0], c[1], c[2]) > 0.75 ? Object.assign({}, s, { c: col }) : s; });
  }

  // the widest a centred word at (x, y) can be and stay clear of the frame edges and the Shorts button column
  function safeW(maxW, x, y) {
    const right = y < SAFE.rightFrom && y > -1.4 ? SAFE.right - 0.03 : 0.97;
    return Math.max(0.3, Math.min(maxW, 2 * (right - x), 2 * (x + 0.97)));
  }
  // big kinetic words (fitted to maxW so nothing runs off the frame)
  function word(S, t, str, t0, o = {}) {
    const a = t - t0;
    const until = o.until == null ? 1e9 : o.until;
    if (a < -0.02 || t > until + (o.exitDur || 0.3) + 0.05) return 0;
    const L = D.txt(o.font || 'chrome', str, o.size || 0.3, { tracking: o.tracking, lineHeight: o.lineHeight });
    const fit = Math.min(1, safeW(o.maxW || 1.84, o.x || 0, o.y || 0) / Math.max(L.width, 1e-3));
    let s = 1, y = o.y || 0, x = o.x || 0, al = 1, rot = o.rot || 0;
    const an = o.anim || 'slam';
    if (an === 'slam') { const k = E.outExpo(M.clamp(a / 0.16)); s = M.mix(2.2, 1, k); al = M.clamp(a / 0.05); }
    else if (an === 'drop') { const k = E.outBack(M.clamp(a / 0.3), 1.8); y += (1 - k) * 1.2; al = M.clamp(a / 0.05); }
    else if (an === 'fall') { const k = E.outBounce(M.clamp(a / 0.5)); y += (1 - k) * 1.5; al = M.clamp(a / 0.05); }
    else if (an === 'pop') { const k = E.outBack(M.clamp(a / 0.22), 2.5); s = M.mix(0.2, 1, k); al = M.clamp(a / 0.06); }
    else if (an === 'stamp') { const k = E.outExpo(M.clamp(a / 0.12)); s = M.mix(3.0, 1, k); al = M.clamp(a / 0.04); rot += (1 - k) * 0.3; }
    else if (an === 'left') { const k = E.outExpo(M.clamp(a / 0.28)); x -= (1 - k) * 2.6; }
    else if (an === 'right') { const k = E.outExpo(M.clamp(a / 0.28)); x += (1 - k) * 2.6; }
    else if (an === 'rise') { const k = E.outCubic(M.clamp(a / 0.3)); y -= (1 - k) * 0.12; al = k; }
    else if (an === 'fade') { al = M.clamp(a / 0.2); }
    const exd = o.exitDur || 0.3;
    if (t > until) { const k = M.clamp((t - until) / exd); al *= 1 - k; s *= 1 + k * (o.exitGrow == null ? 0.25 : o.exitGrow); }
    if (o.breathe) s *= 1 + H.kick(t, 0.1) * o.breathe;
    s *= fit * (o.scale == null ? 1 : o.scale);
    const model = Mat.chain(Mat.translate(x, y, o.z || 0), Mat.rotZ(rot), Mat.scale(s * (o.sx || 1), s, 1));
    const opts = Object.assign({ cam: o.cam || H.flat(), model, alpha: al * (o.alpha == null ? 1 : o.alpha) }, o.st || ST.chrome);
    if (o.shadow) S.text(L, Object.assign({}, opts, { style: 'fill', col: [0, 0, 0], col2: [0, 0, 0], glow: 0, outline: 5, model: Mat.mul(Mat.translate(0.02, -0.025, 0), model), alpha: opts.alpha * 0.6 }));
    (o.top ? S.textTop : S.text)(L, opts);
    return al;
  }
  // styles: green-and-gold chrome is the house style
  const ST = {
    chrome: { style: 'chrome', col2: [0.02, 0.04, 0.02], outline: 3.5, glow: 4, glowCol: [1, 0.75, 0.05] },
    chromeG: { style: 'chrome', col2: [0.02, 0.04, 0.02], outline: 3.5, glow: 4, glowCol: [0.1, 1, 0.5] },
    gold: { style: 'hot', col: [1, 0.95, 0.45], col2: [1, 0.55, 0.0], outline: 4, glow: 4, glowCol: [1, 0.6, 0.05] },
    green: { style: 'hot', col: [0.75, 1, 0.6], col2: [0.0, 0.75, 0.3], outline: 4, glow: 4, glowCol: [0.1, 1, 0.4] },
    red: { style: 'hot', col: [1, 0.85, 0.75], col2: [1, 0.1, 0.1], outline: 4, glow: 4, glowCol: [1, 0.15, 0.1] },
    neonG: { style: 'fill', col: [0.55, 1, 0.75], col2: [0.0, 0.08, 0.04], outline: 3, glow: 4, glowCol: [0.1, 1, 0.45], intensity: 1.2 },
    neonY: { style: 'fill', col: [1, 0.93, 0.5], col2: [0.1, 0.07, 0.0], outline: 3, glow: 4, glowCol: [1, 0.75, 0.05], intensity: 1.2 },
    neonR: { style: 'fill', col: [1, 0.6, 0.6], col2: [0.12, 0.0, 0.0], outline: 3, glow: 4, glowCol: [1, 0.1, 0.1], intensity: 1.2 },
    neonC: { style: 'fill', col: [0.6, 0.95, 1], col2: [0.0, 0.04, 0.1], outline: 3, glow: 4, glowCol: [0.1, 0.65, 1], intensity: 1.2 },
    comic: { style: 'fill', col: [1, 0.86, 0.1], col2: [0.04, 0.03, 0.0], outline: 5, glow: 0 },
    comicW: { style: 'fill', col: [1, 1, 1], col2: [0.04, 0.03, 0.0], outline: 5, glow: 0 },
    comicG: { style: 'fill', col: [0.2, 0.95, 0.45], col2: [0.02, 0.05, 0.02], outline: 5, glow: 0 },
    comicR: { style: 'fill', col: [1, 0.25, 0.2], col2: [0.05, 0.0, 0.0], outline: 5, glow: 0 },
    navy: { style: 'fill', col: NAVY, col2: NAVY, outline: 0, glow: 0 },
    white: { style: 'fill', col: [1, 1, 1], col2: [0, 0, 0], outline: 3, glow: 0 },
    rainbow: { style: 'hot', rainbow: true, outline: 4, col2: [0.02, 0, 0.05], glow: 3, glowCol: [1, 1, 1] },
  };

  // ---------------------------------------------------------------- the TIMES HACKED counter (top-left, in the neon sections)
  let HACKS = [], INF = 1e9;
  function hud(S, t, a = 1) {
    if (a <= 0) return;
    let n = 0; for (const h of HACKS) if (t >= h) n++;
    const last = HACKS[Math.max(0, n - 1)];
    const pop = H.pulse(t, last, 0.25) + H.pulse(t, INF, 0.35);
    const y = HH - 0.2;
    osdRect(S, -0.68, y, 0.58, 0.16, [0.02, 0.02, 0.02], 0.6 * a);
    osdRect(S, -0.96, y, 0.04, 0.16, [0.9, 0.08, 0.08], (0.6 + 0.4 * (Math.floor(t * 2) % 2)) * a);
    osd(S, 'TIMES HACKED', -0.92, y + 0.04, 0.05, 0.9 * a, [0.85, 1, 0.9]);
    const s = 1 + pop * 0.5;
    if (t >= INF) {
      const b = S.batch();
      St.emitRaw(b, [{ p: lemniscate(-0.82, y - 0.04, 0.09), c: [1, 0.86, 0.1], w: 0.018, closed: true }], { model: Mat.chain(Mat.translate(-0.82, y - 0.04, 0), Mat.scale(s, s, 1), Mat.translate(0.82, -(y - 0.04), 0)) });
      S.osd(() => St.draw(b, St.flatCam(), { style: 'solid', blend: 'premul', minPx: 1.5 }));
      return;
    }
    const L = D.txt('chrome', String(n), 0.09, { align: 'left' });
    S.osd(() => Tx.draw(L, { style: 'fill', col: [1, 0.86, 0.1], col2: [0, 0, 0], outline: 3, model: Mat.chain(Mat.translate(-0.92, y - 0.045, 0), Mat.scale(s, s, 1)), alpha: a }));
  }
  function lemniscate(cx, cy, r, n = 64) {
    const p = [];
    for (let i = 0; i < n; i++) { const q = (i / n) * M.TAU, d = 1 + Math.sin(q) ** 2; p.push([cx + (r * Math.cos(q)) / d, cy + (r * Math.sin(q) * Math.cos(q)) / d, 0]); }
    return p;
  }
  // corporate news ticker, just above the area Shorts covers
  function ticker(S, t, a = 1, text) {
    if (a <= 0) return;
    const y = -0.84;
    osdRect(S, 0, y, 2.0, 0.12, [0.04, 0.1, 0.3], 0.92 * a);
    osdRect(S, -0.79, y, 0.42, 0.12, [0.85, 0.08, 0.1], a);
    osd(S, 'BREAKING', -0.96, y - 0.02, 0.06, a, [1, 1, 1], 'corpK');
    const L = D.txt('corpB', text, 0.055, { align: 'left' });
    const w = L.width + 0.8;
    const off = 1.0 - ((t * 0.3) % w);
    S.osd(() => Tx.draw(L, { style: 'fill', col: [1, 1, 1], col2: [0, 0, 0], outline: 0, model: Mat.translate(off, y - 0.017, 0), alpha: a, anim: (g) => { const x = off + g.cx; return x < -0.56 || x > 1.0 ? null : {}; } }));
  }
  function liveBug(S, t, a = 1) {
    osdRect(S, -0.83, HH - 0.2, 0.24, 0.1, [0.85, 0.08, 0.1], a);
    osd(S, 'LIVE', -0.92, HH - 0.22, 0.07, a, [1, 1, 1], 'corpK');
  }
  // UI window (rounded, shadowed) with an optional coloured title bar and title text
  function uiWin(S, cam, x, y, w, h, o = {}) {
    const bar = o.bar == null ? 0.15 / h : o.bar;
    const mm = Mat.mul(Mat.translate(x, y, o.z || 0), o.model || Mat.ident());
    S.card(cam, { mode: 'ui', model: mm, size: [w, h], tint: o.barCol || CORP_BLUE, develop: o.title ? bar : 0, alpha: o.alpha == null ? 1 : o.alpha }, o.layer || 'over');
    if (o.title) S.text(D.txt('corpB', o.title, 0.055, { align: 'left' }), { cam, style: 'fill', col: [1, 1, 1], model: Mat.mul(mm, Mat.translate(-w / 2 + 0.08, h / 2 - 0.09, 0.001)), alpha: o.alpha == null ? 1 : o.alpha });
    return mm;
  }
  function button(S, cam, m, x, y, w, h, label, o = {}) {
    const mm = Mat.mul(m || Mat.ident(), Mat.translate(x, y, 0.002));
    S.card(cam, { mode: 'flat', tint: o.col || CORP_BLUE, model: mm, size: [w, h], alpha: o.alpha == null ? 1 : o.alpha });
    S.text(D.txt('corpB', label, o.size || 0.06), { cam, style: 'fill', col: o.txt || [1, 1, 1], model: Mat.mul(mm, Mat.translate(0, 0, 0.001)), alpha: o.alpha == null ? 1 : o.alpha });
  }
  function cursor(S, x, y, a = 1, press = 0) {
    const b = S.batch(), s = 0.12 * (1 - press * 0.15);
    const p = [[0, 0], [0, -1], [0.28, -0.72], [0.47, -1.1], [0.6, -1.03], [0.42, -0.66], [0.75, -0.66]].map(([u, v]) => [x + u * s, y + v * s, 0]);
    St.emitRaw(b, [{ p, c: [0.05, 0.05, 0.08], w: 0.012, closed: true }], { alpha: a });
    S.fill(p, St.flatCam(), { alpha: a });
    S.solid(b, St.flatCam(), { minPx: 1.2 });
  }
  // a rubber stamp: red text in a rotated box, slams in (fitted to maxW)
  function stamp(S, t, t0, str, x, y, o = {}) {
    const a = t - t0;
    if (a < 0) return;
    const L = D.txt(o.font || 'news', str, o.size || 0.2, { tracking: 0.05 });
    const fit = Math.min(1, safeW(o.maxW || 1.7, x, y) / (L.width + 0.12));
    const k = E.outExpo(M.clamp(a / 0.12)), s = M.mix(2.4, 1, k) * (o.s || 1) * fit;
    const al = M.clamp(a / 0.04) * (o.alpha == null ? 1 : o.alpha) * (o.until ? 1 - M.clamp((t - o.until) / 0.25) : 1);
    if (al <= 0) return;
    const rot = o.rot == null ? -0.12 : o.rot;
    const model = Mat.chain(Mat.translate(x, y, 0.01), Mat.rotZ(rot), Mat.scale(s, s, 1));
    const col = o.col || [0.86, 0.1, 0.12];
    const b = S.batch();
    St.emitRaw(b, [{ p: Sh.rrect(0, 0.0, L.width + 0.12, L.height + 0.1, 0.02), c: col, w: 0.012, closed: true }, { p: Sh.rrect(0, 0.0, L.width + 0.07, L.height + 0.05, 0.015), c: col, w: 0.005, closed: true }], { model, alpha: al });
    (o.neon ? S.neonOver : S.solid)(b, o.cam || H.flat(), { minPx: 1.2 });
    (o.top ? S.textTop : S.text)(L, { cam: o.cam || H.flat(), style: 'fill', col, col2: o.neon ? [0, 0, 0] : col, outline: o.neon ? 3 : 1, soft: 0.2, model, alpha: al * 0.95, glow: o.neon ? 4 : 0, glowCol: col });
  }
  // falling streams of personal details (the data rain)
  const RAIN_TXT = ['BARRY BATTLER', '12/03/1984', '7 GUM TREE CRT', 'WOOP WOOP NSW 2999', 'MEDICARE 2950 1234 5', 'PASSPORT PA1234567', 'LIC 0412 345 678', 'MUM: SHEILA', 'PIN 1234', 'PET: BLUEY', 'CHOOK LOVER', 'POINTS 4210', 'KWH 4812', 'BSB 062-000'];
  function dataRain(S, t, cam, a = 1, o = {}) {
    if (a <= 0) return;
    const n = o.cols || 13;
    for (let i = 0; i < n; i++) {
      const str = RAIN_TXT[i % RAIN_TXT.length].split('').join('\n');
      const L = D.txt('term', str, o.size || 0.07, { lineHeight: 0.8 });
      const sp = 0.5 + R.hash(i * 3.1) * 0.6, x = -0.96 + (i + 0.5) * (1.92 / n) + (R.hash(i) - 0.5) * 0.04;
      const span = L.height + HH * 2 + 0.4;
      const y = HH + 0.2 + L.height / 2 - ((t * sp * (o.speed || 1) + R.hash(i * 7.7) * span) % span);
      const col = i % 3 === 0 ? [1, 0.85, 0.2] : [0.3, 1, 0.55];
      S.text(L, { cam, style: 'fill', col, col2: [0, 0, 0], glow: 3, glowCol: col, model: Mat.translate(x, y, o.z || -0.5), alpha: a * (0.35 + 0.4 * R.hash(i + 2)), anim: (g) => ({ a: M.clamp(1 - ((g.cy + L.height / 2) / L.height) * 0.9) }) });
    }
  }
  function glitchHit(P, t, t0, amt = 1) {
    const g = H.pulse(t, t0, 0.18) * amt;
    P.glitch = Math.max(P.glitch, g);
    P.ca = Math.max(P.ca, 0.0015 + g * 0.02);
    return g;
  }
  function chromeFlash(P, t, t0, a = 0.5) { P.flash = [1, 1, 1, Math.max(P.flash[3], H.pulse(t, t0, 0.14) * a)]; }
  function neonDraw(S, cam, A, B, k, t, o = {}) {
    const b = S.batch();
    St.emit(b, A, B, k, Object.assign({ time: t, swirl: 0.3, stagger: 0.45 }, o));
    S.neon(b, cam, { intensity: o.intensity || 1.0 });
    return b;
  }
  // the sung line as chunky neon-sign lettering near the top of the frame
  function topLine(S, li, t, o = {}) {
    D.lyric(S, li, t, Object.assign({ font: 'comic', size: 0.13, maxW: 1.8, y: 1.22, col: [1, 1, 1], col2: [0.02, 0.02, 0.02], outline: 6, glow: 2, glowCol: o.glowCol || [0.1, 1, 0.45], anim: 'pop', hold: 0.25, lineHeight: 1.05 }, o));
  }
  // a whole scene appears on the beat just before its first sung word
  const sceneIn = (li, lead = 0.35) => nearestBeat(lineS(li) - lead);

  // ================================================================ INTRO 0 – 18.32: the corporate statement
  function intro(S, t) {
    const P = S.post;
    const corrupt = H.ramp(t, 16.95, 17.6, E.inQuad);
    P.bloom = 0.35; P.bloomThresh = 0.9; P.vig = 0.25; P.grain = 0.03; P.sat = 1.0; P.contrast = 1.0; P.ca = 0.0008;
    P.open = H.ramp(t, 0.0, 0.3, E.outCubic);
    corpBg(S, t, { u_corrupt: corrupt });
    const cam = St.camera({ eye: [Math.sin(t * 0.2) * 0.05, Math.sin(t * 0.15) * 0.04, 3 - t * 0.01], at: [0, 0, 0] });
    const flat = H.flat();
    if (t < 3.9) {
      // "Your privacy is our highest priority." + a padlock that quietly pops open
      const a = H.env(t, 0.0, 3.9, 0.2, 0.3);
      D.lyric(S, 0, t, { font: 'corpK', size: 0.15, maxW: 1.7, y: 0.95, cam, col: NAVY, anim: 'rise', hold: 1.0, until: 3.65, exitDur: 0.25, lineHeight: 1.05 });
      const op = E.outBack(H.seg(t, 2.55, 2.8), 3);
      const lb = S.batch();
      St.emit(lb, op > 0 ? SH.padlockOpen : SH.padlock, null, 0, { model: Mat.chain(Mat.translate(0, 0.05 + op * 0.04, 0), Mat.scale(0.62, 0.62, 1)), color: op > 0 ? [0.85, 0.1, 0.12] : CORP_BLUE, alpha: a, from: 0, to: H.ramp(t, 0.05, 0.8), revealGlobal: true });
      S.solid(lb, cam, { minPx: 1.6 });
      S.text(D.txt('corpB', 'SECURE • TRUSTED • CERTIFIED', 0.05, { tracking: 0.15 }), { cam, style: 'fill', col: CORP_BLUE, model: Mat.translate(0, -0.42, 0), alpha: a * 0.85 * (1 - op) });
      if (op > 0) S.text(D.txt('corpK', 'click.', 0.07), { cam, style: 'fill', col: [0.85, 0.1, 0.12], model: Mat.translate(0.45, 0.42, 0), alpha: a * M.clamp(op) });
    } else if (t < 7.5) {
      // "We have engaged leading external experts." (bin chickens in hi-vis)
      S.cut('experts');
      const a = H.env(t, 3.9, 7.5, 0.2, 0.25);
      D.lyric(S, 1, t, { font: 'corpK', size: 0.13, maxW: 1.75, y: 1.0, cam, col: NAVY, anim: 'rise', hold: 0.9, until: 7.25, exitDur: 0.25, lineHeight: 1.05 });
      const b = S.batch();
      for (let i = 0; i < 3; i++) {
        const t0 = 4.25 + i * 0.3;
        const walk = E.outCubic(H.seg(t, t0, t0 + 1.0));
        const x = M.mix(1.6, -0.62 + i * 0.6, walk);
        const peck = t > t0 + 1.1 ? Math.max(0, Math.sin((t - t0) * 7 + i)) * 0.5 : 0;
        const sh = Sh.ibis({ vest: true, hardhat: true, walk: 1 - walk > 0.01 ? t * 11 + i : 0, peck });
        St.emitRaw(b, recol(sh.strokes, NAVY), { model: Mat.chain(Mat.translate(x, 0.28, 0), Mat.scale(0.4, 0.4, 1)), alpha: a });
        const ba = a * M.clamp(walk * 2 - 1);
        if (ba > 0) {
          S.card(cam, { mode: 'flat', tint: CORP_BLUE, model: Mat.translate(x, -0.08, 0.01), size: [0.52, 0.11], alpha: ba }, 'over');
          S.text(D.txt('corpK', 'EXTERNAL EXPERT', 0.042), { cam, style: 'fill', col: [1, 1, 1], model: Mat.translate(x, -0.08, 0.02), alpha: ba });
        }
      }
      S.solid(b, cam, { minPx: 1.4 });
      word(S, t, 'Consulting fee: $4.2 million', 5.6, { font: 'corpB', size: 0.065, y: -0.42, anim: 'rise', st: ST.navy, until: 7.25, exitDur: 0.2 });
      word(S, t, '(added to your bill)', 6.1, { font: 'corp', size: 0.05, y: -0.53, anim: 'rise', st: ST.navy, until: 7.25, exitDur: 0.2 });
    } else if (t < 13.2) {
      // "We sincerely apologise for any inconvenience." (a mail-merge letter, then a pile of copies)
      S.cut('sorry');
      const a = H.env(t, 7.5, 13.2, 0.2, 0.25);
      const n = 1 + Math.floor(Math.pow(H.seg(t, 11.4, 12.9), 1.5) * 22);
      for (let i = n - 1; i >= 0; i--) {
        const jx = i ? (R.hash(i * 3.3) - 0.5) * 1.7 : 0, jy = i ? (R.hash(i * 7.1) - 0.5) * 2.8 : 0, rr = i ? (R.hash(i) - 0.5) * 0.5 : 0;
        const sc = i ? 0.4 : 1;
        const m = Mat.chain(Mat.translate(jx, jy + 0.2, -i * 0.01), Mat.rotZ(rr), Mat.scale(sc, sc, 1));
        S.card(cam, { mode: 'paper', tint: [1, 1, 1], model: m, size: [1.76, 2.1], alpha: a }, 'over');
        S.text(D.txt('corpK', 'A MESSAGE TO OUR', 0.06), { cam, style: 'fill', col: CORP_BLUE, model: Mat.mul(m, Mat.translate(0, 0.86, 0.001)), alpha: a });
        S.text(D.txt('corpK', 'VALUED CUSTOMERS', 0.06), { cam, style: 'fill', col: CORP_BLUE, model: Mat.mul(m, Mat.translate(0, 0.78, 0.001)), alpha: a });
        S.text(D.txt('corp', 'Dear [CUSTOMER_FIRST_NAME],', 0.065, { align: 'left' }), { cam, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.76, 0.55, 0.001)), alpha: a * (i ? 1 : H.ramp(t, 7.55, 7.85)) });
        if (i === 0) {
          D.lyric(S, 2, t, { font: 'corpB', size: 0.1, maxW: 1.5, y: 0.22, cam, model: m, col: NAVY, anim: 'type', hold: 3, until: 13.0, exitDur: 0.2, lineHeight: 1.15 });
          S.text(D.txt('corp', 'Sincerely,', 0.06, { align: 'left' }), { cam, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.76, -0.25, 0.001)), alpha: a * H.ramp(t, 10.3, 10.6) });
          S.text(D.txt('corp', 'The Board (via template 7b)', 0.06, { align: 'left' }), { cam, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.76, -0.36, 0.001)), alpha: a * H.ramp(t, 10.5, 10.8) });
          S.text(D.txt('corp', '*terms and conditions apply', 0.045), { cam, style: 'fill', col: [0.4, 0.45, 0.55], model: Mat.mul(m, Mat.translate(0, -0.85, 0.001)), alpha: a * H.ramp(t, 9.0, 9.3) });
        } else {
          S.text(D.txt('corpB', 'We sincerely apologise\nfor any inconvenience.', 0.1), { cam, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(0, 0.22, 0.001)), alpha: a });
        }
      }
      stamp(S, t, wt(2, 'sincerely'), 'SINCERELY*', 0.22, -0.36, { size: 0.13, rot: 0.14, until: 13.0 });
    } else {
      // "Would you like to join our rewards program?" + the click that lets them in
      S.cut('popup');
      const a = H.env(t, 13.2, 18.4, 0.2, 0.01);
      const pop = E.outBack(H.seg(t, 13.45, 13.8), 1.6);
      if (pop > 0) {
        const m = uiWin(S, flat, 0, 0.18, 1.84, 1.5, { title: 'Rewards+', model: Mat.scale(pop, pop, 1), alpha: a });
        S.text(D.txt('corpK', '* JOIN REWARDS+ *', 0.09), { cam: flat, style: 'fill', col: CORP_BLUE, model: Mat.mul(m, Mat.translate(0, 0.45, 0.01)), alpha: a });
        D.lyric(S, 3, t, { font: 'corpB', size: 0.09, maxW: 1.55, y: 0.18, cam: flat, model: m, col: NAVY, anim: 'pop', hold: 2, until: 18.4, exitDur: 0.01, lineHeight: 1.15 });
        S.text(D.txt('corp', 'By joining you agree to share your data', 0.036), { cam: flat, style: 'fill', col: [0.45, 0.5, 0.6], model: Mat.mul(m, Mat.translate(0, -0.52, 0.01)), alpha: a });
        S.text(D.txt('corp', 'with 1,284 trusted partners.', 0.036), { cam: flat, style: 'fill', col: [0.45, 0.5, 0.6], model: Mat.mul(m, Mat.translate(0, -0.58, 0.01)), alpha: a });
        button(S, flat, m, -0.43, -0.22, 0.74, 0.18, 'YES', { alpha: a, size: 0.065 });
        button(S, flat, m, 0.43, -0.22, 0.74, 0.18, 'YES, PLEASE', { alpha: a, col: hex('#0d9c55'), size: 0.06 });
      }
      // the cursor glides to YES and clicks just before the band comes in
      const click = 17.4;
      const g = E.inOutCubic(H.seg(t, 15.4, click - 0.15));
      const cx = M.mix(0.55, -0.45, g), cy = M.mix(-0.95, -0.07, g);
      cursor(S, cx, cy, a * H.ramp(t, 15.0, 15.4), H.pulse(t, click, 0.15));
      if (t > click) {
        P.glitch = H.ramp(t, click, 18.2) * 0.9; P.ca = 0.004 + H.ramp(t, click, 18.3) * 0.02; P.vhs = H.ramp(t, click, 18.3) * 0.8;
        P.vhsRoll = t * 1.5;
        dataRain(S, t, flat, H.ramp(t, click, 18.2));
        word(S, t, 'ACCESS GRANTED', click + 0.05, { font: 'term', size: 0.16, y: 1.2, anim: 'pop', st: ST.neonG, alpha: Math.floor(t * 8) % 2 ? 1 : 0.3, top: true });
        P.shake = H.shake(H.ramp(t, click, 18.3) * 0.8, t);
      }
    }
    ticker(S, t, (1 - corrupt) * H.ramp(t, 0.6, 1.2), 'COMPANY “DEEPLY SORRY” FOR THE 4TH TIME THIS YEAR   •   CUSTOMERS ADVISED TO “REMAIN VIGILANT”   •   EXPERTS ENGAGED   •   NO FURTHER ACTION REQUIRED (BY US)   •   ');
    liveBug(S, t, 1 - corrupt);
  }

  // ---------------------------------------------------------------- TITLE 18.32 – 20.25: the band comes in
  function titleCard(S, t) {
    const P = S.post;
    const t0 = 18.32;
    const k = H.kick(t, 0.14);
    outback(S, t, { u_speed: (t - t0) * 3.0, u_pulse: k, u_road: 1, u_hor: -0.35, u_sunY: M.mix(-0.1, 0.12, E.outCubic(H.seg(t, t0, 19.4))), u_sunR: 0.5, u_roll: Math.sin(t * 0.6) * 0.02 });
    P.flash = [1, 1, 0.9, H.pulse(t, t0, 0.18) * 0.85];
    P.zoom = 1 + k * 0.015;
    P.bloom = 0.8; P.bloomThresh = 0.6; P.sat = 1.15;
    const flat = H.flat();
    dataRain(S, t, flat, 1 - H.ramp(t, t0, t0 + 0.5));
    const out = H.ramp(t, 19.95, 20.3, E.inCubic);
    const sway = Math.sin(t * 0.9) * 0.04;
    word(S, t, 'AUSTRALIA’S', t0, { font: 'chrome', size: 0.2, y: 0.95 + out * 0.4, anim: 'drop', st: ST.chrome, rot: sway, alpha: 1 - out, breathe: 0.03 });
    word(S, t, 'LATEST', t0 + 0.22, { font: 'chrome', size: 0.36, y: 0.6, anim: 'slam', st: ST.gold, rot: sway, alpha: 1 - out, breathe: 0.04 });
    word(S, t, 'EXPORT', t0 + 0.44, { font: 'chrome', size: 0.36, y: 0.2 - out * 0.4, anim: 'slam', st: ST.gold, rot: sway, alpha: 1 - out, breathe: 0.04 });
    if (t > t0 + 0.44) S.parts(flat, { mode: 'sparks', t0: t0 + 0.44, count: 500, origin: [-0.8, 0.0, 0], origin2: [0.8, 0.0, 0], spread: 1.0, grav: 1.5, life: 0.9, size: 0.02, seed: 3 });
    hud(S, t, H.ramp(t, t0 + 0.6, t0 + 0.9));
  }

  // ================================================================ VERSE 1 20.25 – 34.42: the supermarket receipt
  const RECEIPT = [[4, '$13.00'], [5, '$4.80'], [6, '$0.00'], [7, 'FREE'], [8, '4,210 PTS'], [9, '-$0.50'], [10, '$0.00'], [11, 'SOLD']];
  let V1;
  const RFONT = 'term', RSIZE = 0.072, RMAXW = 1.08, RCOL = [0.3, 0.24, 0.38];
  function verse1(S, t) {
    const P = S.post;
    P.grain = 0.06; P.vig = 0.4; P.bloom = 0.45; P.bloomThresh = 0.78; P.contrast = 1.05; P.sat = 1.05;
    P.inkCol = [0.27, 0.2, 0.35]; P.inkAmt = 0.95; // thermal printer ink: faded purple-grey
    const t0 = 20.25;
    const into = H.ramp(t, t0, t0 + 0.45, E.outCubic);
    S.bg('void', { u_c1: hex('#123826'), u_c2: hex('#030a06'), u_stars: 0, u_warp: 0, u_grid: 0.4 });
    const cam = St.camera({ eye: [Math.sin(t * 0.25) * 0.05, Math.sin(t * 0.19) * 0.03, M.mix(1.8, 3.0, into)], at: [0, 0.0, 0], roll: Math.sin(t * 0.3) * 0.012 });
    S.card(cam, { mode: 'paper', tint: [0.985, 0.975, 0.95], model: Mat.translate(0, -0.1, 0), size: [1.62, 3.5], zigzag: 16 }, 'scene');
    S.text(D.txt('term', 'YOUR LOCAL SUPERMARKET', 0.085), { cam, style: 'fill', col: RCOL, model: Mat.translate(0, 1.42, 0.001) });
    S.text(D.txt('term', 'TAX INVOICE  •  STORE 0420  •  LANE 3', 0.055), { cam, style: 'fill', col: RCOL, model: Mat.translate(0, 1.33, 0.001), alpha: 0.85 });
    S.text(D.txt('term', '- - - - - - - - - - - - - - - - - - - - -', 0.055), { cam, style: 'fill', col: RCOL, model: Mat.translate(0, 1.26, 0.001), alpha: 0.6 });
    // the drawing (thermal ink), morphing through the verse
    const [A, B, k] = chainAt(V1, t);
    const vi = chainIdx(V1, t);
    const ib = S.batch();
    const dm = Mat.chain(Mat.translate(0, 0.8, 0), Mat.scale(0.5, 0.5, 1));
    St.emit(ib, A, B, k, { model: dm, time: t, jitter: 0.004, passes: 2, swirl: 0.3, stagger: 0.35 });
    S.ink(ib, cam, { intensity: 1 });
    const mk = S.batch(), nb = S.batch();
    const RED = [0.86, 0.1, 0.12];
    if (vi === 2) { // half the country: the hatched half fills red, a counter runs
      const n = Math.floor(M.clamp(H.seg(t, wt(6, 'private') - 0.4, wt(6, 'details') + 0.3)) * 13500000);
      S.text(D.txt('news', n.toLocaleString('en-AU'), 0.13), { cam, style: 'fill', col: RED, model: Mat.translate(0, 0.3, 0.001) });
      S.text(D.txt('news', 'CUSTOMERS', 0.07), { cam, style: 'fill', col: RED, model: Mat.translate(0, 0.19, 0.001) });
      for (const sg of Sh.hatchEll(-0.35, 0.05, 0.5, 0.55, 0.8, 0.07)) St.emitRaw(mk, [{ p: sg, c: [0.9, 0.15, 0.15], w: 0.01 }], { model: dm, alpha: H.ramp(t, wt(6, 'half'), wt(6, 'half') + 0.4) * 0.6 });
    }
    if (vi === 3) { // unexpected item in the bagging area
      const bl = Math.floor(t * 4) % 2 ? 1 : 0.3;
      S.text(D.txt('corpK', 'UNEXPECTED ITEM', 0.07), { cam, style: 'fill', col: RED, model: Mat.translate(0, 0.33, 0.002), alpha: bl });
      S.text(D.txt('corpK', 'IN BAGGING AREA', 0.07), { cam, style: 'fill', col: RED, model: Mat.translate(0, 0.23, 0.002), alpha: bl });
    }
    if (vi === 4) { const pts = 4000 + Math.floor(H.seg(t, wt(8, 'saving'), wt(8, 'points') + 0.2) * 210); S.text(D.txt('news', pts.toLocaleString('en-AU') + ' PTS', 0.14), { cam, style: 'fill', col: [0.1, 0.55, 0.25], model: Mat.translate(0, 0.27, 0.001) }); }
    if (vi === 5) stamp(S, t, wt(9, 'ham'), '50c OFF', 0.45, 1.08, { cam, size: 0.11, rot: 0.18 });
    if (vi === 6) { // a stranger on the internet: the screen glows, a hooded ibis types
      St.emitRaw(nb, [{ p: Sh.rrect(0, 0.23, 1.06, 0.62, 0.01), c: C.term, w: 0.01, closed: true }], { model: dm, alpha: 0.8 * H.ramp(t, wt(10, 'stranger'), wt(10, 'stranger') + 0.3) });
      St.emitRaw(mk, SH.hacker.strokes, { model: Mat.chain(dm, Mat.translate(1.25, 0.0, 0), Mat.scale(-0.55, 0.55, 1)), color: [0.1, 0.55, 0.3], alpha: H.ramp(t, wt(10, 'stranger'), wt(10, 'stranger') + 0.3) });
      S.text(D.txt('term', '> whoami', 0.06, { align: 'left' }), { cam, style: 'fill', col: [0.1, 0.9, 0.4], glow: 3, glowCol: [0.1, 1, 0.4], model: Mat.chain(dm, Mat.translate(-0.42, 0.35, 0.002), Mat.scale(1.8, 1.8, 1)), alpha: H.ramp(t, wt(10, 'internet'), wt(10, 'internet') + 0.1) });
    }
    if (vi === 7) stamp(S, t, wt(11, 'exactly'), 'IDENTIFIED', 0, 0.26, { cam, size: 0.12, rot: 0.06 });
    S.neon(nb, cam, { intensity: 0.8 });
    S.solid(mk, cam, { minPx: 1.2 });
    // printed lines: the newest at the bottom, older ones pushed up the slip and faded near the drawing
    const shown = [];
    for (let r = 0; r < RECEIPT.length; r++) if (t >= lineS(RECEIPT[r][0]) - 0.12) shown.push(r);
    let cur = -0.72;
    for (let q = shown.length - 1; q >= 0; q--) {
      const [li, price] = RECEIPT[shown[q]];
      const lay = D.lyricLayout(li, RFONT, RSIZE, RMAXW, { upper: true, align: 'left' });
      const h = lay.L.height * lay.fit + 0.045;
      const p = q === shown.length - 1 ? E.outCubic(H.seg(t, lineS(li) - 0.12, lineS(li) + 0.08)) : 1;
      const ytop = cur + h * p;
      const y = ytop - (RSIZE * 0.5);
      cur = ytop;
      const fade = M.clamp((0.16 - y) / 0.08) * M.clamp(p * 3);
      if (fade <= 0) continue;
      D.lyric(S, li, t, { font: RFONT, size: RSIZE, maxW: RMAXW, x: -0.74, y, cam, col: RCOL, anim: 'type', upper: true, until: 1e9, hold: 0, lead: 0.02, charStagger: 0.01, align: 'left', alpha: fade });
      if (t > lineE(li) - 0.25) S.text(D.txt('term', price, RSIZE, { align: 'right' }), { cam, style: 'fill', col: RCOL, model: Mat.translate(0.74, y, 0.001), alpha: fade * H.ramp(t, lineE(li) - 0.25, lineE(li) - 0.1) });
    }
    hud(S, t);
  }

  // ================================================================ PRE-CHORUS 34.42 – 42.85: the statement, then the kerbside giveaway
  function pre(S, t) {
    const P = S.post;
    if (t < 37.65) {
      P.grain = 0.04; P.vig = 0.35; P.bloom = 0.4; P.bloomThresh = 0.8;
      paperBg(S, 1, { paper: [0.97, 0.97, 0.95] });
      const cam = St.camera({ eye: [0, 0, 3.0 - H.seg(t, 34.42, 37.65) * 0.35], at: [0, 0.1, 0], roll: -0.015 });
      S.text(D.txt('corpK', 'MEDIA STATEMENT', 0.13), { cam, style: 'fill', col: CORP_BLUE, model: Mat.translate(0, 1.32, 0) });
      S.card(cam, { mode: 'flat', tint: CORP_BLUE, model: Mat.translate(0, 1.2, 0), size: [1.8, 0.012] }, 'over');
      S.text(D.txt('corp', 'FOR IMMEDIATE RELEASE  •  Approved by Legal', 0.045), { cam, style: 'fill', col: NAVY, model: Mat.translate(0, 1.12, 0), alpha: 0.7 });
      D.lyric(S, 12, t, { font: 'corpB', size: 0.13, maxW: 1.7, y: 0.8, cam, col: NAVY, anim: 'type', until: 37.65, hold: 0, lineHeight: 1.1 });
      // EXTREMELY / SERIOUSLY rubber stamps on the beat
      const e0 = wt(13, 'extremely'), s0 = wt(13, 'seriously');
      stamp(S, t, e0, 'EXTREMELY', -0.05, 0.1, { cam, size: 0.25, rot: -0.1 });
      stamp(S, t, s0, 'SERIOUSLY', 0.02, -0.42, { cam, size: 0.25, rot: 0.08 });
      P.shake = H.shake(H.pulse(t, e0, 0.15) * 1.4 + H.pulse(t, s0, 0.15) * 1.4, t);
      P.zoom = 1 + H.pulse(t, e0, 0.15) * 0.03 + H.pulse(t, s0, 0.15) * 0.03;
      hud(S, t);
      return;
    }
    // a cardboard box on the nature strip, a hand-lettered FREE sign, the bin chickens moving in
    S.cut('kerb');
    P.grain = 0.06; P.vig = 0.5; P.bloom = 0.75; P.bloomThresh = 0.6; P.sat = 1.1;
    const fl = t > 41.95 ? (t < 42.55 ? (R.hash(Math.floor(t * 30)) > 0.4 ? 1 : 0.1) * (1 - H.seg(t, 42.4, 42.8)) : 0) : 1;
    S.bg('kerb', { u_skyTop: hex('#02040c'), u_skyBot: hex('#0d0b22'), u_lampCol: hex('#ffc46b'), u_hor: 0.25, u_lamp: 0.5, u_scroll: t * 0.02, u_flick: fl });
    const cam = St.camera({ eye: [0.05 + Math.sin(t * 0.3) * 0.05, 0.0, 3.0 - H.seg(t, 37.65, 42.8) * 0.4], at: [0.0, -0.05, 0] });
    const bx = 0.1, by = -0.28;
    const b = S.batch();
    St.emitRaw(b, Sh.parcel({ col: C.brown }).strokes, { model: Mat.chain(Mat.translate(bx, by, 0), Mat.scale(0.62, 0.62, 1)), alpha: fl * 0.9 + 0.1 });
    for (let i = 0; i < 7; i++) { // spilling IDs and folders
      const a0 = 38.0 + i * 0.3, u = H.seg(t, a0, a0 + 1.3);
      if (u <= 0) continue;
      const x = bx + (R.hash(i) - 0.5) * 1.1 * u, y = by + 0.12 + Math.sin(u * Math.PI) * 0.35 - u * 0.28;
      St.emitRaw(b, (i % 2 ? SH.folder : SH.id).strokes, { model: Mat.chain(Mat.translate(x, y, 0.05), Mat.rotZ((R.hash(i + 3) - 0.5) * 2 * u), Mat.scale(0.16, 0.16, 1)), alpha: 0.9 * (fl * 0.8 + 0.2) });
    }
    // bin chickens: two from the left, one from the right on "free"
    const tf = wt(15, 'free');
    for (let i = 0; i < 3; i++) {
      const t0 = i < 2 ? 38.9 + i * 0.5 : tf - 0.5;
      const w = E.outCubic(H.seg(t, t0, t0 + 1.2));
      const fromR = i === 2, x = fromR ? M.mix(1.6, 0.68, w) : M.mix(-1.7, -0.42 - i * 0.38, w);
      const peck = w > 0.99 ? Math.max(0, Math.sin(t * 6 + i * 2)) * 0.7 : 0;
      St.emitRaw(b, Sh.ibis({ walk: w < 0.99 ? t * 10 + i : 0, peck }).strokes, { model: Mat.chain(Mat.translate(x, -0.16 - i * 0.06, 0.1), Mat.scale((fromR ? 1 : -1) * 0.4, 0.4, 1)), alpha: fl * 0.9 + 0.1 });
    }
    S.neon(b, cam, { intensity: 1.0 });
    // FREE sign (cardboard, marker)
    const up = E.outBack(H.seg(t, tf - 0.3, tf), 2);
    if (up > 0) {
      const m = Mat.chain(Mat.translate(bx + 0.05, by + 0.48, 0.06), Mat.rotZ(0.08), Mat.scale(up * 1.15, up * 1.15, 1));
      S.card(cam, { mode: 'paper', tint: [0.78, 0.6, 0.4], model: m, size: [0.62, 0.34] }, 'over');
      S.text(D.txt('marker', 'FREE', 0.24), { cam, style: 'fill', col: [0.08, 0.06, 0.05], model: Mat.mul(m, Mat.translate(0, -0.02, 0.001)) });
      S.text(D.txt('marker', 'help yourself', 0.06), { cam, style: 'fill', col: [0.08, 0.06, 0.05], model: Mat.mul(m, Mat.translate(0.05, -0.13, 0.001)) });
    }
    D.lyric(S, 14, t, { font: 'hand', size: 0.15, maxW: 1.75, y: 1.15, col: [1, 1, 1], col2: [0, 0, 0], outline: 3, anim: 'pop', hold: 0.3, lineHeight: 1.1 });
    D.lyric(S, 15, t, { font: 'hand', size: 0.15, maxW: 1.75, y: 1.15, col: [1, 0.86, 0.2], col2: [0, 0, 0], outline: 3, anim: 'pop', hold: 0.4, until: 42.35, lineHeight: 1.1 });
    P.fade = H.ramp(t, 42.45, 42.84);
    hud(S, t, 1 - P.fade);
  }

  // ================================================================ CHORUSES: the hook, then three two-line scenes each
  function chorusWorld(S, t, which, hookOn) {
    const k = H.kick(t, 0.14);
    if (which === 2) {
      S.bg('harbour', { u_skyTop: hex('#02030d'), u_skyBot: hex('#14123a'), u_water: hex('#030716'), u_glow: hex('#2a6bff'), u_hor: -0.12, u_refl: 1, u_flash: k * 0.6, u_flashCol: hex('#19e37b'), u_flashPos: [0, 0.4] });
      const hb = S.batch(); // the harbour skyline on the water line
      St.emit(hb, SH.harbour, null, 0, { model: Mat.chain(Mat.translate(0.08, -0.12 + 0.26 * 0.5, 0), Mat.scale(0.5, 0.5, 1)), alpha: hookOn ? 0.5 : 0.32 });
      S.neon(hb, H.flat(), { intensity: 0.85 });
      return;
    }
    const xmas = which === 3;
    // a big sun behind the hook words; after the hook it sinks and dims so the drawings stay readable
    outback(S, t, {
      u_speed: t * 2.2, u_pulse: k, u_road: 1, u_lights: xmas ? 1 : 0, u_hor: -0.5, u_camH: 0.35, u_roll: Math.sin(t * 0.5) * 0.02,
      u_sunY: hookOn ? 0.95 : 0.06, u_sunR: hookOn ? 0.5 : 0.26,
      u_sun1: hookOn ? hex('#ffe14d') : hex('#c99a2c'), u_sun2: hookOn ? hex('#ff5a1f') : hex('#9c2f19'),
      u_skyBot: xmas ? hex('#7a1c3a') : hex('#8a2e18'), u_gridCol: xmas ? hex('#ff3b3b') : hex('#19e37b'),
    });
  }
  // "I've been hacked again, mate / I've been hacked again!" (words stacked above the bloke)
  function hook(S, t, la, lb) {
    const P = S.post, flat = H.flat();
    const iv1 = wt(la, 'ive'), h1 = wt(la, 'hacked'), a1 = wt(la, 'again'), m1 = wt(la, 'mate');
    const iv2 = wt(lb, 'ive'), h2 = wt(lb, 'hacked'), a2 = wt(lb, 'again');
    const end1 = iv2 - 0.1, end2 = lineE(lb) - 0.2;
    // the bloke: phone buzzing, then the facepalm, then the shrug
    const bl = [{ shape: SHX.phone, t: -1 }, { shape: SH.facepalm, t: h1, lead: 0.08, dur: 0.25 }, { shape: SH.shrug, t: h2, lead: 0.08, dur: 0.25 }];
    const [A, B, k] = chainAt(bl, t);
    const bx = 0, by = -0.42, bs = 0.6;
    neonDraw(S, flat, A, B, k, t, { model: Mat.chain(Mat.translate(bx, by + H.kick(t, 0.1) * 0.02, 0), Mat.scale(bs, bs, 1)), intensity: 1.15 });
    if (t < h1) { const b = S.batch(); for (let i = 0; i < 3; i++) { const u = (t * 2.5 + i / 3) % 1; ring(b, bx + 0.29 * bs, by + 0.47 * bs, 0.04 + u * 0.2, [1, 0.3, 0.3], 0.008, 1 - u, 36); } S.neon(b, flat); }
    if (t < end1 + 0.4) {
      word(S, t, 'I’VE BEEN', iv1, { font: 'comic', size: 0.13, y: 1.22, anim: 'pop', st: ST.comicW, until: end1, exitDur: 0.2 });
      word(S, t, 'HACKED', h1, { font: 'chrome', size: 0.44, y: 0.9, anim: 'slam', st: ST.chrome, until: end1, exitDur: 0.2, breathe: 0.05 });
      word(S, t, 'AGAIN,', a1, { font: 'chrome', size: 0.38, y: 0.5, anim: 'drop', st: ST.green, until: end1, exitDur: 0.2 });
      word(S, t, 'MATE', m1, { font: 'comic', size: 0.3, x: 0.1, y: 0.16, anim: 'stamp', rot: -0.09, st: ST.comic, until: end1, exitDur: 0.2, shadow: true });
    }
    if (t >= end1) {
      const sw = Math.sin((t - iv2) * 3) * 0.04;
      word(S, t, 'I’VE BEEN', iv2, { font: 'comic', size: 0.13, y: 1.22, anim: 'pop', st: ST.comicW, until: end2, exitDur: 0.2 });
      word(S, t, 'HACKED', h2, { font: 'chrome', size: 0.5, y: 0.86, anim: 'slam', st: ST.red, rot: 0.05 + sw, until: end2, exitDur: 0.2, breathe: 0.06 });
      word(S, t, 'AGAIN!', a2, { font: 'chrome', size: 0.5, y: 0.36, anim: 'slam', st: ST.gold, rot: -0.04 - sw, until: end2, exitDur: 0.2, breathe: 0.06 });
      P.tint = [1, 0.85 + 0.15 * Math.cos((t - h2) * 12), 0.85 + 0.15 * Math.cos((t - h2) * 12)]; // a red alarm wash
    }
    for (const x of [h1, a1, m1, h2, a2]) glitchHit(P, t, x, x === h1 || x === h2 ? 1 : 0.55);
    chromeFlash(P, t, h1, 0.5); chromeFlash(P, t, h2, 0.5);
    P.zoom = 1 + H.pulse(t, h1, 0.2) * 0.05 + H.pulse(t, h2, 0.2) * 0.05 + H.kick(t, 0.1) * 0.012;
    P.shake = H.shake(H.pulse(t, h1, 0.2) * 1.5 + H.pulse(t, h2, 0.2) * 1.5 + H.pulse(t, m1, 0.15), t);
  }

  // "My identity's been shared / With a million brand-new friends." (the cards fan out, then a crowd fills in below)
  function sharedMillion(S, t, la, lb) {
    const flat = H.flat(), ts = wt(la, 'shared'), tm = wt(lb, 'million'), tf = wt(lb, 'brand');
    topLine(S, la, t); topLine(S, lb, t, { glowCol: [1, 0.75, 0.05] });
    const u = E.inOutCubic(H.seg(t, lineS(lb) - 0.3, lineS(lb) + 0.35));
    const n = 12, fan = E.outCubic(H.seg(t, ts - 0.1, ts + 0.6));
    const cy = M.mix(0.15, 0.66, u), rx = M.mix(0.62, 0.6, u), ry = M.mix(0.6, 0.26, u), sc = M.mix(1, 0.72, u);
    const b = S.batch();
    for (let i = n - 1; i >= 0; i--) {
      if (i && fan <= 0.01) continue;
      const q = (i / n) * M.TAU + t * 0.4;
      const x = i ? Math.cos(q) * rx * fan : 0, y = cy + (i ? Math.sin(q) * ry * fan : 0), r = i ? (R.hash(i) - 0.5) * 0.6 * fan : 0;
      const s = (i ? 0.26 : 0.5) * sc;
      St.emit(b, SH.id, null, 0, { model: Mat.chain(Mat.translate(x, y, -i * 0.01), Mat.rotZ(r), Mat.scale(s, s, 1)), alpha: i ? 0.85 : 1, from: 0, to: H.ramp(t, lineS(la) - 0.3, lineS(la) + 0.4), revealGlobal: true });
    }
    S.neon(b, flat, { intensity: 1.1 });
    if (fan > 0) S.parts(flat, { mode: 'sparkle', t0: ts, count: 220, origin: [0, cy, 0], spread: 1.1, life: 1.2, size: 0.016, seed: 7 });
    if (t < lineS(lb) - 0.35) return;
    // the crowd of new friends: rows receding up the frame, each one popping up at its own moment
    const cb = S.batch(), t1 = tm - 0.35, t2 = tf + 0.5;
    for (let row = 6; row >= 0; row--) {
      const sc2 = 0.27 * (1 - row * 0.1), sp = 0.3 * (1 - row * 0.1), y0 = -0.7 + row * 0.12;
      const cols = Math.floor(1.9 / sp), off = (row % 2) * sp * 0.5;
      for (let c = 0; c < cols; c++) {
        const id = row * 13 + c, ta = M.mix(t1, t2, Math.pow(R.hash(id * 1.37), row ? 1 : 0.4));
        const k = E.outBack(H.seg(t, ta, ta + 0.25), 2);
        if (k <= 0) continue;
        const x = -0.95 + sp * 0.5 + c * sp + off - (row % 2 ? sp * 0.25 : 0);
        if (Math.abs(x) > 0.97) continue;
        const hop = Math.max(0, Math.sin(t * 9 + id * 1.7)) * 0.04 * sc2 / 0.27;
        const sh = id % 3 === 0 ? SH.cheer : id % 3 === 1 ? SHX.wave : SH.bloke;
        const hue = id % 2 ? [1, 0.8, 0.1] : [0.1, 1, 0.45];
        St.emitRaw(cb, sh.strokes, { model: Mat.chain(Mat.translate(x, y0 + hop, 0), Mat.scale(sc2 * k, sc2 * k, 1)), color: hue, alpha: 1 - row * 0.1 });
      }
    }
    S.neon(cb, flat, { intensity: 0.8 });
    const cnt = Math.floor(Math.pow(H.seg(t, tm, tf + 0.6), 2.2) * 1000000);
    if (t > tm) plate(S, 0, 0.26, 2.0, 0.2, 0.6, 'over');
    word(S, t, cnt.toLocaleString('en-AU') + ' NEW FRIENDS', tm, { font: 'news', size: 0.13, y: 0.26, anim: 'pop', st: ST.neonY, maxW: 1.8, top: true });
  }

  // "They've got my date of birth, / They've got my home address," (a dossier that builds up)
  function dossier(S, t, la, lb) {
    const P = S.post, flat = H.flat(), tb = wt(la, 'birth'), th = wt(lb, 'home'), ta = wt(lb, 'address');
    topLine(S, la, t, { glowCol: [1, 0.2, 0.6] }); topLine(S, lb, t, { glowCol: [0.1, 0.65, 1] });
    const u = E.inOutCubic(H.seg(t, lineS(lb) - 0.3, lineS(lb) + 0.25));
    // the birthday cake: big in the middle, then tucked up top-left with its date beside it
    const cx = M.mix(0, -0.52, u), cyy = M.mix(0.25, 0.72, u), cs = M.mix(0.66, 0.36, u);
    neonDraw(S, flat, SH.cake, null, 0, t, { model: Mat.chain(Mat.translate(cx, cyy, 0), Mat.scale(cs, cs, 1)), from: 0, to: H.ramp(t, lineS(la) - 0.35, lineS(la) + 0.4), revealGlobal: true });
    const fb = S.batch();
    for (let i = 0; i < 3; i++) ring(fb, cx + (i - 1) * 0.22 * cs, cyy + 0.62 * cs + Math.sin(t * 20 + i) * 0.005, (0.02 + 0.006 * Math.sin(t * 30 + i * 2)) * cs / 0.62, [1, 0.7, 0.2], 0.012, H.ramp(t, lineS(la) + 0.2, lineS(la) + 0.4), 16);
    S.neon(fb, flat, { intensity: 1.4 });
    word(S, t, '12/03/1984', tb, { font: 'chrome', size: 0.3, x: M.mix(0, 0.4, u), y: M.mix(-0.38, 0.78, u), scale: M.mix(1, 0.52, u), anim: 'slam', st: ST.gold, breathe: 0.04 * (1 - u) });
    word(S, t, 'D.O.B. CONFIRMED', tb + 0.25, { font: 'term', size: 0.09, x: M.mix(0, 0.4, u), y: M.mix(-0.62, 0.6, u), scale: M.mix(1, 0.75, u), anim: 'fade', st: ST.neonG });
    glitchHit(P, t, tb, 0.5);
    if (t < lineS(lb) - 0.3) return;
    // the house, with a map pin dropping onto the roof
    const hy = -0.2, hs = 0.48;
    neonDraw(S, flat, SH.house, null, 0, t, { model: Mat.chain(Mat.translate(0, hy, 0), Mat.scale(hs, hs, 1)), from: 0, to: H.ramp(t, lineS(lb) - 0.2, th + 0.4), revealGlobal: true });
    const d = E.outBounce(H.seg(t, th, th + 0.55));
    if (t > th) {
      const pb = S.batch(), py = M.mix(1.4, hy + 0.78 * hs, d);
      St.emitRaw(pb, [{ p: Sh.pl([[0, 0], [-0.1, 0.16], ...Sh.arc(0, 0.2, 0.1, Math.PI * 1.2, -Math.PI * 0.2, 16), [0.1, 0.16], [0, 0]]), c: C.red, w: 0.016, closed: true }, { p: Sh.circ(0, 0.2, 0.035, 12), c: C.white, w: 0.01, closed: true }], { model: Mat.translate(0, py, 0.01) });
      S.neon(pb, flat, { intensity: 1.4 });
    }
    // the street sign, lettered on "address"
    if (t > ta - 0.15) {
      const L = D.txt('news', '7 GUM TREE CRT', 0.14), L2 = D.txt('news', 'WOOP WOOP NSW 2999', 0.09);
      const k = H.seg(t, ta - 0.15, ta + 0.3);
      S.card(flat, { mode: 'flat', tint: [0.05, 0.4, 0.15], model: Mat.translate(0, -0.74, 0), size: [L.width + 0.22, 0.36], alpha: M.clamp(k * 4) }, 'over');
      S.text(L, { cam: flat, style: 'fill', col: [1, 1, 1], model: Mat.translate(0, -0.68, 0.01), anim: writeOn(k * 1.15, L) });
      S.text(L2, { cam: flat, style: 'fill', col: [1, 1, 1], model: Mat.translate(0, -0.84, 0.01), anim: writeOn(H.seg(t, ta + 0.15, ta + 0.55) * 1.15, L2) });
    }
  }

  // "I'm Australia's latest export, / And I'm selling for much less!" (onto the ship, then the price tag)
  function exportLess(S, t, la, lb, which, end) {
    const P = S.post, flat = H.flat();
    const tl = wt(la, 'latest'), te = wt(la, 'export'), ta = wt(la, 'australia');
    const tm = wt(lb, 'much'), tL = wt(lb, 'less'), ts = wt(lb, 'selling');
    const u = E.inOutCubic(H.seg(t, lineS(lb) - 0.3, lineS(lb) + 0.3));
    const cam = St.camera({ eye: [Math.sin(t * 0.3) * 0.08, 0.05, 3.2], at: [0, 0, 0] });
    // the wharf: a crane lowers a container (the bloke's face on it) onto a ship
    const gy = -0.18 - u * 0.12, ga = 1 - u * 0.45;
    const crX = -0.55, crS = 0.42, tipX = crX + 1.4 * crS, tipY = gy + 0.55 * crS + 0.04;
    const shipX = 0.22 + H.seg(t, te + 0.6, end) * 0.3, shipY = gy - 0.42 + Math.sin(t * 1.6) * 0.01, shS = 0.36;
    const low = E.inOutCubic(H.seg(t, lineS(la) - 0.2, te + 0.1)), slide = E.inOutCubic(H.ramp(t, lineS(la) - 0.2, tl));
    const b = S.batch();
    St.emit(b, SH.crane, null, 0, { model: Mat.chain(Mat.translate(crX, gy, 0), Mat.scale(crS, crS, 1)), alpha: ga });
    St.emit(b, SH.ship, null, 0, { model: Mat.chain(Mat.translate(shipX, shipY, 0), Mat.scale(shS, shS, 1)), alpha: ga });
    const deckY = shipY + 0.62 * shS * 0.55 + 0.42 * 0.26;
    const cx = M.mix(tipX, shipX + 0.05, slide), cy = M.mix(tipY - 0.28, deckY, low);
    St.emitRaw(b, [{ p: [[cx, tipY, 0], [cx, cy + 0.42 * 0.26, 0]], c: C.white, w: 0.005 }], { alpha: ga * (1 - H.seg(t, te + 0.4, te + 0.7)) });
    St.emit(b, SH.container, null, 0, { model: Mat.chain(Mat.translate(cx, cy, 0), Mat.scale(0.26, 0.26, 1)), color: which === 2 ? C.sky : C.red, alpha: ga });
    St.emitRaw(b, Sh.blokeBust().strokes, { model: Mat.chain(Mat.translate(cx, cy - 0.1, 0.01), Mat.scale(0.19, 0.19, 1)), color: C.gold, alpha: ga });
    S.neon(b, cam, { intensity: 1.1 });
    const wEnd = lineS(lb) - 0.15;
    word(S, t, 'I’M AUSTRALIA’S', ta - 0.25, { font: 'comic', size: 0.13, y: 1.22, anim: 'pop', st: ST.comicW, until: wEnd, exitDur: 0.2 });
    word(S, t, 'LATEST', tl, { font: 'chrome', size: 0.34, y: 0.92, anim: 'slam', st: ST.chrome, until: wEnd, exitDur: 0.2 });
    word(S, t, 'EXPORT', te, { font: 'chrome', size: 0.34, y: 0.54, anim: 'slam', st: ST.gold, until: wEnd, exitDur: 0.2 });
    glitchHit(P, t, te, 0.6); chromeFlash(P, t, te, 0.3);
    stamp(S, t, te + 0.15, 'EXPORT GRADE • FRAGILE', 0, -0.78, { size: 0.075, rot: 0.04, col: [1, 0.85, 0.2], neon: true, until: wEnd });
    if (t < lineS(lb) - 0.3) return;
    // the price tag swings in from the top and gets marked down
    topLine(S, lb, t, { glowCol: [1, 0.2, 0.2] });
    const drop = E.outBack(H.seg(t, lineS(lb) - 0.3, lineS(lb) + 0.2), 1.4);
    const sw = Math.sin(t * 3.2) * 0.12 * (1 - H.seg(t, tL, tL + 1.2) * 0.7);
    const m = Mat.chain(Mat.translate(-0.18, M.mix(1.8, 0.55, drop), 0.02), Mat.rotZ(sw - 0.12), Mat.scale(0.78, 0.78, 1));
    neonDraw(S, flat, SH.tag, null, 0, t, { model: m, intensity: 1.2 });
    const tx = Mat.chain(m, Mat.translate(-0.12, 0.08, 0.01));
    S.text(D.txt('chrome', '$99.99', 0.24), Object.assign({ cam: flat, model: tx, alpha: 1 - H.ramp(t, tL, tL + 0.1) * 0.6 }, ST.neonY));
    const k = H.seg(t, tm, tm + 0.18);
    if (k > 0) { const sb = S.batch(); St.emitRaw(sb, [{ p: [[-0.45, -0.07, 0], [-0.45 + 0.68 * k, 0.07, 0]], c: C.red, w: 0.03 }], { model: tx }); S.neon(sb, flat, { intensity: 1.4 }); }
    word(S, t, '2¢', tL, { font: 'chrome', size: 0.55, x: 0.34, y: 0.05, anim: 'stamp', rot: 0.1, st: ST.red, until: end - 0.1, exitDur: 0.15, shadow: true, breathe: 0.06, top: true });
    if (t > tL) { glitchHit(P, t, tL, 0.8); chromeFlash(P, t, tL, 0.4); S.parts(flat, { mode: 'confetti', t0: tL, count: 400, origin: [0.3, 0.2, 0], spread: 1.3, grav: 1.2, life: 2.0, size: 0.02, seed: 11 }); }
    stamp(S, t, nearestBeat(tL + 0.88), 'CLEARANCE', 0, -0.78, { size: 0.16, rot: -0.06, neon: true, col: [1, 0.85, 0.2], until: end - 0.1 });
  }

  // "I don't even need to shop there, / They just get me through a friend."
  function friendScene(S, t, la, lb) {
    const flat = H.flat(), tsh = wt(la, 'shop'), tth = wt(la, 'there'), tf = wt(lb, 'friend'), tg = wt(lb, 'get');
    topLine(S, la, t); topLine(S, lb, t);
    const u = E.inOutCubic(H.seg(t, lineS(lb) - 0.3, lineS(lb) + 0.25));
    const roll = E.outCubic(H.seg(t, lineS(la) - 0.3, tsh + 0.2));
    const tyy = M.mix(0.3, 0.72, u), ts = M.mix(0.62, 0.36, u);
    neonDraw(S, flat, SH.trolley, null, 0, t, { model: Mat.chain(Mat.translate(M.mix(-1.8, -0.1, roll) + u * 0.1, tyy, 0), Mat.scale(ts, ts, 1)) });
    stamp(S, t, tth, 'NEVER SHOPPED HERE', 0, M.mix(-0.22, 0.4, u), { size: 0.13, rot: -0.1, neon: true, s: M.mix(1, 0.6, u) });
    glitchHit(S.post, t, tth, 0.5);
    if (t < lineS(lb) - 0.3) return;
    // the chain: hacker -> Gazza -> you
    const fy = -0.3, fs = 0.32, hk = -0.62, mate = 0, me = 0.62, ly = fy + 0.2;
    const a0 = H.ramp(t, lineS(lb) - 0.3, lineS(lb) + 0.1);
    const b = S.batch();
    St.emitRaw(b, SH.hacker.strokes, { model: Mat.chain(Mat.translate(hk, fy - 0.08, 0), Mat.scale(-fs, fs, 1)), color: C.term, alpha: a0 });
    St.emitRaw(b, SH.cheer.strokes, { model: Mat.chain(Mat.translate(mate, fy, 0), Mat.scale(fs, fs, 1)), color: C.green, alpha: a0 });
    St.emitRaw(b, SH.bloke.strokes, { model: Mat.chain(Mat.translate(me, fy, 0), Mat.scale(fs, fs, 1)), color: C.gold, alpha: a0 });
    const k1 = H.seg(t, tg - 0.1, tg + 0.45), k2 = H.seg(t, tf - 0.15, tf + 0.35);
    const segs = [[k1, hk + 0.2, mate - 0.16], [k2, mate + 0.16, me - 0.12]];
    for (const [k, x0, x1] of segs) {
      if (k <= 0) continue;
      St.emitRaw(b, [{ p: [[x0, ly, 0], [M.mix(x0, x1, k), ly, 0]], c: C.red, w: 0.012 }]);
      if (k < 1) ring(b, M.mix(x0, x1, k), ly, 0.03, [1, 0.3, 0.3], 0.012, 1, 16);
    }
    S.neon(b, flat, { intensity: 1.2 });
    osd(S, 'GAZZA', mate, fy - 0.38, 0.08, a0, [0.6, 1, 0.7], 'term', 'center');
    osd(S, '(mate since Year 7)', mate, fy - 0.46, 0.055, a0, [0.6, 1, 0.7], 'term', 'center');
    osd(S, 'YOU', me, fy - 0.38, 0.08, a0, [1, 0.9, 0.4], 'term', 'center');
    osd(S, '???', hk, fy - 0.38, 0.08, a0, [0.4, 1, 0.5], 'term', 'center');
    stamp(S, t, tf, 'HACKED VIA A MATE', 0, -0.86, { size: 0.1, rot: 0.04, neon: true });
  }

  // "I'm getting breach notifications / Instead of Christmas cards from friends."
  function breachmas(S, t, la, lb) {
    const flat = H.flat(), tn = wt(la, 'breach'), tc = wt(lb, 'christmas');
    topLine(S, la, t, { glowCol: [1, 0.2, 0.2] }); topLine(S, lb, t, { glowCol: [0.1, 1, 0.45] });
    const u = E.inOutCubic(H.seg(t, lineS(lb) - 0.3, lineS(lb) + 0.3));
    const lx = M.mix(0, -0.5, u), ly = M.mix(-0.25, -0.42, u), ls = M.mix(0.62, 0.42, u);
    const b = S.batch();
    St.emit(b, SH.letterbox, null, 0, { model: Mat.chain(Mat.translate(lx, ly, 0), Mat.scale(ls, ls, 1)) });
    const n = Math.floor(H.seg(t, tn - 0.3, lineE(la) + 0.3) * 24);
    for (let i = 0; i < n; i++) {
      const t0 = tn - 0.3 + i * 0.075, v = H.seg(t, t0, t0 + 0.8);
      const tx = lx + (R.hash(i + 9) - 0.5) * 1.3 * ls, ty = ly - 0.62 * ls + R.hash(i + 4) * 0.35 * ls;
      const x = M.mix((R.hash(i) - 0.5) * 1.8, tx, v), y = M.mix(1.9, ty, E.outBounce(v));
      St.emitRaw(b, SH.envelope.strokes, { model: Mat.chain(Mat.translate(x, y, 0.02), Mat.rotZ((R.hash(i + 2) - 0.5) * 1.2), Mat.scale(0.2 * ls / 0.62, 0.2 * ls / 0.62, 1)), color: i % 2 ? C.white : C.gold });
    }
    S.neon(b, flat, { intensity: 1.1 });
    word(S, t, 'NOTICE OF', tn, { font: 'news', size: 0.12, y: 0.78, rot: 0.05, anim: 'stamp', st: ST.neonR, until: lineS(lb) - 0.1, exitDur: 0.2 });
    word(S, t, 'DATA BREACH', tn + 0.12, { font: 'news', size: 0.2, y: 0.58, rot: 0.05, anim: 'stamp', st: ST.neonR, until: lineS(lb) - 0.1, exitDur: 0.2 });
    if (t < lineS(lb) - 0.3) return;
    // a Christmas tree hung with breach letters and bells
    const tb = S.batch(), tX = 0.32, tY = -0.3, tS = 0.56;
    St.emit(tb, SH.tree, null, 0, { model: Mat.chain(Mat.translate(tX, tY, 0), Mat.scale(tS, tS, 1)), color: C.green, from: 0, to: H.ramp(t, lineS(lb) - 0.2, lineS(lb) + 0.4), revealGlobal: true });
    for (let i = 0; i < 7; i++) {
      const x = tX + (R.hash(i * 2.2) - 0.5) * 0.7 * tS * (1 - (i / 7) * 0.6), y = tY - 0.45 * tS + (i / 7) * 1.1 * tS;
      St.emitRaw(tb, (i % 2 ? SH.bell : SH.envelope).strokes, { model: Mat.chain(Mat.translate(x, y, 0.01), Mat.rotZ(Math.sin(t * 3 + i) * 0.2), Mat.scale(0.1, 0.1, 1)), color: i % 2 ? C.gold : C.red, alpha: H.ramp(t, lineS(lb) + i * 0.1, lineS(lb) + i * 0.1 + 0.2) });
    }
    St.emitRaw(tb, [{ p: Sh.star(tX, tY + 0.92 * tS + 0.05, 0.08, 0.035), c: C.gold, w: 0.014, closed: true }], { alpha: H.ramp(t, lineS(lb) + 0.3, lineS(lb) + 0.5) });
    S.neon(tb, flat, { intensity: 1.2 });
    word(S, t, 'MERRY', tc, { font: 'surf', size: 0.24, y: 0.82, anim: 'pop', st: ST.neonY, rot: -0.06 });
    word(S, t, 'BREACHMAS', tc + 0.25, { font: 'chrome', size: 0.3, y: 0.5, anim: 'slam', st: ST.red, rot: -0.06, maxW: 1.66 });
  }

  // "I've got free credit monitoring / For all eternity," (the 12 months gets crossed out)
  function eternityScene(S, t, la, lb) {
    const P = S.post, flat = H.flat(), tf = wt(la, 'free'), te = wt(lb, 'eternity');
    topLine(S, la, t, { glowCol: [1, 0.75, 0.05] }); topLine(S, lb, t, { glowCol: [0.6, 0.3, 1] });
    const u = E.inOutCubic(H.seg(t, lineS(lb) - 0.3, lineS(lb) + 0.25));
    const m = Mat.chain(Mat.translate(0, M.mix(0.1, 0.42, u), 0), Mat.scale(M.mix(1.0, 0.9, u), M.mix(1.0, 0.9, u), 1));
    neonDraw(S, flat, SH.cert, null, 0, t, { model: m, color: C.gold, from: 0, to: H.ramp(t, lineS(la) - 0.35, tf + 0.2), revealGlobal: true });
    if (t > tf - 0.1) {
      S.text(D.txt('chrome', 'CERTIFICATE OF', 0.06), Object.assign({ cam: flat, model: Mat.mul(m, Mat.translate(0, 0.33, 0.01)) }, ST.neonY));
      const L = D.txt('comic', 'FREE CREDIT', 0.15), L2 = D.txt('comic', 'MONITORING', 0.15);
      S.text(L, Object.assign({ cam: flat, model: Mat.mul(m, Mat.translate(0, 0.17, 0.01)), anim: writeOn(H.seg(t, tf - 0.1, tf + 0.35) * 1.15, L) }, ST.comicW));
      S.text(L2, Object.assign({ cam: flat, model: Mat.mul(m, Mat.translate(0, 0.01, 0.01)), anim: writeOn(H.seg(t, tf + 0.2, tf + 0.6) * 1.15, L2) }, ST.comicW));
      const Lv = D.txt('hand', 'valid for 12 months*', 0.075);
      S.text(Lv, Object.assign({ cam: flat, model: Mat.mul(m, Mat.translate(0, -0.17, 0.01)), alpha: H.ramp(t, tf + 0.6, tf + 0.9) }, ST.neonC));
      S.text(D.txt('corp', '*of your data being on the dark web', 0.035), Object.assign({ cam: flat, model: Mat.mul(m, Mat.translate(0, -0.42, 0.01)), alpha: H.ramp(t, tf + 1.0, tf + 1.3) }, ST.white));
      // on "eternity": "12 months" is struck out and an infinity sign written over it
      const k = H.seg(t, te - 0.1, te + 0.2);
      if (k > 0) {
        const sb = S.batch(), x0 = 0.02 - 0.0, w = 0.42;
        St.emitRaw(sb, [{ p: [[x0, -0.17, 0], [x0 + w * k, -0.15, 0]], c: C.red, w: 0.022 }], { model: m });
        St.emitRaw(sb, [{ p: lemniscate(0.24, -0.06, 0.16), c: C.gold, w: 0.02, closed: true }], { model: m, to: E.outCubic(H.seg(t, te + 0.1, te + 0.55)) });
        S.neon(sb, flat, { intensity: 1.4 });
      }
    }
    if (t < lineS(lb) - 0.3) return;
    // an hourglass that keeps turning, inside a big infinity loop
    const spin = E.inOutCubic(H.seg(t, te, te + 0.6)) * Math.PI + Math.max(0, t - te - 0.6) * 0.8;
    neonDraw(S, flat, SH.hourglass, null, 0, t, { model: Mat.chain(Mat.translate(-0.4, -0.55, 0), Mat.rotZ(spin), Mat.scale(0.42, 0.42, 1)), color: C.sky, from: 0, to: H.ramp(t, lineS(lb) - 0.2, lineS(lb) + 0.3), revealGlobal: true });
    const k = H.seg(t, te, te + 0.5);
    if (k > 0) {
      const b = S.batch();
      St.emitRaw(b, [{ p: lemniscate(0.0, -0.55, 0.72), c: C.gold, w: 0.035, closed: true }], { to: E.outCubic(k) });
      S.neon(b, flat, { intensity: 1.3 });
      P.fb = { amt: 0.45, zoom: 1.01, rot: 0.004, decay: 0.85, hue: 0.01, dx: 0, dy: 0, mode: 0 };
    }
  }

  // "And a lovely little email / Saying how much they value me!"
  function valueScene(S, t, la, lb, end) {
    const P = S.post, flat = H.flat(), te = wt(la, 'email'), tv = wt(lb, 'value'), tm = wt(lb, 'me');
    topLine(S, la, t, { glowCol: [1, 0.4, 0.7] }); topLine(S, lb, t, { glowCol: [1, 0.2, 0.5] });
    const pop = E.outBack(H.seg(t, lineS(la) - 0.3, lineS(la) + 0.05), 1.6);
    if (pop > 0) {
      const m = uiWin(S, flat, 0, 0.44, 1.86, 1.0, { title: 'Inbox (1,284)', model: Mat.scale(pop, pop, 1), barCol: hex('#d1356b') });
      const lines = [['corpB', 'From: noreply@totally-legit.example', 0.045, 0.3], ['corpK', 'Subject: We value you <3', 0.065, 0.19], ['corp', 'Dear Valued Customer,', 0.05, 0.05], ['corp', 'Your data was involved in a small,', 0.046, -0.04], ['corp', 'enormous incident. Please enjoy', 0.046, -0.11], ['corp', 'this voucher as a token of our thanks:', 0.046, -0.18]];
      lines.forEach(([f, s, z, y], i) => {
        const L = D.txt(f, s, z, { align: 'left' });
        const k = H.seg(t, te - 0.5 + i * 0.2, te - 0.1 + i * 0.2);
        S.text(L, { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.84, y, 0.01)), anim: (g) => (g.cx / Math.max(L.width, 0.01) < k ? {} : null) });
      });
      if (t > te + 1.0) button(S, flat, m, 0, -0.36, 0.86 * E.outBack(H.seg(t, te + 1.0, te + 1.25), 2), 0.15, '$0.02 VOUCHER', { col: hex('#0d9c55') });
    }
    if (t < lineS(lb) - 0.3) return;
    // a beating heart, worth two cents
    const beat = 1 + H.beat(t, 0.12) * 0.12 + H.pulse(t, tv, 0.2) * 0.25;
    const hk = E.outBack(H.seg(t, lineS(lb) - 0.3, lineS(lb) + 0.1), 2);
    neonDraw(S, flat, SH.heart, null, 0, t, { model: Mat.chain(Mat.translate(0, -0.5, 0), Mat.scale(0.95 * beat * hk, 0.95 * beat * hk, 1)), color: C.pink, intensity: 1.3 });
    word(S, t, '$0.02', tv, { font: 'chrome', size: 0.2, y: -0.48, anim: 'pop', st: ST.gold, until: end - 0.05, exitDur: 0.1 });
    stamp(S, t, tm, 'VALUED', 0.3, -0.14, { size: 0.14, rot: -0.12, neon: true, until: end - 0.05 });
    if (t > tm) S.parts(flat, { mode: 'confetti', t0: tm, count: 300, origin: [0, -0.4, 0], spread: 1.2, grav: 1.0, life: 1.5, size: 0.018, seed: 21 });
  }

  const CHORUS = {
    1: { L0: 16, t0: 42.85, end: 58.62, groups: [[18, 19, sharedMillion], [20, 21, dossier], [22, 23, exportLess]] },
    2: { L0: 40, t0: 87.53, end: 101.98, groups: [[42, 43, friendScene], [44, 45, dossier], [46, 47, exportLess]] },
    3: { L0: 64, t0: 150.80, end: 165.04, groups: [[66, 67, breachmas], [68, 69, eternityScene], [70, 71, valueScene]] },
  };
  // each two-line scene starts on the beat nearest its first line (never early enough to clip the line before)
  const groupStart = (li) => { const b = nearestBeat(lineS(li) - 0.12); return Math.max(b, lineE(li - 1) - 0.12); };
  function chorus(S, t, which) {
    const P = S.post, C0 = CHORUS[which];
    P.bloom = 0.75; P.bloomThresh = 0.62; P.vig = 0.45; P.grain = 0.04; P.sat = 1.12; P.ca = 0.0015; P.contrast = 1.05;
    const hookOn = t < groupStart(C0.L0 + 2);
    chorusWorld(S, t, which, hookOn);
    P.flash = [1, 1, 1, H.pulse(t, C0.t0, 0.15) * 0.6];
    if (hookOn) hook(S, t, C0.L0, C0.L0 + 1);
    else {
      let g = 0;
      for (let i = 0; i < C0.groups.length; i++) if (t >= groupStart(C0.groups[i][0])) g = i;
      const [la, lb, fn] = C0.groups[g];
      S.cut('c' + la);
      fn(S, t, la, lb, which === 3 ? C0.end : which, C0.end);
      const gs = groupStart(la);
      P.zoom = 1 + H.pulse(t, gs, 0.25) * 0.05 + H.pulse(t, lineS(lb), 0.2) * 0.025 + H.kick(t, 0.1) * 0.012;
      P.flash = [1, 1, 1, Math.max(P.flash[3], H.pulse(t, gs, 0.12) * 0.35)];
    }
    hud(S, t);
  }

  // ================================================================ VERSE 2 58.62 – 73.51: the post (kraft parcel paper)
  // five drawings for eight lines, so each one holds for two or three seconds
  let V2;
  const KRAFT = [0.8, 0.63, 0.43], BROWN = [0.18, 0.1, 0.05];
  function verse2(S, t) {
    const P = S.post;
    P.bloom = 0.35; P.bloomThresh = 0.85; P.vig = 0.55; P.grain = 0.07; P.sat = 1.05; P.contrast = 1.08;
    P.inkCol = BROWN; P.inkAmt = 0.95;
    paperBg(S, 1, { paper: KRAFT, vig: 0.45, lines: 0, halftone: 0, tint2: [0.7, 0.52, 0.34] });
    const cam = St.camera({ eye: [Math.sin(t * 0.3) * 0.12, Math.sin(t * 0.21) * 0.06, 3.05], at: [0, 0, 0], roll: Math.sin(t * 0.25) * 0.01 });
    P.flash = [1, 1, 1, H.pulse(t, 58.62, 0.12) * 0.5];
    // a shipping label across the top carries the sung line
    S.card(cam, { mode: 'paper', tint: [0.98, 0.97, 0.94], model: Mat.chain(Mat.translate(0, 1.18, 0), Mat.rotZ(-0.015)), size: [1.9, 0.5] }, 'scene');
    S.text(D.txt('term', 'PRIORITY • SIGNATURE NOT REQUIRED', 0.045), { cam, style: 'fill', col: [0.6, 0.1, 0.1], model: Mat.chain(Mat.rotZ(-0.015), Mat.translate(0, 0.98, 0.001)), alpha: 0.85 });
    const li = D.lineIndexAt(t, 0.25);
    if (li >= 24 && li <= 31) D.lyric(S, li, t, { font: 'news', size: 0.12, maxW: 1.72, y: 1.19, cam, col: BROWN, anim: 'slam', hold: 0.15, model: Mat.rotZ(-0.015), lineHeight: 1.05 });
    // the drawing morphs through the verse
    const [A, B, k, ci] = chainAt(V2, t);
    const vi = chainIdx(V2, t);
    const sA = V2[ci].s, sB = B ? V2[ci + 1].s : sA, sc = M.mix(sA, sB, E.inOutCubic(k));
    const cy = 0.12;
    const dm = Mat.chain(Mat.translate(0, cy, 0), Mat.scale(sc, sc, 1));
    const b = S.batch();
    St.emit(b, A, B, k, { model: dm, time: t, jitter: 0.005, passes: 2, swirl: 0.3, stagger: 0.45 });
    S.ink(b, cam);
    const mk = S.batch();
    const SY = -0.62; // stamps sit under the drawing
    if (vi === 0) { // the van shudders and smokes on "trouble"
      const tt = wt(24, 'trouble');
      if (t > tt) for (let i = 0; i < 4; i++) { const u = H.seg(t, tt + i * 0.1, tt + i * 0.1 + 0.9); if (u > 0 && u < 1) ring(mk, -0.7 * sc - u * 0.3, cy - 0.2 + u * 0.15, 0.05 + u * 0.08, [0.35, 0.3, 0.3], 0.01, 1 - u, 20); }
      stamp(S, t, tt, 'TROUBLE', 0, SY, { cam, size: 0.22, rot: -0.08 });
      P.shake = H.shake(H.pulse(t, tt, 0.4) * 1.2, t);
    }
    if (vi === 1) { // files burst out of the cabinet, then zip off on "quickly"
      const te = wt(25, 'exposed'), tq = wt(26, 'quickly');
      for (let i = 0; i < 9; i++) {
        const t0 = te + i * 0.08, u = H.seg(t, t0, t0 + 0.7), zip = E.inExpo(H.seg(t, tq - 0.5 + i * 0.05, tq + 0.3 + i * 0.05));
        if (u <= 0) continue;
        const x = Math.cos(i * 0.7) * 0.7 * u + zip * 2.6, y = cy + 0.1 + Math.sin(u * Math.PI) * 0.45 + (i % 3) * 0.14 - 0.25;
        St.emitRaw(mk, SH.folder.strokes, { model: Mat.chain(Mat.translate(x, y, 0.02), Mat.rotZ((R.hash(i) - 0.5) * 1.5 * (1 - zip)), Mat.scale(0.2, 0.2, 1)), color: i % 2 ? [0.85, 0.15, 0.12] : [0.12, 0.3, 0.8] });
        if (zip > 0.02) for (let s = 0; s < 3; s++) St.emitRaw(mk, [{ p: [[x - 0.1 - zip * 0.7, y - 0.05 + s * 0.05, 0], [x - 0.1, y - 0.05 + s * 0.05, 0]], c: BROWN, w: 0.006 }]);
      }
      stamp(S, t, te, 'EXPOSED', 0, SY, { cam, size: 0.22, rot: 0.06, until: tq - 0.1 });
      word(S, t, 'ZOOOM!', tq, { font: 'comic', size: 0.26, y: SY, anim: 'right', st: ST.comicR, rot: -0.06, cam });
    }
    if (vi === 2) { // nobody knows: three question marks
      for (let i = 0; i < 3; i++) word(S, t, '?', wt(27, 'nobody') + 0.2 + i * 0.22, { font: 'marker', size: 0.34, x: -0.5 + i * 0.5, y: cy + 0.82 * sc + 0.16 + (i % 2) * 0.1, anim: 'pop', rot: (i - 1) * 0.25, st: { style: 'fill', col: [0.12, 0.3, 0.8], col2: [0.12, 0.3, 0.8], outline: 0, glow: 0 }, cam });
      word(S, t, 'NOBODY KNOWS', wt(27, 'knows'), { font: 'marker', size: 0.16, y: SY, anim: 'pop', rot: -0.04, st: { style: 'fill', col: [0.12, 0.3, 0.8], col2: [0.12, 0.3, 0.8], outline: 0, glow: 0 }, cam });
    }
    if (vi === 3) { // "sorry we missed you" card on the door while he's standing right there
      const tp = wt(28, 'parcels'), td = wt(29, 'door');
      const k2 = E.outBack(H.seg(t, tp, tp + 0.25), 2);
      if (k2 > 0) {
        const m = Mat.chain(dm, Mat.translate(-0.5, 0.5, 0.02), Mat.rotZ(0.1), Mat.scale(k2 * 1.35, k2 * 1.35, 1));
        S.card(cam, { mode: 'paper', tint: [1, 0.95, 0.4], model: m, size: [0.8, 0.5] }, 'over');
        S.text(D.txt('corpK', 'SORRY WE', 0.09), { cam, style: 'fill', col: [0.75, 0.1, 0.1], model: Mat.mul(m, Mat.translate(0, 0.11, 0.001)) });
        S.text(D.txt('corpK', 'MISSED YOU!', 0.09), { cam, style: 'fill', col: [0.75, 0.1, 0.1], model: Mat.mul(m, Mat.translate(0, -0.01, 0.001)) });
        S.text(D.txt('hand', 'you were home', 0.06), { cam, style: 'fill', col: BROWN, model: Mat.mul(m, Mat.translate(0, -0.14, 0.001)) });
      }
      word(S, t, 'KNOCK KNOCK', td - 0.35, { font: 'comic', size: 0.16, y: SY, anim: 'pop', st: ST.comicW, rot: 0.05, cam });
    }
    if (vi === 4) { // personal information parcelled up and sent express to Singapore
      const tp = wt(30, 'personal'), te = wt(31, 'express'), ts = wt(31, 'singapore');
      const drop = E.outBounce(H.seg(t, tp, tp + 0.6));
      const syd = Sh.proj(...Sh.CITIES.Sydney), sg = [-0.85, 0.72, 0];
      const kp = E.inOutCubic(H.seg(t, te - 0.1, ts + 0.15));
      const path = [];
      for (let i = 0; i <= 40; i++) { const u = (i / 40) * kp; path.push([M.mix(syd[0], sg[0], u), M.mix(syd[1], sg[1], u) + Math.sin(u * Math.PI) * 0.35, 0]); }
      const idS = 0.3 * (1 - kp * 0.6);
      const tip = kp > 0 ? path[path.length - 1] : [syd[0], M.mix(1.5, syd[1] + 0.1, drop), 0], prev = path[Math.max(0, path.length - 3)];
      if (t > tp) St.emitRaw(mk, SH.id.strokes, { model: Mat.chain(dm, Mat.translate(tip[0], tip[1], 0.02), Mat.scale(idS, idS, 1)), color: [0.12, 0.3, 0.8] });
      if (kp > 0) {
        St.emitRaw(mk, [{ p: path, c: [0.85, 0.15, 0.12], w: 0.012 }], { model: dm });
        St.emitRaw(mk, SH.plane.strokes, { model: Mat.chain(dm, Mat.translate(tip[0], tip[1] + 0.12, 0.02), Mat.rotZ(Math.atan2(tip[1] - prev[1], tip[0] - prev[0])), Mat.scale(0.22, 0.22, 1)), color: [0.85, 0.15, 0.12] });
      }
      stamp(S, t, nearestBeat(tp + 0.6), 'PERSONAL', 0, SY, { cam, size: 0.2, rot: -0.06, until: te - 0.1 });
      stamp(S, t, te, 'EXPRESS', -0.25, SY + 0.05, { cam, size: 0.2, rot: 0.08 });
      word(S, t, 'SINGAPORE!', ts, { font: 'comic', size: 0.17, x: 0.15, y: SY - 0.2, anim: 'pop', st: ST.comicR, rot: -0.05, maxW: 1.1, cam });
    }
    S.solid(mk, cam, { minPx: 1.3 });
    hud(S, t);
  }

  // ================================================================ VERSE 3 73.51 – 87.53: the departures board
  const BOARD = { cx: 0, cy: 0.95, w: 1.86, h: 1.0, cols: 14, rows: 4 };
  const FLAPCH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  function flapRow(S, str, r, t, t0, col) {
    const cw = BOARD.w / BOARD.cols, ch = BOARD.h / BOARD.rows;
    const y = BOARD.cy + BOARD.h / 2 - (r + 0.5) * ch;
    const s = str.toUpperCase().slice(0, BOARD.cols);
    const off = Math.floor((BOARD.cols - s.length) / 2);
    for (let c = 0; c < BOARD.cols; c++) {
      const target = c >= off && c < off + s.length ? s[c - off] : ' ';
      const settle = t0 + 0.08 + (c - off) * 0.016 + R.hash(c * 3.1 + r) * 0.08;
      let chr = target, flip = 0;
      if (t < t0) continue;
      if (t < settle && target !== ' ') { chr = FLAPCH[Math.floor(R.hash(c + r * 31 + Math.floor(t * 28) * 7.7) * FLAPCH.length)]; flip = (t * 28) % 1; }
      if (chr === ' ') continue;
      const L = D.txt('news', chr, ch * 0.6);
      const sy = flip ? Math.abs(Math.cos(flip * Math.PI)) : 1;
      S.text(L, { cam: H.flat(), style: 'fill', col: col || [0.97, 0.95, 0.85], col2: [0, 0, 0], model: Mat.chain(Mat.translate(BOARD.cx - BOARD.w / 2 + (c + 0.5) * cw, y, 0), Mat.scale(1, sy, 1)) });
    }
  }
  function splitRows(str, n, rows) {
    const out = [];
    let rest = str;
    for (let r = 0; r < rows; r++) {
      if (rest.length <= n || r === rows - 1) { out.push(rest.slice(0, n)); rest = ''; continue; }
      let k = rest.lastIndexOf(' ', n);
      if (k < 0) k = n;
      out.push(rest.slice(0, k)); rest = rest.slice(k + 1);
    }
    return out;
  }
  const STATUS = { 32: ['DELAYED', [1, 0.3, 0.25]], 33: ['DEPARTED', [1, 0.85, 0.2]], 34: ['ON HOLIDAY', [0.3, 1, 0.5]], 35: ['NOT YOU', [1, 0.3, 0.25]], 36: ['IN TRANSIT', [1, 0.85, 0.2]], 37: ['AT HOME', [0.3, 1, 0.5]], 38: ['POSTCARD', [0.4, 0.8, 1]], 39: ['UNKNOWN', [1, 0.3, 0.25]] };
  function verse3(S, t) {
    const P = S.post, flat = H.flat();
    P.bloom = 0.7; P.bloomThresh = 0.6; P.vig = 0.5; P.grain = 0.05; P.sat = 1.15; P.ca = 0.001;
    S.bg('flaps', { u_rect: [BOARD.cx, BOARD.cy, BOARD.w, BOARD.h], u_rows: BOARD.rows, u_cols: BOARD.cols, u_frame: [1, 0.75, 0.1] });
    P.flash = [1, 1, 1, H.pulse(t, 73.51, 0.12) * 0.4];
    S.text(D.txt('corpK', 'DEPARTURES', 0.065, { tracking: 0.3 }), { cam: flat, style: 'fill', col: [1, 0.8, 0.1], glow: 3, glowCol: [1, 0.6, 0.0], model: Mat.translate(0.28, BOARD.cy + BOARD.h / 2 + 0.07, 0) });
    const li = M.clamp(D.lineIndexAt(t, 0.3), 32, 39);
    const str = D.display(li).replace(/[‘’]/g, '').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase();
    const rows = splitRows(str, BOARD.cols, 3);
    const t0 = lineS(li) - 0.3;
    rows.forEach((r, i) => flapRow(S, r, i, t, t0 + i * 0.1));
    const st = STATUS[li];
    const blink = t > t0 + 0.9 && Math.floor(t * 3) % 2 ? 0.55 : 1;
    flapRow(S, st[0], 3, t, t0 + 0.25, st[1].map((v) => v * blink));
    // lower half: the story in neon, one picture per pair of lines
    const b = S.batch();
    const cam = St.camera({ eye: [Math.sin(t * 0.3) * 0.08, -0.05, 3], at: [0, -0.05, 0] });
    if (li <= 33) { // the plane takes off; the passport follows it
      const f = H.seg(t, 73.3, 77.6);
      const ti = wt(32, 'incident'), shk = H.seg(t, ti, 75.6) * (1 - H.seg(t, 75.6, 75.9));
      const px = M.mix(-1.5, 1.6, f), py = -0.25 + f * 0.35 + Math.sin(f * 9) * 0.04 + Math.sin(t * 13) * 0.04 * shk;
      St.emit(b, SH.plane, null, 0, { model: Mat.chain(Mat.translate(px, py, 0), Mat.rotZ(0.15 + Math.sin(t * 13) * 0.25 * shk), Mat.scale(0.42, 0.42, 1)), color: C.white });
      for (let i = 0; i < 6; i++) { const u = (t * 1.5 + i / 6) % 1; ring(b, px - 0.3 - u * 0.5, py - 0.05 - u * 0.08, 0.03 + u * 0.05, [0.6, 0.6, 0.6], 0.008, (1 - u) * shk, 16); }
      if (li === 33) {
        const k = H.seg(t, wt(33, 'details'), 77.3);
        St.emit(b, SH.passport, null, 0, { model: Mat.chain(Mat.translate(M.mix(-0.3, px - 0.2, k), M.mix(-0.6, py, k), 0.02), Mat.rotZ(k * 6), Mat.scale(0.36 * (1 - k * 0.5), 0.36 * (1 - k * 0.5), 1)), color: C.sky });
        stamp(S, t, wt(33, 'abroad'), 'ABROAD', 0, -0.72, { size: 0.16, neon: true, rot: 0.08 });
      }
    } else if (li <= 35) { // the holiday the passport had without me
      const sway = Math.sin(t * 1.2) * 0.04;
      St.emit(b, SH.palm, null, 0, { model: Mat.chain(Mat.translate(-0.6, -0.4, 0), Mat.rotZ(sway), Mat.scale(0.44, 0.44, 1)), color: C.green, from: 0, to: H.ramp(t, 77.1, 77.6), revealGlobal: true });
      St.emit(b, SH.sun, null, 0, { model: Mat.chain(Mat.translate(0.52, 0.15, 0), Mat.rotZ(t * 0.4), Mat.scale(0.26, 0.26, 1)), color: C.gold });
      St.emit(b, SH.deckchair, null, 0, { model: Mat.chain(Mat.translate(0.1, -0.52, 0), Mat.scale(0.62, 0.62, 1)), color: C.red });
      St.emit(b, SH.passport, null, 0, { model: Mat.chain(Mat.translate(0.05, -0.42, 0.01), Mat.rotZ(0.6), Mat.scale(0.22, 0.22, 1)), color: C.sky });
      St.emitRaw(b, [{ p: Sh.pl([[-0.06, -0.34], [0.0, -0.32], [0.05, -0.34]]), c: C.white, w: 0.008 }, { p: Sh.circ(-0.1, -0.35, 0.035, 12), c: C.white, w: 0.008, closed: true }, { p: Sh.circ(0.09, -0.35, 0.035, 12), c: C.white, w: 0.008, closed: true }]);
      const wv = []; for (let i = 0; i <= 40; i++) { const x = -1.0 + i * 0.05; wv.push([x, -0.86 + Math.sin(x * 6 + t * 2) * 0.03, 0]); }
      St.emitRaw(b, [{ p: wv, c: C.sky, w: 0.012 }]);
      if (li === 35) {
        const ta = wt(35, 'afford');
        word(S, t, '$12,499 pp', wt(35, 'that'), { font: 'news', size: 0.14, x: 0.3, y: -0.12, anim: 'pop', st: ST.neonY, maxW: 0.8 });
        if (t > ta) { const k = H.seg(t, ta, ta + 0.15); St.emitRaw(b, [{ p: [[-0.08, -0.17, 0], [-0.08 + 0.76 * k, -0.07, 0]], c: C.red, w: 0.025 }]); }
      }
    } else if (li <= 37) { // split: the passport in Paris | me mowing the lawn at home
      St.emitRaw(b, [{ p: [[0, -0.95, 0], [0, 0.22, 0]], c: C.white, w: 0.006, a: 0.6 }]);
      St.emit(b, SH.eiffel, null, 0, { model: Mat.chain(Mat.translate(-0.55, -0.45, 0), Mat.scale(0.4, 0.4, 1)), color: C.gold, from: 0, to: H.ramp(t, 80.4, 81.0), revealGlobal: true });
      const hop = Math.abs(Math.sin(t * 5)) * 0.05;
      St.emit(b, SH.passport, null, 0, { model: Mat.chain(Mat.translate(-0.22, -0.68 + hop, 0), Mat.rotZ(Math.sin(t * 5) * 0.15), Mat.scale(0.2, 0.2, 1)), color: C.sky });
      S.text(D.txt('surf', 'Paris', 0.11), Object.assign({ cam: flat, model: Mat.translate(-0.5, 0.08, 0) }, ST.neonY));
      const t2 = lineS(37) - 0.3, mw = H.seg(t, t2, 86.0);
      S.text(D.txt('surf', 'Woop Woop', 0.1), Object.assign({ cam: flat, model: Mat.translate(0.46, 0.08, 0), alpha: H.ramp(t, 80.6, 81.0) }, ST.neonG));
      const bx = 0.28 + mw * 0.22;
      St.emit(b, t > t2 ? SHX.mow : SH.bloke, null, 0, { model: Mat.chain(Mat.translate(bx, -0.45, 0), Mat.scale(0.38, 0.38, 1)), color: C.gold, from: 0, to: H.ramp(t, 80.6, 81.2), revealGlobal: true });
      if (t > t2) {
        St.emit(b, SH.mower, null, 0, { model: Mat.chain(Mat.translate(bx + 0.32, -0.62, 0), Mat.scale(0.24, 0.24, 1)), color: C.red });
        S.parts(flat, { mode: 'sparks', t0: t2, count: 200, origin: [bx + 0.25, -0.75, 0], origin2: [bx + 0.4, -0.75, 0], spread: 0.3, grav: 1.6, life: 0.6, size: 0.012, seed: 4 });
      }
    } else { // the postcard: front, then the back
      const tw = wt(39, 'wherever');
      const fl = E.inOutCubic(H.seg(t, tw - 0.3, tw + 0.2));
      const back = fl > 0.5;
      const m = Mat.chain(Mat.translate(0, -0.38, 0), Mat.rotY(fl * Math.PI + (back ? Math.PI : 0)), Mat.rotZ(-0.05), Mat.scale(0.64, 0.64, 1));
      const k0 = E.outBack(H.seg(t, lineS(38) - 0.3, lineS(38) + 0.1), 1.5);
      if (k0 > 0) {
        const mm = Mat.mul(m, Mat.scale(k0, k0, 1));
        S.card(flat, { mode: 'paper', tint: back ? [0.98, 0.96, 0.9] : [0.3, 0.75, 0.95], model: mm, size: [2.8, 1.75] }, 'over');
        if (!back) {
          S.text(D.txt('surf', 'Greetings from', 0.2), { cam: flat, style: 'fill', col: [1, 1, 1], col2: [0, 0, 0], outline: 3, model: Mat.mul(mm, Mat.translate(0, 0.45, 0.001)) });
          S.text(D.txt('chrome', 'OVERSEAS!', 0.42), Object.assign({ cam: flat, model: Mat.mul(mm, Mat.translate(0, -0.05, 0.001)) }, ST.chrome));
          S.text(D.txt('hand', '(somewhere nice)', 0.12), { cam: flat, style: 'fill', col: [1, 1, 1], model: Mat.mul(mm, Mat.translate(0.5, -0.55, 0.001)) });
        } else {
          S.text(D.txt('hand', 'Having a great time!\nWish you were here.\nLove, your passport xx', 0.13, { align: 'left' }), { cam: flat, style: 'fill', col: [0.12, 0.2, 0.5], model: Mat.mul(mm, Mat.translate(-1.25, 0.45, 0.001)) });
          S.text(D.txt('term', 'TO: B. BATTLER\n7 GUM TREE CRT\nWOOP WOOP NSW', 0.1, { align: 'left' }), { cam: flat, style: 'fill', col: [0.2, 0.2, 0.25], model: Mat.mul(mm, Mat.translate(0.15, -0.3, 0.001)) });
        }
      }
    }
    S.neon(b, cam, { intensity: 1.1 });
    hud(S, t);
  }

  // ================================================================ VERSE 4 101.98 – 117.31: down, down / download / cyber scare
  function verse4(S, t) {
    const P = S.post, flat = H.flat();
    P.bloom = 0.75; P.bloomThresh = 0.6; P.vig = 0.45; P.grain = 0.05; P.sat = 1.15; P.ca = 0.0015;
    const li = M.clamp(D.lineIndexAt(t, 0.25), 48, 55);
    const scene = li <= 48 ? 48 : li <= 51 ? 49 : 52;
    S.cut('v4-' + scene);
    if (scene === 48) { // "Coles said, down, down": prices falling
      const d1 = wt(48, 'down', 0), d2 = wt(48, 'down', 1);
      S.bg('burst', { u_rays: 18, u_spin: t * 0.4, u_c1: hex('#e8141c'), u_c2: hex('#ffd21f'), u_center: [0, 0.35], u_halftone: 0.6 });
      P.flash = [1, 1, 1, H.pulse(t, 101.98, 0.12) * 0.5];
      D.lyric(S, 48, t, { font: 'comic', size: 0.16, maxW: 1.75, y: 1.2, col: [1, 1, 1], col2: [0.05, 0, 0], outline: 7, anim: 'pop', hold: 0.1, until: 104.0, lineHeight: 1.05 });
      const b = S.batch();
      for (let i = 0; i < 10; i++) {
        const sp = 0.6 + R.hash(i) * 0.6, x = -0.85 + (i / 9) * 1.7, y = HH + 0.2 - (((t - 101.9) * sp + R.hash(i * 3) * 4.0) % 4.0);
        St.emitRaw(b, SH.tag.strokes, { model: Mat.chain(Mat.translate(x, y, 0), Mat.rotZ(Math.sin(t * 2 + i) * 0.4), Mat.scale(0.2, 0.2, 1)), color: [1, 1, 1] });
      }
      S.solid(b, flat, { minPx: 1.4 });
      for (const [tt, y] of [[d1, 0.55], [d2, -0.02]]) {
        word(S, t, 'DOWN,', tt, { font: 'chrome', size: 0.46, y, anim: 'fall', st: ST.comicW, until: 104.05, exitDur: 0.15, shadow: true });
        P.shake = H.shake(H.pulse(t, tt, 0.15) * 2, t);
      }
      if (t > d2) { const ab = S.batch(); St.emitRaw(ab, SH.arrow.strokes, { model: Mat.chain(Mat.translate(0, -0.55 - E.outBounce(H.seg(t, d2, d2 + 0.4)) * 0.06, 0), Mat.scale(0.42, 0.42, 1)), color: [1, 1, 1] }); S.solid(ab, flat, { minPx: 2 }); }
    } else if (scene === 49) { // the hackers hear the call; download, download; grab it all
      const tunnel = li >= 50;
      if (tunnel) S.bg('tunnel', { u_speed: t * (1 + H.seg(t, 106.6, 108) * 3), u_twist: 0.3, u_rad: 1, u_hue: 0.33, u_pulse: H.kick(t, 0.12), u_sides: 6, u_center: [0, 0.2] });
      else S.bg('void', { u_c1: hex('#06301a'), u_c2: hex('#010805'), u_stars: 0.3, u_warp: 0, u_grid: 1 });
      dataRain(S, t, flat, tunnel ? 0.3 : 0.5, { cols: 13, speed: tunnel ? 3 : 1 });
      if (li >= 49) D.lyric(S, li, t, { font: 'term', size: 0.14, maxW: 1.8, y: 1.2, col: [0.4, 1, 0.55], glow: 4, glowCol: [0.1, 1, 0.4], anim: 'type', hold: 0.1, lineHeight: 0.95 });
      const b = S.batch();
      // three hooded bin chickens on laptops, the whole time
      const tc = wt(49, 'call'), tg = wt(51, 'grab'), ta = wt(51, 'all');
      const iy = li === 51 ? M.mix(-0.12, 0.42, E.inOutCubic(H.seg(t, lineS(51) - 0.3, lineS(51) + 0.1))) : -0.12;
      const is = li === 51 ? M.mix(0.34, 0.24, E.inOutCubic(H.seg(t, lineS(51) - 0.3, lineS(51) + 0.1))) : 0.34;
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.62, perk = H.ramp(t, tc + i * 0.08, tc + i * 0.08 + 0.15);
        const typing = li >= 50 ? Math.max(0, Math.sin(t * 18 + i * 2)) * 0.2 : 0;
        St.emitRaw(b, Sh.ibis({ hood: true, headphones: true, peck: -0.5 * perk * (li === 49 ? 1 : 0) + typing }).strokes, { model: Mat.chain(Mat.translate(x - 0.06, iy + perk * 0.04 * (li === 49 ? 1 : 0), 0), Mat.scale(-is, is, 1)), color: C.term });
        St.emitRaw(b, SH.laptop.strokes, { model: Mat.chain(Mat.translate(x + 0.17 * is / 0.34, iy - 0.22 * is / 0.34, 0.01), Mat.scale(0.2 * is / 0.34, 0.2 * is / 0.34, 1)), color: C.white });
        if (li === 49) word(S, t, '!', tc + i * 0.08, { font: 'comic', size: 0.24, x: x - 0.12, y: iy + 0.36, anim: 'pop', st: ST.neonY });
      }
      if (li === 50) {
        const d1 = wt(50, 'download', 0), d2 = wt(50, 'download', 1);
        for (const [tt, y] of [[d1, 0.62], [d2, 0.22]]) {
          word(S, t, 'DOWNLOAD', tt - 0.05, { font: 'chrome', size: 0.26, y: y + 0.1, anim: 'slam', st: ST.green });
          const k = E.outCubic(H.seg(t, tt, tt + 0.9));
          if (t > tt) {
            St.emitRaw(b, [{ p: Sh.rrect(-0.1, y - 0.1, 1.5, 0.09, 0.02), c: C.term, w: 0.01, closed: true }, { p: [[-0.83, y - 0.1, 0], [-0.83 + 1.46 * k, y - 0.1, 0]], c: C.gold, w: 0.055 }]);
            osd(S, Math.floor(k * 100) + '%', 0.72, y - 0.125, 0.08, 1, [0.4, 1, 0.55]);
          }
        }
        P.shake = H.shake(H.pulse(t, d1, 0.15) + H.pulse(t, d2, 0.15), t);
      }
      if (li === 51) { // a trolley full of files wheeled off by one of them
        const x = M.mix(-1.9, 0.15, E.outCubic(H.seg(t, lineS(51) - 0.3, tg + 0.2))) + E.inCubic(H.seg(t, ta + 0.5, 109.1)) * 2.2;
        const ty = -0.45, tS = 0.6;
        St.emitRaw(b, SH.trolley.strokes, { model: Mat.chain(Mat.translate(x, ty, 0), Mat.scale(tS, tS, 1)), color: C.white });
        St.emitRaw(b, Sh.ibis({ hood: true, walk: t * 10 }).strokes, { model: Mat.chain(Mat.translate(x - 0.7, ty + 0.04, 0), Mat.scale(-0.36, 0.36, 1)), color: C.term });
        const n = Math.floor(H.seg(t, tg - 0.2, ta + 0.2) * 12);
        for (let i = 0; i < n; i++) St.emitRaw(b, (i % 3 ? SH.folder : SH.id).strokes, { model: Mat.chain(Mat.translate(x + (i % 4 - 1.5) * 0.15 + 0.08, ty + 0.18 + Math.floor(i / 4) * 0.09, 0.01), Mat.rotZ((R.hash(i) - 0.5) * 0.5), Mat.scale(0.13, 0.13, 1)), color: i % 2 ? C.gold : C.sky });
        word(S, t, 'ALL OF IT', ta, { font: 'chrome', size: 0.3, y: -0.05, anim: 'slam', st: ST.gold, rot: -0.06, top: true });
      }
      S.neon(b, flat, { intensity: 1.1 });
    } else { // Origin: a ghost, a horseshoe, the meter and the aircon pile up on one night-time board
      outback(S, t, { u_hor: -0.95, u_sunY: -0.3, u_slit: 0, u_road: 0, u_skyBot: hex('#1a1040'), u_horGlow: hex('#3a2a8a'), u_gridCol: hex('#45b4ff'), u_speed: t * 0.5, u_pulse: H.kick(t, 0.12) });
      const tsc = wt(52, 'scare'), tcy = wt(52, 'cyber'), tt = wt(53, 'turned'), tk = wt(54, 'knew'), tb = wt(55, 'burned');
      const bolt = (t > tsc - 0.05 && t < tsc + 0.2) || (t > tcy && t < tcy + 0.12);
      if (bolt) P.flash = [0.7, 0.8, 1, 0.25];
      P.bloom = 0.7; P.bloomThresh = 0.62;
      D.lyric(S, li, t, { font: 'comic', size: 0.13, maxW: 1.8, y: 1.2, col: [1, 1, 1], col2: [0, 0, 0], outline: 4, glow: 3, glowCol: [[0.3, 0.6, 1], [1, 0.75, 0.05], [0.1, 1, 0.45], [1, 0.3, 0.1]][li - 52], anim: 'pop', hold: 0.1, until: li === 55 ? 117.25 : undefined, lineHeight: 1.05 });
      const b = S.batch();
      // power lines across the back, wires sagging between the pylons
      for (let i = 0; i < 3; i++) St.emitRaw(b, SH.pylon.strokes, { model: Mat.chain(Mat.translate(-0.7 + i * 0.7, -0.55, -1.0), Mat.scale(0.35, 0.35, 1)), color: [0.5, 0.75, 1], alpha: 0.35 });
      const dim = (li0) => (li > li0 ? 0.55 : 1);
      // 52: the ghost (cyber scare)
      const kg = E.outBack(H.seg(t, tsc, tsc + 0.3), 2.5);
      if (bolt) { const p = [[-0.45, 1.05, 0]]; for (let i = 1; i < 7; i++) p.push([-0.45 + (R.hash(i + Math.floor(t * 20)) - 0.5) * 0.25, 1.05 - i * 0.09, 0]); St.emitRaw(b, [{ p, c: [0.8, 0.9, 1], w: 0.02 }]); }
      if (kg > 0) St.emit(b, SH.ghost, null, 0, { model: Mat.chain(Mat.translate(-0.45, 0.45 + Math.sin(t * 4) * 0.04, 0.1), Mat.scale(0.46 * kg, 0.46 * kg, 1)), color: C.white, alpha: dim(52) });
      word(S, t, 'CYBER', tcy, { font: 'chrome', size: 0.16, x: 0.4, y: 0.95, anim: 'pop', st: ST.chromeG, rot: -0.08, alpha: dim(52), maxW: 0.9 });
      word(S, t, 'BOO!', tsc, { font: 'comic', size: 0.26, x: 0.42, y: 0.66, anim: 'stamp', st: ST.neonC, rot: 0.12, alpha: dim(52), maxW: 0.9 });
      // 53: the horseshoe flips, unlucky
      if (li >= 53) {
        const fl = E.outBack(H.seg(t, tt, tt + 0.35), 1.5) * Math.PI;
        St.emit(b, SH.horseshoe, null, 0, { model: Mat.chain(Mat.translate(0.42, 0.24, 0), Mat.rotZ(fl), Mat.scale(0.44, 0.44, 1)), color: C.gold, alpha: dim(53), from: 0, to: H.ramp(t, lineS(53) - 0.3, lineS(53) + 0.1), revealGlobal: true });
        if (t < tt) S.parts(flat, { mode: 'sparkle', t0: lineS(53) - 0.3, count: 80, origin: [0.42, 0.32, 0], spread: 0.35, life: 2, size: 0.018, seed: 5 });
        stamp(S, t, tt + 0.05, 'UNLUCKY', 0.4, -0.06, { size: 0.12, rot: -0.1, neon: true, top: true, alpha: dim(53), until: lineS(55) + 0.55 });
      }
      // 54: the meter spinning, eyes in the dark
      if (li >= 54) {
        const mx = -0.45, my = -0.38;
        St.emit(b, SH.meter, null, 0, { model: Mat.chain(Mat.translate(mx, my, 0), Mat.scale(0.5, 0.5, 1)), color: C.white, alpha: dim(54), from: 0, to: H.ramp(t, lineS(54) - 0.3, lineS(54) + 0.15), revealGlobal: true });
        const a = t * 9;
        St.emitRaw(b, [{ p: [[mx, my, 0], [mx + Math.cos(a) * 0.17, my + Math.sin(a) * 0.17, 0]], c: C.red, w: 0.014 }], { alpha: dim(54) });
        const kwh = String(Math.floor(4000 + (t - 112.4) * 380)).padStart(6, '0');
        word(S, t, kwh + ' kWh', lineS(54), { font: 'term', size: 0.1, x: mx, y: -0.78, anim: 'fade', st: ST.neonG, alpha: dim(54), maxW: 0.85 });
        for (let i = 0; i < 2; i++) { const ex = 0.25 + i * 0.2, open = 1 - Math.max(0, Math.sin(t * 2.5) - 0.95) * 20; St.emitRaw(b, [{ p: Sh.ell(ex, -0.22, 0.07, 0.045 * Math.max(0.1, open)), c: C.term, w: 0.01, closed: true }, { p: Sh.circ(ex - 0.02, -0.22, 0.018, 10), c: C.term, w: 0.02, closed: true }], { alpha: H.ramp(t, tk, tk + 0.2) * dim(54) }); }
      }
      // 55: the aircon blasting, then the bill
      if (li >= 55) {
        St.emit(b, SH.aircon, null, 0, { model: Mat.chain(Mat.translate(0.32, -0.45, 0), Mat.scale(0.42, 0.42, 1)), color: C.white, from: 0, to: H.ramp(t, lineS(55) - 0.3, lineS(55) + 0.1), revealGlobal: true });
        for (let i = 0; i < 5; i++) { const u = (t * 1.4 + i / 5) % 1; St.emitRaw(b, [{ p: Sh.spline([[0.08 + i * 0.1, -0.55], [0.1 + i * 0.1, -0.65 - u * 0.1], [0.05 + i * 0.1, -0.75 - u * 0.12]], 8), c: C.sky, w: 0.01, a: 1 - u }]); }
        const tbl = lineS(55) + 0.7, kb = E.outBack(H.seg(t, tbl, tbl + 0.3), 1.6);
        if (kb > 0) {
          const m = Mat.chain(Mat.translate(0.05, 0.05, 0.1), Mat.rotZ(0.06), Mat.scale(kb, kb, 1));
          S.card(flat, { mode: 'paper', tint: [1, 1, 1], model: m, size: [1.3, 0.85] }, 'over');
          S.text(D.txt('corpK', 'YOUR ENERGY BILL', 0.08), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(0, 0.29, 0.001)) });
          S.text(D.txt('term', 'USAGE: 4,812 kWh\nTHAT ONE HOT ARVO\nWHERE YOU LIVE:\nWE KNOW.', 0.075, { align: 'left' }), { cam: flat, style: 'fill', col: [0.2, 0.2, 0.25], model: Mat.mul(m, Mat.translate(-0.55, 0.11, 0.001)) });
        }
        if (t > tb) {
          word(S, t, 'BURNED!', tb, { font: 'chrome', size: 0.34, y: -0.3, anim: 'slam', st: ST.red, until: 117.25, exitDur: 0.06, top: true });
          S.parts(flat, { mode: 'sparks', t0: tb, count: 500, origin: [-0.8, -0.9, 0], origin2: [0.8, -0.9, 0], spread: 0.8, grav: -0.6, life: 1.2, size: 0.022, seed: 9 });
          glitchHit(P, t, tb, 0.6);
        }
      }
      S.neon(b, flat, { intensity: 1.1 });
    }
    hud(S, t);
  }

  // ================================================================ BREAK 117.31 – 129.57: the data pokies
  const REEL_SYMS = () => [SH.ibis, SH.roo, SH.padlock, SH.ham, SH.tp, SH.id];
  const SPINS = [ // [start, stop1, stop2, stop3, result symbols]
    [117.3, 118.62, 119.06, 119.5, [1, 3, 2]],
    [120.4, 121.69, 122.13, 122.57, [0, 0, 4]],
    [123.45, 125.19, 125.63, 126.95, [0, 0, 0]],
  ];
  function pokies(S, t) {
    const P = S.post, flat = H.flat();
    P.bloom = 0.65; P.bloomThresh = 0.66; P.vig = 0.5; P.grain = 0.04; P.sat = 1.2; P.ca = 0.0012; P.neonGain = 0.7;
    const jack = SPINS[2][3];
    S.bg('beams', { u_n: 5, u_spread: 0.5, u_sweep: Math.sin(t * 1.3) * 0.5, u_int: 0.2 + H.kick(t, 0.15) * 0.22 + H.pulse(t, jack, 1.0) * 0.45, u_srcY: HH, u_c1: hex('#7a2cff'), u_c2: hex('#ffcd00') });
    P.flash = [1, 1, 1, H.pulse(t, 117.31, 0.12) * 0.4 + H.pulse(t, jack, 0.2) * 0.45];
    const cam = St.camera({ eye: [Math.sin(t * 0.35) * 0.15, 0.1, 3.1 - H.ramp(t, jack, jack + 0.6) * 0.35], at: [0, 0.05, 0], roll: Math.sin(t * 0.4) * 0.015 });
    const PX = -0.06, PY = 0.02, PS = 0.8;
    const pm = Mat.chain(Mat.translate(PX, PY, 0), Mat.scale(PS, PS, 1));
    const b = S.batch();
    St.emit(b, SH.pokie, null, 0, { model: pm, colorMul: [1 + H.beat(t, 0.15) * 0.4, 1 + H.beat(t, 0.15) * 0.4, 1 + H.beat(t, 0.15) * 0.4] });
    for (let i = 0; i < 10; i++) { const on = (Math.floor(t / 0.219) + i) % 3 === 0; const q = Math.PI * (i / 9); ring(b, PX + Math.cos(q) * 0.62 * PS, PY + (0.6 + Math.sin(q) * 0.62) * PS, 0.02, on ? C.gold : C.red, 0.012, on ? 1 : 0.3, 10); }
    const syms = REEL_SYMS();
    let spin = SPINS[0];
    for (const s of SPINS) if (t >= s[0] - 0.2) spin = s;
    for (let r = 0; r < 3; r++) {
      const stop = spin[r + 1], res = spin[4][r];
      const rx = -0.4 + r * 0.4, ry = 0.12;
      const spinning = t >= spin[0] && t < stop;
      const k = spinning ? (t - spin[0]) * 14 : 0;
      for (let j = -1; j <= 1; j++) {
        let idx = res, dy = j * 0.28;
        if (spinning) { const pos = k + j; idx = Math.floor(R.hash(Math.floor(pos) * 1.7 + r) * syms.length); dy = (j - (k % 1)) * 0.28; }
        else if (j) idx = (res + j + syms.length) % syms.length;
        const bounce = !spinning ? Math.sin(H.seg(t, stop, stop + 0.25) * Math.PI) * 0.03 * (1 - H.seg(t, stop, stop + 0.25)) : 0;
        const y = ry + dy - bounce;
        if (Math.abs(y - ry) > 0.3) continue;
        const a = 1 - M.clamp((Math.abs(y - ry) - 0.1) / 0.18);
        const win = !spinning && j === 0 && t > jack && spin === SPINS[2];
        St.emitRaw(b, syms[idx].strokes, { model: Mat.chain(pm, Mat.translate(rx, y, 0.01), Mat.scale(0.14, 0.14, 1)), alpha: a * (j ? 0.35 : 1) * (win ? 0.75 + 0.25 * Math.sin(t * 20) : 1), color: win ? C.gold : null });
      }
      if (t > stop && t < stop + 0.1) P.shake = H.shake(1, t);
    }
    const pull = Math.max(...SPINS.map((s) => H.pulse(t, s[0], 0.25)));
    St.emitRaw(b, [{ p: [[0.72, 0.0, 0], [0.86, 0.0, 0], [0.86, 0.5 - pull * 0.4, 0]], c: C.white, w: 0.014 }, { p: Sh.circ(0.86, 0.58 - pull * 0.4, 0.07, 14), c: C.red, w: 0.013, closed: true }], { model: pm });
    S.neon(b, cam, { intensity: 1.1 });
    S.text(D.txt('chrome', 'BREACH BONANZA', 0.13), Object.assign({ cam, model: Mat.chain(pm, Mat.translate(0, 0.86, 0.02)) }, ST.gold));
    const credits = 4210 - Math.floor(H.seg(t, 117.3, jack) * 4210);
    osd(S, 'CREDITS: ' + (t > jack ? '1,284 PARTNERS' : credits), 0, -0.84, 0.075, 1, [1, 0.85, 0.2], 'term', 'center');
    word(S, t, 'SPIN TO WIN', 117.35, { font: 'comic', size: 0.17, y: 1.3, rot: -0.05, anim: 'pop', st: ST.comic, until: jack - 0.1, exitDur: 0.15 });
    word(S, t, '(your own data)', 117.6, { font: 'hand', size: 0.08, y: 1.16, rot: -0.05, anim: 'pop', st: ST.white, until: jack - 0.1, exitDur: 0.15 });
    if (t > SPINS[0][3]) word(S, t, 'SO CLOSE', SPINS[0][3] + 0.05, { font: 'news', size: 0.14, y: -0.68, anim: 'pop', st: ST.neonC, until: SPINS[1][0], exitDur: 0.1 });
    if (t > SPINS[1][3] && t < SPINS[2][0]) word(S, t, 'NEARLY!', SPINS[1][3] + 0.05, { font: 'news', size: 0.16, y: -0.68, anim: 'pop', st: ST.neonY, until: SPINS[2][0] - 0.05, exitDur: 0.1 });
    if (t > jack) {
      word(S, t, 'JACKPOT!', jack, { font: 'chrome', size: 0.4, y: 1.22, anim: 'slam', st: ST.rainbow, breathe: 0.08, top: true });
      word(S, t, '3 BIN CHOOKS:', jack + 0.45, { font: 'corpK', size: 0.08, y: -0.62, anim: 'rise', st: ST.white, top: true });
      word(S, t, 'YOUR DATA WINS A TRIP OVERSEAS', jack + 0.6, { font: 'corpK', size: 0.065, y: -0.72, anim: 'rise', st: ST.white, top: true, maxW: 1.8 });
      S.parts(flat, { mode: 'confetti', t0: jack, count: 600, origin: [-1.0, HH, 0], origin2: [1.0, HH, 0], spread: 1.2, grav: 0.8, life: 3.0, size: 0.022, seed: 31 });
      S.parts(flat, { mode: 'sparks', t0: jack, count: 400, origin: [0, 0.15, 0], spread: 1.4, grav: 1.0, life: 1.4, size: 0.02, seed: 33 });
      P.zoom = 1 + H.kick(t, 0.1) * 0.03;
    }
    P.fade = H.ramp(t, 129.3, 129.57) * 0.6;
    hud(S, t);
  }

  // ================================================================ VERSE 5 129.57 – 150.80: toilet paper, then the password
  const TP_DATA = ['BARRY BATTLER', '12/03/1984', '7 GUM TREE CRT', 'MEDICARE 2950 1234 5', 'PIN 1234', 'MUM: SHEILA', 'PET: BLUEY'];
  function verse5(S, t) {
    const P = S.post, flat = H.flat();
    const li = M.clamp(D.lineIndexAt(t, 0.25), 56, 63);
    if (li <= 59) {
      const sc = li <= 57 ? 'tp' : 'rolls';
      S.cut(sc);
      P.bloom = 0.7; P.bloomThresh = 0.6; P.vig = 0.45; P.grain = 0.05; P.sat = 1.1;
      S.bg('void', { u_c1: hex('#123a5a'), u_c2: hex('#040c18'), u_stars: 0, u_warp: 0, u_grid: 1 });
      P.flash = [1, 1, 1, H.pulse(t, 129.57, 0.12) * 0.5];
      D.lyric(S, li, t, { font: 'comic', size: 0.13, maxW: 1.8, y: 1.2, col: [1, 1, 1], col2: [0, 0, 0], outline: 4, glow: 3, glowCol: [0.3, 0.7, 1], anim: 'pop', hold: 0.15, lineHeight: 1.05 });
      const b = S.batch();
      if (sc === 'tp') {
        // the roll unspools a strip of personal data down the frame
        const tp = wt(56, 'toilet');
        const rx = -0.2, ry = 0.62, rs = 0.55;
        St.emit(b, Sh.tpRoll({ sheet: false }), null, 0, { model: Mat.chain(Mat.translate(rx, ry, 0), Mat.scale(rs, rs, 1)), color: C.white });
        const un = E.outCubic(H.seg(t, tp, tp + 2.6));
        const top = ry - 0.12, len = un * 1.35, x0 = rx - 0.33, x1 = rx + 0.33;
        if (len > 0.01) {
          St.emitRaw(b, [{ p: [[x0, top, 0], [x0, top - len, 0]], c: C.white, w: 0.006 }, { p: [[x1, top, 0], [x1, top - len, 0]], c: C.white, w: 0.006 }, { p: [[x0, top - len, 0], [x1, top - len, 0]], c: C.white, w: 0.004 }]);
          for (let i = 1; i < 8; i++) if (i * 0.19 < len) St.emitRaw(b, [{ p: [[x0, top - i * 0.19, 0], [x1, top - i * 0.19, 0]], c: C.white, w: 0.003, a: 0.5 }]);
          TP_DATA.forEach((s, i) => {
            const y = top - 0.095 - i * 0.19;
            if (top - y > len - 0.04) return;
            S.text(D.txt('term', s, 0.055), { cam: flat, style: 'fill', col: [0.6, 0.85, 1], glow: 3, glowCol: [0.3, 0.6, 1], model: Mat.translate(rx, y, 0) });
          });
        }
        if (li === 57) {
          const ts = wt(57, 'scare');
          const k = E.outBack(H.seg(t, ts, ts + 0.3), 2.5);
          if (k > 0) St.emit(b, SH.ghost, null, 0, { model: Mat.chain(Mat.translate(0.5, 0.55 + Math.sin(t * 4) * 0.04, 0.1), Mat.scale(0.42 * k, 0.42 * k, 1)), color: C.white });
          word(S, t, 'CYBER', ts, { font: 'chrome', size: 0.16, x: 0.42, y: 0.0, anim: 'stamp', st: ST.chromeG, rot: 0.06, maxW: 0.7 });
          word(S, t, 'SCARE!', ts + 0.12, { font: 'chrome', size: 0.16, x: 0.42, y: -0.2, anim: 'stamp', st: ST.chromeG, rot: 0.06, maxW: 0.7 });
          if (t > ts) glitchHit(P, t, ts, 0.7);
        }
      } else {
        // 2020 flashback: a trolley piled with rolls, then the backup that isn't there
        const tr = wt(58, 'rolls'), tbk = wt(59, 'backup');
        const x = M.mix(-1.9, 0.0, E.outCubic(H.seg(t, lineS(58) - 0.3, lineS(58) + 0.7)));
        const ty = 0.05, tS = 0.72;
        St.emit(b, SH.trolley, null, 0, { model: Mat.chain(Mat.translate(x, ty, 0), Mat.scale(tS, tS, 1)), color: C.white });
        const n = Math.floor(H.seg(t, lineS(58) - 0.1, tr + 0.1) * 21);
        for (let i = 0; i < n; i++) { const row = Math.floor(i / 6), c = i % 6; St.emitRaw(b, SH.tp.strokes, { model: Mat.chain(Mat.translate(x - 0.3 + c * 0.12 + (row % 2) * 0.06, ty + 0.3 + row * 0.15, 0.01), Mat.scale(0.09, 0.09, 1)), color: i % 2 ? C.white : C.sky }); }
        word(S, t, 'LIMIT 2 PER CUSTOMER', lineS(58), { font: 'news', size: 0.1, y: -0.62, anim: 'pop', st: ST.neonR, rot: 0.04, until: tbk - 0.3, exitDur: 0.1 });
        word(S, t, 'ROLLS!', tr, { font: 'chrome', size: 0.3, y: 0.95, anim: 'slam', st: ST.chrome, until: tbk - 0.2, exitDur: 0.15 });
        const pop = E.outBack(H.seg(t, tbk - 0.15, tbk + 0.15), 1.8);
        if (pop > 0) {
          const m = uiWin(S, flat, 0, -0.42, 1.86, 0.78, { title: 'Backup Assistant', model: Mat.scale(pop, pop, 1), barCol: hex('#c4282d') });
          S.text(D.txt('corpK', 'BACKUP NOT FOUND', 0.11), { cam: flat, style: 'fill', col: [0.75, 0.1, 0.1], model: Mat.mul(m, Mat.translate(0, 0.12, 0.01)) });
          S.text(D.txt('corp', 'Last backup: never.', 0.05), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(0, -0.0, 0.01)) });
          S.text(D.txt('corp', 'Have you checked behind the toilet?', 0.045), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(0, -0.08, 0.01)) });
          button(S, flat, m, -0.42, -0.23, 0.7, 0.13, 'RETRY', { size: 0.05 });
          button(S, flat, m, 0.42, -0.23, 0.7, 0.13, 'PANIC', { size: 0.05, col: hex('#c4282d') });
        }
      }
      S.neon(b, flat, { intensity: 1.1 });
    } else {
      // the password form, filling up rule by rule
      S.cut('pw');
      P.bloom = 0.4; P.bloomThresh = 0.85; P.vig = 0.3; P.grain = 0.03; P.sat = 1.0; P.ca = 0.0008;
      const share = 149.0;
      corpBg(S, t, { u_corrupt: H.ramp(t, share, 150.6, E.inQuad), u_c1: hex('#cfe0ff'), u_acc: hex('#0d9c55') });
      P.flash = [1, 1, 1, H.pulse(t, 137.5, 0.12) * 0.4];
      const pop = E.outBack(H.seg(t, 137.5, 137.85), 1.5);
      const m = uiWin(S, flat, 0, 0.52, 1.86, 1.56, { title: 'Create a new password', model: Mat.scale(pop, pop, 1), barCol: hex('#0d9c55') });
      D.lyric(S, li, t, { font: 'corpB', size: 0.08, maxW: 1.66, x: 0, y: 0.5, model: m, col: NAVY, anim: 'type', hold: 0.15, lineHeight: 1.1 });
      const steps = [[wt(60, 'capital'), 'P', 'A capital letter', null], [wt(61, 'symbol'), 'P@', 'A symbol', null], [wt(61, 'sign'), 'P@+', 'A sign', SH.sign], [wt(62, 'kangaroo'), 'P@+R00-B+', 'Blood type of a kangaroo', SH.roo], [wt(63, 'mine'), 'P@+R00-B+6430', 'Postcode of a mine', SH.mine]];
      let pw = '', done = 0;
      for (const s of steps) if (t >= s[0]) { pw = s[1]; done++; }
      S.card(flat, { mode: 'flat', tint: [0.93, 0.95, 0.98], model: Mat.mul(m, Mat.translate(0, 0.27, 0.01)), size: [1.66, 0.17] }, 'over');
      const cur = Math.floor(t * 2.5) % 2 ? '|' : '';
      S.text(D.txt('term', 'PASSWORD: ' + pw + cur, 0.095, { align: 'left' }), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.78, 0.26, 0.02)) });
      const b = S.batch(), nb = S.batch();
      steps.forEach((s, i) => {
        const y = 0.08 - i * 0.12, ok = t >= s[0];
        S.text(D.txt('corpB', s[2], 0.06, { align: 'left' }), { cam: flat, style: 'fill', col: ok ? hex('#0d7a43') : [0.5, 0.52, 0.6], model: Mat.mul(m, Mat.translate(-0.62, y, 0.02)), alpha: pop });
        St.emitRaw(b, [{ p: Sh.rrect(-0.74, y, 0.09, 0.09, 0.015), c: [0.5, 0.52, 0.6], w: 0.006, closed: true }], { model: m, alpha: pop });
        if (ok) { const k = H.seg(t, s[0], s[0] + 0.2); St.emitRaw(b, Sh.check({ col: [0.05, 0.6, 0.3], w: 0.03 }).strokes, { model: Mat.chain(m, Mat.translate(-0.73, y + 0.01, 0.03), Mat.scale(0.2, 0.2, 1)), to: k }); }
      });
      S.solid(b, flat, { minPx: 1.3 });
      const str = done / 5 + H.ramp(t, 148.2, 148.8) * 0.05;
      S.card(flat, { mode: 'flat', tint: [0.85, 0.87, 0.9], model: Mat.mul(m, Mat.translate(0, -0.62, 0.01)), size: [1.66, 0.06] }, 'over');
      S.card(flat, { mode: 'flat', tint: done >= 5 ? hex('#0d9c55') : done >= 3 ? hex('#e5a800') : hex('#c4282d'), model: Mat.mul(m, Mat.translate(-0.83 + 0.83 * Math.min(1, str), -0.62, 0.02)), size: [1.66 * Math.min(1, str), 0.06] }, 'over');
      S.text(D.txt('corpK', done >= 5 ? 'STRENGTH: UNHACKABLE' : 'STRENGTH: WEAK', 0.05, { align: 'left' }), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.83, -0.53, 0.02)) });
      // the newest rule, big under the form
      const lastI = done - 1, IY = -0.58;
      if (lastI >= 2 && t < share) {
        const s = steps[lastI], k = E.outBack(H.seg(t, s[0], s[0] + 0.35), 1.8), is = [0, 0, 0.4, 0.42, 0.34][lastI];
        St.emit(nb, s[3], null, 0, { model: Mat.chain(Mat.translate(lastI === 4 ? -0.18 : -0.3, IY, 0), Mat.scale(is * k, is * k, 1)), color: lastI === 2 ? C.gold : lastI === 3 ? C.ochre : C.orange });
        if (lastI === 3) word(S, t, 'ROO+', s[0] + 0.3, { font: 'chrome', size: 0.2, x: 0.42, y: IY, anim: 'pop', st: ST.red, maxW: 0.55 });
        if (lastI === 4) word(S, t, '6430', s[0] + 0.1, { font: 'chrome', size: 0.2, x: 0.48, y: IY + 0.28, anim: 'pop', st: ST.gold, until: share, exitDur: 0.1, maxW: 0.5 });
      }
      if (lastI >= 0 && lastI < 2 && t < share) word(S, t, lastI === 0 ? 'A' : '@', steps[lastI][0], { font: 'chrome', size: 0.5, y: IY, anim: 'pop', st: ST.chromeG, until: steps[lastI + 1][0] - 0.05, exitDur: 0.1 });
      S.solid(nb, flat, { minPx: 1.5 });
      if (t > share) {
        stamp(S, t, share, 'SHARED WITH 1,284 PARTNERS', 0, 0.3, { size: 0.16, rot: -0.12 });
        glitchHit(P, t, share, 1);
        P.glitch = Math.max(P.glitch, H.ramp(t, 149.8, 150.8) * 0.9);
        P.vhs = H.ramp(t, 149.6, 150.8) * 0.8;
        dataRain(S, t, flat, H.ramp(t, 149.6, 150.6));
      }
    }
    hud(S, t);
  }

  // ================================================================ FINALE 165.04 – 181.2
  function finale(S, t) {
    const P = S.post, flat = H.flat();
    P.bloom = 0.8; P.bloomThresh = 0.56; P.vig = 0.45; P.grain = 0.04; P.sat = 1.2; P.ca = 0.0015;
    const li = M.clamp(D.lineIndexAt(t, 0.2), 72, 78);
    const k = H.kick(t, 0.14);
    if (li <= 76) { // one map for "hack me here / there / everywhere / bush to Bondi / enormous data breach"
      S.cut('map');
      S.bg('void', { u_c1: hex('#0a2a1a'), u_c2: hex('#020604'), u_stars: 1, u_warp: 0, u_grid: 0.5 });
      P.flash = [1, 1, 1, H.pulse(t, 165.04, 0.12) * 0.6];
      const tk1 = wt(72, 'hack'), th1 = wt(72, 'here'), tk2 = wt(73, 'hack'), th2 = wt(73, 'there'), te = wt(74, 'everywhere');
      const tb = wt(75, 'bush'), tbo = wt(75, 'bondi'), ten = wt(76, 'enormous'), td = wt(76, 'data'), tbr = wt(76, 'breach');
      const MS = 1.12, MY = -0.02;
      const P2 = (p) => [p[0] * MS, p[1] * MS + MY];
      const perth = P2(Sh.proj(...Sh.CITIES.Perth)), syd = P2(Sh.proj(...Sh.CITIES.Sydney));
      const bush = P2(Sh.proj(133.9, -23.7)), bondi = P2(Sh.proj(...Sh.CITIES.Bondi));
      // camera: whole map, a push in from the bush to Bondi, then back out for the breach
      const pan = H.ramp(t, tb - 0.3, tbo + 0.1), zin = H.ramp(t, tb - 0.4, tb) * (1 - H.ramp(t, 170.1, 170.6));
      const fx = M.mix(bush[0], bondi[0], pan) * zin, fy = M.mix(bush[1], bondi[1], pan) * zin;
      const cam = St.camera({ eye: [fx, fy - 0.1, 3 - zin * 1.3], at: [fx, fy, 0], roll: Math.sin(t * 0.5) * 0.02 });
      const mm = Mat.chain(Mat.translate(0, MY, 0), Mat.scale(MS, MS, 1));
      const b = S.batch();
      const crack = H.seg(t, ten, tbr + 0.1);
      const split = E.outBack(H.seg(t, tbr, tbr + 0.4), 1.5) * 0.1;
      if (split > 0) { // the continent pulls apart on "breach"
        St.emit(b, SH.map, null, 0, { model: Mat.chain(Mat.translate(-split, 0, 0), mm), color: C.green });
        St.emit(b, SH.map, null, 0, { model: Mat.chain(Mat.translate(split, 0, 0), mm), color: C.gold, alpha: 0.6 });
      } else St.emit(b, SH.map, null, 0, { model: mm, color: C.green, from: 0, to: H.ramp(t, 164.95, 165.5), revealGlobal: true });
      // the crosshair: Perth for "here", Sydney for "there"
      if (t < te - 0.2) {
        const onSyd = t >= tk2 - 0.1;
        const tgt = onSyd ? syd : perth, lockT = onSyd ? th2 : th1, startT = onSyd ? tk2 - 0.1 : tk1 - 0.15;
        const mv = E.inOutCubic(H.seg(t, tk2 - 0.15, tk2 + 0.15));
        const cx = onSyd ? M.mix(perth[0], syd[0], mv) : perth[0], cy = onSyd ? M.mix(perth[1], syd[1], mv) : perth[1];
        const lock = E.outExpo(H.seg(t, startT, lockT));
        const rr = M.mix(0.45, 0.14, lock), ca = 1 - H.ramp(t, te - 0.5, te - 0.2);
        ring(b, cx, cy, rr, C.red, 0.012, ca, 48);
        for (let i = 0; i < 4; i++) { const q = (i * Math.PI) / 2 + t * 0.8 * (1 - lock); St.emitRaw(b, [{ p: [[cx + Math.cos(q) * (rr + 0.05), cy + Math.sin(q) * (rr + 0.05), 0], [cx + Math.cos(q) * (rr - 0.08), cy + Math.sin(q) * (rr - 0.08), 0]], c: C.red, w: 0.014, a: ca }]); }
        if (lock > 0.9) ring(b, tgt[0], tgt[1], 0.03, C.red, 0.02, ca, 12);
      }
      // pins drop everywhere on "everywhere"
      const names = Object.keys(Sh.CITIES);
      names.forEach((nm, i) => {
        const special = nm === 'Perth' ? th1 : nm === 'Sydney' ? th2 : null;
        const t0 = special != null ? special : 167.0 + (i / names.length) * (te + 0.4 - 167.0);
        const d = E.outBounce(H.seg(t, t0, t0 + 0.35));
        if (d <= 0) return;
        const p = P2(Sh.proj(...Sh.CITIES[nm]));
        St.emitRaw(b, [{ p: Sh.pl([[0, 0], [-0.03, 0.05], ...Sh.arc(0, 0.065, 0.032, Math.PI * 1.2, -Math.PI * 0.2, 10), [0.03, 0.05], [0, 0]]), c: i % 2 ? C.red : C.gold, w: 0.008, closed: true }], { model: Mat.translate(p[0], p[1] + (1 - d) * 0.6, 0.01) });
      });
      if (crack > 0) {
        const cp = [];
        for (let i = 0; i <= 14; i++) cp.push([(-0.05 + (R.hash(i * 5.5) - 0.5) * 0.15) * MS, (0.8 - i * 0.115) * MS + MY, 0.02]);
        St.emitRaw(b, [{ p: cp, c: [1, 0.25, 0.2], w: 0.022 }], { to: crack });
      }
      if (t > tb - 0.2) St.emit(b, SH.gum, null, 0, { model: Mat.chain(Mat.translate(bush[0], bush[1] + 0.08, 0.05), Mat.scale(0.14, 0.14, 1)), color: C.lime, alpha: H.ramp(t, tb - 0.2, tb) });
      if (t > tbo - 0.2) {
        St.emit(b, SH.wave, null, 0, { model: Mat.chain(Mat.translate(bondi[0] + 0.12, bondi[1] - 0.02, 0.05), Mat.scale(0.07, 0.07, 1)), color: C.sky, alpha: H.ramp(t, tbo - 0.2, tbo) });
        St.emit(b, SH.flag, null, 0, { model: Mat.chain(Mat.translate(bondi[0] + 0.05, bondi[1] + 0.02, 0.05), Mat.scale(0.07, 0.07, 1)), alpha: H.ramp(t, tbo - 0.2, tbo) });
      }
      S.neon(b, cam, { intensity: 1.15 });
      // the words for each line, above the map
      if (li <= 73) {
        word(S, t, 'HACK ME', tk1, { font: 'chrome', size: 0.26, y: 1.25, anim: 'left', st: ST.chrome, until: lineE(73), exitDur: 0.1 });
        word(S, t, 'HERE,', th1, { font: 'chrome', size: 0.34, y: 0.96, anim: 'slam', st: ST.red, until: th2 - 0.06, exitDur: 0.06 });
        word(S, t, 'THERE,', th2, { font: 'chrome', size: 0.34, y: 0.96, anim: 'slam', st: ST.red });
        osd(S, t >= tk2 - 0.1 ? 'TARGET: SYDNEY' : 'TARGET: PERTH', 0, -0.88, 0.07, H.ramp(t, tk1, tk1 + 0.1), [1, 0.4, 0.35], 'term', 'center');
        glitchHit(P, t, tk1, 0.6); glitchHit(P, t, th1, 0.8); glitchHit(P, t, tk2, 0.6); glitchHit(P, t, th2, 0.8);
        P.shake = H.shake(H.pulse(t, th1, 0.15) * 2 + H.pulse(t, th2, 0.15) * 2, t);
      } else if (li === 74) {
        topLine(S, 74, t, { layer: 'top' });
        word(S, t, 'THERE,', th2, { font: 'chrome', size: 0.34, y: 0.96, anim: 'slam', st: ST.red, until: te - 0.08, exitDur: 0.08 });
        word(S, t, 'HACK ME', tk1, { font: 'chrome', size: 0.26, y: 1.25, anim: 'left', st: ST.chrome, until: lineS(74) - 0.15, exitDur: 0.15 });
        word(S, t, 'EVERYWHERE!', te, { font: 'chrome', size: 0.3, y: 0.92, anim: 'slam', st: ST.gold, until: 168.4, exitDur: 0.1, top: true });
      } else if (li === 75) {
        topLine(S, 75, t, { layer: 'top' });
        word(S, t, 'THE BUSH', tb, { font: 'surf', size: 0.13, x: bush[0], y: bush[1] + 0.32, anim: 'pop', st: ST.neonG, cam, until: tbo - 0.15, exitDur: 0.2 });
        word(S, t, 'BONDI BEACH', tbo, { font: 'surf', size: 0.11, x: bondi[0] - 0.22, y: bondi[1] + 0.22, anim: 'pop', st: ST.neonC, cam, until: 170.2, exitDur: 0.1 });
      } else {
        word(S, t, 'ENORMOUS', ten, { font: 'chrome', size: 0.28, y: 1.24, anim: 'slam', st: ST.chrome, top: true, until: 172.15, exitDur: 0.1 });
        word(S, t, 'DATA', td, { font: 'chrome', size: 0.36, y: 0.92, anim: 'slam', st: ST.green, top: true, until: 172.15, exitDur: 0.1 });
        word(S, t, 'BREACH!', tbr, { font: 'chrome', size: 0.42, y: 0.3, rot: -0.08, anim: 'stamp', st: ST.red, top: true, until: 172.15, exitDur: 0.1, breathe: 0.06 });
        if (t > tbr) {
          S.parts(flat, { mode: 'sparks', t0: tbr, count: 900, origin: [-0.1, 0.8, 0], origin2: [0.0, -0.8, 0], spread: 1.4, grav: 0.6, life: 1.2, size: 0.02, seed: 41 });
          glitchHit(P, t, tbr, 1); chromeFlash(P, t, tbr, 0.6);
          P.shake = H.shake(H.pulse(t, tbr, 0.3) * 3, t);
        }
        for (const x of [ten, td]) glitchHit(P, t, x, 0.5);
      }
    } else if (li === 77) { // Advance Australia Fair: fireworks over the harbour
      S.cut('fair');
      S.bg('harbour', { u_skyTop: hex('#010210'), u_skyBot: hex('#0d1240'), u_water: hex('#020614'), u_glow: hex('#1a6a3a'), u_hor: -0.5, u_refl: 1, u_flash: 0.6 + k * 0.6, u_flashCol: hex('#ffcd00'), u_flashPos: [0, 0.4] });
      const cam = St.camera({ eye: [Math.sin(t * 0.25) * 0.15, 0.0, 3.2 - H.seg(t, 172.2, 176.6) * 0.35], at: [0, 0.05, 0] });
      const b = S.batch();
      St.emit(b, SH.harbour, null, 0, { model: Mat.chain(Mat.translate(0.08, -0.5 + 0.26 * 0.52, -0.2), Mat.scale(0.52, 0.52, 1)), color: null, from: 0, to: H.ramp(t, 172.1, 172.9), revealGlobal: true });
      St.emit(b, SH.cross, null, 0, { model: Mat.chain(Mat.translate(0.6, 1.2, -0.5), Mat.rotZ(Math.sin(t * 0.3) * 0.1), Mat.scale(0.22, 0.22, 1)), color: C.white, alpha: 0.9 });
      S.neon(b, cam, { intensity: 1.1 });
      const arr = new Float32Array(32);
      const db = T.beats.filter((d) => d <= t && d > t - 2.0).slice(-8);
      for (let i = 0; i < 8; i++) { const d = db.length ? db[i % db.length] + (i >= db.length ? 0.11 * i : 0) : -9; arr.set([(R.hash(d * 7.1 + i) - 0.5) * 1.7, 0.0 + R.hash(d * 3.3 + i) * 1.2, -0.4, d], i * 4); }
      S.parts(cam, { mode: 'fireworks', count: 2200, bursts: arr, spread: 0.45, grav: 0.3, life: 1.7, size: 0.03, seed: 100 });
      const ta = wt(77, 'advance'), tau = wt(77, 'australia'), tf = wt(77, 'fair');
      word(S, t, 'ADVANCE', ta, { font: 'chrome', size: 0.28, y: 1.05, anim: 'drop', st: ST.green, breathe: 0.05 });
      word(S, t, 'AUSTRALIA', tau, { font: 'chrome', size: 0.4, y: 0.7, anim: 'slam', st: ST.chrome, breathe: 0.05 });
      word(S, t, 'FAIR', tf, { font: 'chrome', size: 0.36, y: 0.33, anim: 'pop', st: ST.gold, breathe: 0.05 });
      word(S, t, '(conditions apply)', 174.4, { font: 'hand', size: 0.075, x: 0.3, y: 0.08, anim: 'fade', st: ST.white, until: 176.4, exitDur: 0.2 });
      chromeFlash(P, t, tau, 0.4);
      P.zoom = 1 + k * 0.02;
      P.fade = H.ramp(t, 176.35, 176.62) * 0.7;
    } else { // a copy of me everywhere: the clone crowd in a feedback tunnel
      S.cut('copy');
      outback(S, t, { u_speed: t * 4, u_pulse: k, u_road: 0, u_hor: -0.3, u_sunY: 0.5, u_sunR: 0.35, u_grid: 1.3 });
      const tc = wt(78, 'copy'), te = wt(78, 'everywhere');
      const N = 1 + Math.floor(Math.pow(H.seg(t, tc - 0.2, te + 0.6), 1.4) * 60);
      const b = S.batch();
      for (let i = N - 1; i >= 0; i--) {
        const rg = Math.floor(Math.sqrt(i)), q = i * 2.399 + t * 0.4 * (rg % 2 ? 1 : -1);
        const r = rg * 0.25;
        const x = i ? Math.cos(q) * r * 0.95 : 0, y = i ? Math.sin(q) * r * 1.5 + 0.05 : 0.05;
        const s = i ? 0.22 : 0.55;
        St.emitRaw(b, (i % 3 === 0 ? SH.cheer : i % 3 === 1 ? SHX.wave : SH.bloke).strokes, { model: Mat.chain(Mat.translate(x, y, i ? -0.2 : 0), Mat.scale(s, s, 1)), color: i === 0 ? C.gold : i % 2 ? C.green : C.amber, alpha: i ? 0.85 : 1 });
      }
      S.neon(b, flat, { intensity: 1.05 });
      P.fb = { amt: 0.5 * H.ramp(t, tc, te), zoom: 1.03, rot: 0.01, decay: 0.85, hue: 0.02, dx: 0, dy: 0, mode: 0 };
      word(S, t, 'A COPY OF ME', tc - 0.2, { font: 'chrome', size: 0.26, y: 1.15, anim: 'slam', st: ST.chrome, top: true, until: 180.6, exitDur: 0.4 });
      word(S, t, 'EVERYWHERE!', te, { font: 'chrome', size: 0.34, y: -0.7, anim: 'slam', st: ST.gold, top: true, breathe: 0.06, until: 180.6, exitDur: 0.4 });
      P.flash = [1, 1, 1, H.pulse(t, 176.65, 0.15) * 0.6];
      P.fade = H.ramp(t, 180.7, 181.2);
    }
    hud(S, t, 1 - P.fade);
  }

  // ================================================================ OUTRO 181.2 – end: please unsubscribe (with your details)
  const FORM = [
    [81, 'name', 'Full name', 'Barry “Bazza” Battler'],
    [82, 'address', 'Residential address', '7 Gum Tree Crt, Woop Woop NSW 2999'],
    [83, 'birth', 'Date of birth', '12/03/1984'],
    [84, 'maiden', 'Mother’s maiden name', 'Sheila'],
  ];
  const SUBMIT = 196.4;
  function outro(S, t) {
    const P = S.post, flat = H.flat();
    if (t < 197.0) {
      P.bloom = 0.35; P.bloomThresh = 0.9; P.vig = 0.25; P.grain = 0.03; P.sat = 1.0; P.ca = 0.0008;
      const corrupt = H.ramp(t, SUBMIT, 197.0, E.inQuad);
      corpBg(S, t, { u_corrupt: corrupt });
      P.flash = [1, 1, 1, H.pulse(t, 181.2, 0.2) * 0.3];
      if (t < 183.4) { // the spokesbird at the lectern
        const b = S.batch();
        St.emit(b, SH.lectern, null, 0, { model: Mat.chain(Mat.translate(0, -0.5, 0), Mat.scale(0.72, 0.72, 1)), color: NAVY });
        St.emitRaw(b, Sh.ibis({ vest: false }).strokes, { model: Mat.chain(Mat.translate(0.05, 0.0, -0.01), Mat.scale(0.5, 0.5, 1)), color: NAVY });
        S.solid(b, flat, { minPx: 1.4 });
        D.lyric(S, 79, t, { font: 'corpK', size: 0.15, maxW: 1.7, y: 0.85, col: NAVY, anim: 'rise', hold: 0.5, until: 183.3, exitDur: 0.2, lineHeight: 1.05 });
        S.text(D.txt('corpB', 'A WORD FROM OUR SPONSOR', 0.05, { tracking: 0.15 }), { cam: flat, style: 'fill', col: CORP_BLUE, model: Mat.translate(0, 1.2, 0), alpha: H.ramp(t, 181.3, 181.6) * (1 - H.ramp(t, 183.1, 183.3)) });
      } else { // the unsubscribe form, filled in as it's sung
        const pop = E.outBack(H.seg(t, 183.4, 183.75), 1.5);
        const m = uiWin(S, flat, 0, 0.32, 1.86, 2.36, { title: 'Unsubscribe from this song', model: Mat.scale(pop, pop, 1) });
        D.lyric(S, 80, t, { font: 'corpB', size: 0.075, maxW: 1.66, x: -0.84, y: 0.92, model: m, col: NAVY, anim: 'type', hold: 0, until: 1e9, align: 'left', lineHeight: 1.15 });
        FORM.forEach(([li, w, label, val], i) => {
          const y = 0.52 - i * 0.36, t0 = wt(li, w);
          S.text(D.txt('corpB', label, 0.058, { align: 'left' }), { cam: flat, style: 'fill', col: [0.3, 0.33, 0.43], model: Mat.mul(m, Mat.translate(-0.84, y + 0.09, 0.02)), alpha: pop });
          S.card(flat, { mode: 'flat', tint: [0.62, 0.66, 0.74], model: Mat.mul(m, Mat.translate(0, y - 0.05, 0.008)), size: [1.7, 0.17] }, 'over');
          S.card(flat, { mode: 'flat', tint: t >= t0 ? [0.88, 0.99, 0.9] : [0.95, 0.96, 0.98], model: Mat.mul(m, Mat.translate(0, y - 0.05, 0.01)), size: [1.68, 0.15] }, 'over');
          const L = D.txt('corp', val, 0.068, { align: 'left' });
          const n = Math.floor(H.seg(t, t0 - 0.15, t0 + 0.7) * val.length + 0.001);
          S.text(L, { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.8, y - 0.06, 0.02)), anim: (g) => (g.i < n ? {} : null) });
          if (t >= t0 && n < val.length && Math.floor(t * 6) % 2) S.text(D.txt('corp', '|', 0.068), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.8 + (n > 0 && L.glyphs[Math.min(n, L.glyphs.length) - 1] ? L.glyphs[Math.min(n, L.glyphs.length) - 1].penX + 0.04 : 0), y - 0.06, 0.02)) });
        });
        const sub = E.outBack(H.seg(t, 195.6, 195.9), 2);
        if (sub > 0) button(S, flat, m, 0.3, -0.86, 0.66 * sub, 0.16 * sub, 'SUBMIT', { col: hex('#0d9c55') });
        S.text(D.txt('corp', 'By submitting you consent to us sharing', 0.034), { cam: flat, style: 'fill', col: [0.5, 0.52, 0.6], model: Mat.mul(m, Mat.translate(0, -1.02, 0.02)), alpha: pop });
        S.text(D.txt('corp', 'this with 1,284 trusted partners.', 0.034), { cam: flat, style: 'fill', col: [0.5, 0.52, 0.6], model: Mat.mul(m, Mat.translate(0, -1.07, 0.02)), alpha: pop });
        const g = E.inOutCubic(H.seg(t, 194.8, SUBMIT - 0.12));
        cursor(S, M.mix(0.7, 0.32, g), M.mix(-1.2, -0.55, g), H.ramp(t, 194.4, 194.8), H.pulse(t, SUBMIT, 0.15));
        if (t > SUBMIT) {
          P.glitch = H.ramp(t, SUBMIT, 197.0) * 0.9; P.ca = 0.004 + H.ramp(t, SUBMIT, 197.0) * 0.02; P.vhs = H.ramp(t, SUBMIT, 197.0);
          dataRain(S, t, flat, H.ramp(t, SUBMIT, 196.9));
          osd(S, 'DATA SHARED', 0, 0.12, 0.16, Math.floor(t * 8) % 2 ? 1 : 0.2, [0.3, 1, 0.5], 'term', 'center');
          osd(S, 'SUCCESSFULLY', 0, -0.04, 0.16, Math.floor(t * 8) % 2 ? 1 : 0.2, [0.3, 1, 0.5], 'term', 'center');
        }
      }
      return;
    }
    // "Oh, not again." / "Not again!"
    S.cut('again');
    P.bloom = 0.75; P.bloomThresh = 0.6; P.vig = 0.5; P.grain = 0.05; P.sat = 1.1;
    const k = H.kick(t, 0.14);
    outback(S, t, { u_speed: t * 0.6, u_pulse: k, u_road: 1, u_hor: -0.55, u_sunY: M.mix(0.45, 0.1, H.seg(t, 197, 204)), u_sunR: 0.3, u_skyBot: hex('#6a1a2a'), u_sun1: hex('#d9a22e'), u_sun2: hex('#a8321a') });
    P.flash = [1, 1, 1, H.pulse(t, 197.0, 0.15) * 0.6];
    const b = S.batch();
    const pose = t < wt(86, 'not') ? SH.facepalm : SH.shrug;
    St.emit(b, pose, null, 0, { model: Mat.chain(Mat.translate(0, -0.3, 0), Mat.scale(0.68, 0.68, 1)), color: C.gold });
    // the bin chickens close in from both sides
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1, t0 = 197.6 + i * 0.35;
      const w = E.outCubic(H.seg(t, t0, t0 + 1.6));
      if (w <= 0) continue;
      const x = side * M.mix(1.5, 0.42 + Math.floor(i / 2) * 0.17, w);
      St.emitRaw(b, Sh.ibis({ walk: w < 0.99 ? t * 10 + i : 0, peck: w > 0.99 ? Math.max(0, Math.sin(t * 6 + i)) * 0.6 : 0, hood: i % 3 === 0 }).strokes, { model: Mat.chain(Mat.translate(x, -0.74 - (i % 3) * 0.05, -0.1 * (i % 3)), Mat.scale(side * 0.26, 0.26, 1)), color: i % 3 === 0 ? C.term : C.white });
    }
    S.neon(b, flat, { intensity: 1.1 });
    D.lyric(S, 85, t, { font: 'hand', size: 0.2, maxW: 1.8, y: 0.95, col: [1, 1, 1], col2: [0, 0, 0], outline: 5, glow: 2, glowCol: [1, 0.75, 0.1], anim: 'pop', hold: 0.6 });
    const tn = wt(86, 'not'), ta = wt(86, 'again');
    word(S, t, 'NOT', tn, { font: 'chrome', size: 0.32, y: 1.12, anim: 'slam', st: ST.chrome, top: true, until: 204.2, exitDur: 0.3 });
    word(S, t, 'AGAIN!', ta, { font: 'chrome', size: 0.46, y: 0.72, anim: 'slam', st: ST.red, top: true, until: 204.2, exitDur: 0.3, breathe: 0.05 });
    glitchHit(P, t, tn, 0.7); glitchHit(P, t, ta, 1); chromeFlash(P, t, ta, 0.5);
    P.shake = H.shake(H.pulse(t, ta, 0.25) * 2, t);
    P.open = 1 - H.ramp(t, 204.15, 204.9, E.inCubic); // the set powers off
    hud(S, t, 1 - H.ramp(t, 203.9, 204.2));
  }

  // ================================================================ timeline
  // optional review overlay: the areas YouTube Shorts covers with its own buttons and captions
  function safeOverlay(S) {
    const c = [1, 0.1, 0.1], a = 0.28;
    osdRect(S, (SAFE.right + 1) / 2, (SAFE.rightFrom - 1.35) / 2, 1 - SAFE.right, SAFE.rightFrom + 1.35, c, a);
    osdRect(S, 0, (SAFE.bottom - HH) / 2, 2, HH + SAFE.bottom, c, a);
    osdRect(S, 0.55, (SAFE.top + HH) / 2, 0.9, HH - SAFE.top, c, a);
  }
  function withCaptions(fn) {
    return (S, t, a) => {
      fn(S, t, a);
      if (window.__MV_OPTS && window.__MV_OPTS.safe) safeOverlay(S);
      if (!D.captions) return;
      const li = D.lineIndexAt(t, 0.1);
      if (li >= 0 && t < lineE(li) + 0.6) {
        D.lyric(S, li, t, { caption: true, font: 'corpB', size: 0.065, maxW: 1.5, x: -0.1, y: -0.8, col: [1, 1, 1], col2: [0, 0, 0], outline: 4, anim: 'type', hold: 0.6, layer: 'osd', lead: 0.02, charStagger: 0, lineHeight: 1.1 });
      }
    };
  }
  Shots.init = function (d) {
    D = d; H = d.H;
    HH = Rn.aspect < 1 ? 1 / Rn.aspect : 1;
    SH = Sh.all();
    SHX = { phone: Sh.bloke({ pose: 'phone', mood: 'grin' }), wave: Sh.bloke({ pose: 'wave' }), mow: Sh.bloke({ pose: 'mow' }), hips: Sh.bloke({ pose: 'hips' }) };
    const doorBloke = Sh.make(); doorBloke.merge(SH.door, { x: -0.55, s: 0.8 }); doorBloke.merge(SHX.wave, { x: 0.55, s: 0.9, y: -0.1 });
    const L = 0.25, DU = 0.4; // morphs: quick, so each drawing holds longer
    V1 = [
      { shape: SH.chook, t: -1 }, { shape: SH.loaf, t: wt(5, 'loaf') }, { shape: SH.mapHalf, t: wt(6, 'half') }, { shape: SH.checkout, t: wt(7, 'checkout') },
      { shape: SH.card, t: wt(8, 'saving') }, { shape: SH.ham, t: wt(9, 'ham') }, { shape: SH.laptop, t: wt(10, 'stranger') }, { shape: SH.id, t: wt(11, 'knows') },
    ].map((e) => Object.assign(e, { lead: L, dur: DU }));
    V2 = [
      { shape: SH.van, t: -1, s: 0.7 }, { shape: SH.cabinet, t: wt(25, 'files'), s: 0.72 }, { shape: SH.shrug, t: wt(27, 'nobody'), s: 0.66 },
      { shape: doorBloke, t: wt(28, 'they'), s: 0.62 }, { shape: SH.map, t: wt(30, 'personal') - 0.2, s: 0.95 },
    ].map((e) => Object.assign(e, { lead: L, dur: DU }));
    HACKS = [18.32, wt(4, 'woolies'), wt(16, 'hacked'), wt(17, 'hacked'), wt(24, 'post'), wt(32, 'incident'), wt(40, 'hacked'), wt(41, 'hacked'), wt(48, 'coles'), wt(52, 'origin'), wt(56, 'toilet'), 149.0, wt(64, 'hacked'), wt(65, 'hacked'), wt(72, 'hack'), wt(73, 'hack'), wt(76, 'breach')];
    INF = wt(78, 'everywhere');
    Shots.list = [
      { id: 'intro', t0: -1, t1: 18.32, draw: intro },
      { id: 'title', t0: 18.32, t1: 20.25, draw: titleCard },
      { id: 'verse1', t0: 20.25, t1: 34.42, draw: verse1 },
      { id: 'pre', t0: 34.42, t1: 42.85, draw: pre },
      { id: 'chorus1', t0: 42.85, t1: 58.62, draw: (S, t) => chorus(S, t, 1) },
      { id: 'verse2', t0: 58.62, t1: 73.51, draw: verse2 },
      { id: 'verse3', t0: 73.51, t1: 87.53, draw: verse3 },
      { id: 'chorus2', t0: 87.53, t1: 101.98, draw: (S, t) => chorus(S, t, 2) },
      { id: 'verse4', t0: 101.98, t1: 117.31, draw: verse4 },
      { id: 'break', t0: 117.31, t1: 129.57, draw: pokies },
      { id: 'verse5', t0: 129.57, t1: 150.8, draw: verse5 },
      { id: 'chorus3', t0: 150.8, t1: 165.04, draw: (S, t) => chorus(S, t, 3) },
      { id: 'finale', t0: 165.04, t1: 181.2, draw: finale },
      { id: 'outro', t0: 181.2, t1: 1e9, draw: outro },
    ].map((s) => Object.assign(s, { draw: withCaptions(s.draw) }));
    Shots.rewinds = [];
  };
})();
