/* Shots: the choreography. Each shot draws the world for its time range, synced to beats and sung words. */
(function () {
  'use strict';
  const V = window.V, M = V.M, E = V.E, R = V.R, Rn = V.Rn, St = V.St, Tx = V.Tx, Bg = V.Bg, Sh = V.Sh, Mat = V.Mat, T = V.T;
  const C = Sh.C, hex = M.hex;
  const Shots = (V.Shots = { list: [], rewinds: [] });
  let D, H, SH;

  // ================================================================ shared pieces
  const NAVY = hex('#0b1f4d'), CORP_BLUE = hex('#1f5fd1'), INK = [0.13, 0.11, 0.16];
  const tokT = (li, k) => D.TOK[li].toks[Math.min(k, D.TOK[li].toks.length - 1)].t0;
  const lineS = (li) => T.lines[li].s, lineE = (li) => T.lines[li].e;
  const nearestBeat = (x) => T.beats.reduce((b, v) => (Math.abs(v - x) < Math.abs(b - x) ? v : b), T.beats[0]);
  const LCUT = []; // per lyric line: the beat on which a cut to that line's picture lands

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
  function flicker(t, t0, seed = 1, dur = 0.35) {
    const a = t - t0;
    if (a < 0) return 0;
    if (a > dur) return 1;
    const n = R.hash(Math.floor(a * 30) + seed * 17.1);
    return n > 0.45 + 0.4 * (1 - a / dur) ? 1 : 0.08;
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
  // morph chain: list of {shape, t (arrival), lead, dur}; returns [A, B, k, i]
  function chainAt(list, t) {
    const start = (e) => e.t - (e.lead == null ? 0.45 : e.lead), dur = (e) => e.dur || 0.9;
    let i = 0;
    while (i < list.length - 1 && t >= start(list[i + 1]) + dur(list[i + 1])) i++;
    const cur = list[i], nxt = list[i + 1];
    if (!nxt) return [cur.shape, null, 0, i];
    const k = M.clamp((t - start(nxt)) / dur(nxt));
    return k > 0 ? [cur.shape, nxt.shape, k, i] : [cur.shape, null, 0, i];
  }
  const chainIdx = (list, t) => { let i = -1; for (let k = 0; k < list.length; k++) if (t >= list[k].t - 0.1) i = k; return i; };

  // a neon-coloured stroke list redrawn for a light background: white-ish strokes take `col`, coloured ones keep theirs
  function recol(strokes, col) {
    return strokes.map((s) => { const c = s.c || [1, 1, 1]; return Math.min(c[0], c[1], c[2]) > 0.75 ? Object.assign({}, s, { c: col }) : s; });
  }
  // big kinetic words
  function word(S, t, str, t0, o = {}) {
    const a = t - t0;
    const until = o.until == null ? 1e9 : o.until;
    if (a < -0.02 || t > until + (o.exitDur || 0.4) + 0.05) return 0;
    const L = D.txt(o.font || 'chrome', str, o.size || 0.3, { tracking: o.tracking, lineHeight: o.lineHeight });
    let s = 1, y = o.y || 0, x = o.x || 0, al = 1, rot = o.rot || 0;
    const an = o.anim || 'slam';
    if (an === 'slam') { const k = E.outExpo(M.clamp(a / 0.16)); s = M.mix(2.4, 1, k); al = M.clamp(a / 0.05); }
    else if (an === 'drop') { const k = E.outBack(M.clamp(a / 0.32), 1.8); y += (1 - k) * 1.3; al = M.clamp(a / 0.05); }
    else if (an === 'fall') { const k = E.outBounce(M.clamp(a / 0.55)); y += (1 - k) * 1.6; al = M.clamp(a / 0.05); }
    else if (an === 'pop') { const k = E.outBack(M.clamp(a / 0.25), 2.5); s = M.mix(0.2, 1, k); al = M.clamp(a / 0.06); }
    else if (an === 'stamp') { const k = E.outExpo(M.clamp(a / 0.12)); s = M.mix(3.2, 1, k); al = M.clamp(a / 0.04); rot += (1 - k) * 0.3; }
    else if (an === 'left') { const k = E.outExpo(M.clamp(a / 0.3)); x -= (1 - k) * 4; }
    else if (an === 'right') { const k = E.outExpo(M.clamp(a / 0.3)); x += (1 - k) * 4; }
    else if (an === 'rise') { const k = E.outCubic(M.clamp(a / 0.35)); y -= (1 - k) * 0.15; al = k; }
    else if (an === 'fade') { al = M.clamp(a / 0.2); }
    const exd = o.exitDur || 0.4;
    if (t > until) { const k = M.clamp((t - until) / exd); al *= 1 - k; s *= 1 + k * (o.exitGrow == null ? 0.3 : o.exitGrow); }
    if (o.breathe) s *= 1 + H.kick(t, 0.1) * o.breathe;
    const model = Mat.chain(Mat.translate(x, y, o.z || 0), Mat.rotZ(rot), Mat.scale(s * (o.sx || 1), s, 1));
    const opts = Object.assign({ cam: o.cam || H.flat(), model, alpha: al * (o.alpha == null ? 1 : o.alpha) }, o.st || ST.chrome);
    if (o.anim2) opts.anim = o.anim2;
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
    neonG: { style: 'fill', col: [0.55, 1, 0.75], col2: [0.0, 0.08, 0.04], outline: 2.5, glow: 5, glowCol: [0.1, 1, 0.45], intensity: 1.25 },
    neonY: { style: 'fill', col: [1, 0.93, 0.5], col2: [0.1, 0.07, 0.0], outline: 2.5, glow: 5, glowCol: [1, 0.75, 0.05], intensity: 1.25 },
    neonR: { style: 'fill', col: [1, 0.6, 0.6], col2: [0.12, 0.0, 0.0], outline: 2.5, glow: 5, glowCol: [1, 0.1, 0.1], intensity: 1.25 },
    neonC: { style: 'fill', col: [0.6, 0.95, 1], col2: [0.0, 0.04, 0.1], outline: 2.5, glow: 5, glowCol: [0.1, 0.65, 1], intensity: 1.2 },
    comic: { style: 'fill', col: [1, 0.86, 0.1], col2: [0.04, 0.03, 0.0], outline: 5, glow: 0 },
    comicW: { style: 'fill', col: [1, 1, 1], col2: [0.04, 0.03, 0.0], outline: 5, glow: 0 },
    comicG: { style: 'fill', col: [0.2, 0.95, 0.45], col2: [0.02, 0.05, 0.02], outline: 5, glow: 0 },
    comicR: { style: 'fill', col: [1, 0.25, 0.2], col2: [0.05, 0.0, 0.0], outline: 5, glow: 0 },
    stampR: { style: 'fill', col: [0.85, 0.08, 0.1], col2: [0.85, 0.08, 0.1], outline: 2.5, glow: 0, soft: 0.3 },
    ink: { style: 'fill', col: INK, col2: INK, outline: 0, glow: 0 },
    navy: { style: 'fill', col: NAVY, col2: NAVY, outline: 0, glow: 0 },
    white: { style: 'fill', col: [1, 1, 1], col2: [0, 0, 0], outline: 3, glow: 0 },
    rainbow: { style: 'hot', rainbow: true, outline: 4, col2: [0.02, 0, 0.05], glow: 3, glowCol: [1, 1, 1] },
  };

  // ---------------------------------------------------------------- the TIMES HACKED counter (top-left OSD in the neon sections)
  const HACKS = [18.32, 20.96, 43.68, 45.44, 60.46, 74.2, 88.34, 90.1, 102.0, 109.38, 130.2, 149.0, 151.62, 153.38, 165.14, 166.12, 171.8];
  function hud(S, t, a = 1) {
    if (a <= 0) return;
    let n = 0; for (const h of HACKS) if (t >= h) n++;
    const last = HACKS[Math.max(0, n - 1)];
    const pop = H.pulse(t, last, 0.25);
    const inf = t > 178.54;
    const str = inf ? '∞' : String(n);
    osdRect(S, -1.52, 0.865, 0.62, 0.15, [0.02, 0.02, 0.02], 0.55 * a);
    osdRect(S, -1.79, 0.865, 0.06, 0.15, [0.9, 0.08, 0.08], (0.6 + 0.4 * (Math.floor(t * 2) % 2)) * a);
    osd(S, 'TIMES HACKED', -1.74, 0.905, 0.05, 0.85 * a, [0.85, 1, 0.9]);
    const L = D.txt(inf ? 'chrome' : 'chrome', str, 0.085, { align: 'left' });
    const s = 1 + pop * 0.5;
    S.osd(() => Tx.draw(L, { style: 'fill', col: [1, 0.86, 0.1], col2: [0, 0, 0], outline: 3, model: Mat.chain(Mat.translate(-1.74, 0.83, 0), Mat.scale(s, s, 1)), alpha: a }));
  }
  // corporate news ticker along the bottom
  function ticker(S, t, a = 1, text) {
    if (a <= 0) return;
    osdRect(S, 0, -0.9, 3.6, 0.13, [0.04, 0.1, 0.3], 0.92 * a);
    osdRect(S, -1.52, -0.9, 0.56, 0.13, [0.85, 0.08, 0.1], a);
    osd(S, 'BREAKING', -1.74, -0.92, 0.07, a, [1, 1, 1], 'corpK');
    const L = D.txt('corpB', text, 0.06, { align: 'left' });
    const w = L.width + 1.2;
    const off = 1.85 - ((t * 0.32) % w);
    S.osd(() => Tx.draw(L, { style: 'fill', col: [1, 1, 1], col2: [0, 0, 0], outline: 0, model: Mat.translate(off, -0.915, 0), alpha: a, anim: (g) => { const x = off + g.cx; return x < -1.2 || x > 1.85 ? null : {}; } }));
  }
  function liveBug(S, t, a = 1) {
    osdRect(S, -1.58, 0.87, 0.26, 0.1, [0.85, 0.08, 0.1], a);
    osd(S, 'LIVE', -1.68, 0.85, 0.075, a, [1, 1, 1], 'corpK');
  }

  // UI window (rounded, shadowed) with an optional coloured title bar and title text
  function uiWin(S, cam, x, y, w, h, o = {}) {
    const bar = o.bar == null ? 0.16 / h : o.bar;
    S.card(cam, { mode: 'ui', model: Mat.mul(Mat.translate(x, y, o.z || 0), o.model || Mat.ident()), size: [w, h], tint: o.barCol || CORP_BLUE, develop: o.title ? bar : 0, alpha: o.alpha == null ? 1 : o.alpha }, o.layer || 'over');
    if (o.title) S.text(D.txt('corpB', o.title, 0.06, { align: 'left' }), { cam, style: 'fill', col: [1, 1, 1], model: Mat.mul(Mat.translate(x - w / 2 + 0.1, y + h / 2 - 0.1 - (o.titleDy || 0), (o.z || 0) + 0.001), o.model || Mat.ident()), alpha: o.alpha == null ? 1 : o.alpha });
  }
  function button(S, cam, x, y, w, h, label, o = {}) {
    S.card(cam, { mode: 'flat', tint: o.col || CORP_BLUE, model: Mat.translate(x, y, 0.002), size: [w, h], alpha: o.alpha == null ? 1 : o.alpha });
    S.text(D.txt('corpB', label, o.size || 0.06), { cam, style: 'fill', col: o.txt || [1, 1, 1], model: Mat.translate(x, y, 0.003), alpha: o.alpha == null ? 1 : o.alpha });
  }
  function cursor(S, x, y, a = 1, press = 0) {
    const b = S.batch(), s = 0.11 * (1 - press * 0.15);
    const p = [[0, 0], [0, -1], [0.28, -0.72], [0.47, -1.1], [0.6, -1.03], [0.42, -0.66], [0.75, -0.66]].map(([u, v]) => [x + u * s, y + v * s, 0]);
    St.emitRaw(b, [{ p, c: [0.05, 0.05, 0.08], w: 0.012, closed: true }], { alpha: a });
    S.fill(p, St.flatCam(), { alpha: a });
    S.solid(b, St.flatCam(), { minPx: 1.2 });
  }
  // a rubber stamp: red text in a rotated box, slams in
  function stamp(S, t, t0, str, x, y, o = {}) {
    const a = t - t0;
    if (a < 0) return;
    const k = E.outExpo(M.clamp(a / 0.12)), s = M.mix(2.6, 1, k) * (o.s || 1);
    const al = M.clamp(a / 0.04) * (o.alpha == null ? 1 : o.alpha) * (o.until ? 1 - M.clamp((t - o.until) / 0.3) : 1);
    if (al <= 0) return;
    const rot = (o.rot == null ? -0.12 : o.rot);
    const L = D.txt(o.font || 'news', str, o.size || 0.2, { tracking: 0.05 });
    const model = Mat.chain(Mat.translate(x, y, 0.01), Mat.rotZ(rot), Mat.scale(s, s, 1));
    const col = o.col || [0.86, 0.1, 0.12];
    const b = S.batch();
    St.emitRaw(b, [{ p: Sh.rrect(0, 0.0, L.width + 0.12, L.height + 0.1, 0.02), c: col, w: 0.012, closed: true }, { p: Sh.rrect(0, 0.0, L.width + 0.07, L.height + 0.05, 0.015), c: col, w: 0.005, closed: true }], { model, alpha: al });
    (o.neon ? S.neonOver : S.solid)(b, o.cam || H.flat(), { minPx: 1.2 });
    S.text(L, { cam: o.cam || H.flat(), style: 'fill', col, col2: col, outline: 1, soft: 0.2, model, alpha: al * 0.95, glow: o.neon ? 4 : 0, glowCol: col });
  }
  // falling streams of personal details (the data rain)
  const RAIN_TXT = ['BARRY BATTLER', '12/03/1984', '7 GUM TREE CRT', 'WOOP WOOP NSW 2999', 'MEDICARE 2950 1234 5', 'PASSPORT PA1234567', 'LIC 0412 345 678', 'MUM: SHEILA', 'PIN 1234', 'PET: BLUEY', 'CHOOK LOVER', 'POINTS 4210', 'KWH 4812', 'BSB 062-000'];
  function dataRain(S, t, cam, a = 1, o = {}) {
    if (a <= 0) return;
    const n = o.cols || 22;
    for (let i = 0; i < n; i++) {
      const str = RAIN_TXT[i % RAIN_TXT.length].split('').join('\n');
      const L = D.txt('term', str, o.size || 0.07, { lineHeight: 0.8 });
      const sp = 0.4 + R.hash(i * 3.1) * 0.6, x = -1.75 + (i + 0.5) * (3.5 / n) + (R.hash(i) - 0.5) * 0.06;
      const span = L.height + 2.4;
      const y = 1.3 + L.height / 2 - ((t * sp * (o.speed || 1) + R.hash(i * 7.7) * span) % span);
      const col = i % 3 === 0 ? [1, 0.85, 0.2] : [0.3, 1, 0.55];
      S.text(L, { cam, style: 'fill', col, col2: [0, 0, 0], glow: 3, glowCol: col, model: Mat.translate(x, y, o.z || -0.5), alpha: a * (0.35 + 0.4 * R.hash(i + 2)), anim: (g) => ({ a: M.clamp(1 - (g.cy + L.height / 2) / L.height * 0.9) }) });
    }
  }
  function glitchHit(P, t, t0, amt = 1) {
    const g = H.pulse(t, t0, 0.18) * amt;
    P.glitch = Math.max(P.glitch, g);
    P.ca = Math.max(P.ca, 0.0015 + g * 0.02);
    return g;
  }
  function chromeFlash(P, t, t0, a = 0.5) { P.flash = [1, 1, 1, Math.max(P.flash[3], H.pulse(t, t0, 0.14) * a)]; }

  // ================================================================ INTRO 0 – 18.32: the corporate statement
  function intro(S, t) {
    const P = S.post;
    const corrupt = H.ramp(t, 16.95, 17.6, E.inQuad);
    P.bloom = 0.35; P.bloomThresh = 0.9; P.vig = 0.25; P.grain = 0.03; P.sat = 1.0; P.contrast = 1.0; P.ca = 0.0008;
    P.open = H.ramp(t, 0.0, 0.35, E.outCubic);
    corpBg(S, t, { u_corrupt: corrupt });
    const cam = St.camera({ eye: [Math.sin(t * 0.2) * 0.08, Math.sin(t * 0.15) * 0.04, 3 - t * 0.012], at: [0, 0, 0] });
    const flat = H.flat();
    const navy = ST.navy;
    // --- "Your privacy is our highest priority." + a padlock that quietly pops open
    if (t < 3.9) {
      const a = H.env(t, 0.0, 3.9, 0.3, 0.35);
      D.lyric(S, 0, t, { font: 'corpK', size: 0.15, maxW: 3.0, y: -0.38, cam, st: navy, style: 'fill', col: NAVY, anim: 'rise', hold: 1.0, until: 3.6, exitDur: 0.3 });
      const op = E.outBack(H.seg(t, 2.6, 2.85), 3);
      const lb = S.batch();
      St.emit(lb, op > 0 ? SH.padlockOpen : SH.padlock, null, 0, { model: Mat.chain(Mat.translate(0, 0.32, 0), Mat.scale(0.42, 0.42, 1)), color: CORP_BLUE, alpha: a, from: 0, to: H.ramp(t, 0.1, 1.1), revealGlobal: true });
      S.solid(lb, cam, { minPx: 1.5 });
      // trust badge shimmer
      S.text(D.txt('corpB', 'SECURE • TRUSTED • CERTIFIED', 0.05, { tracking: 0.2 }), { cam, style: 'fill', col: CORP_BLUE, model: Mat.translate(0, -0.06, 0), alpha: a * 0.8 });
    }
    // --- "We have engaged leading external experts." (bin chickens in hi-vis)
    else if (t < 7.5) {
      S.cut('experts');
      const a = H.env(t, 3.9, 7.5, 0.25, 0.3);
      D.lyric(S, 1, t, { font: 'corpK', size: 0.13, maxW: 3.2, y: 0.62, cam, col: NAVY, anim: 'rise', hold: 0.9, until: 7.2, exitDur: 0.3 });
      const b = S.batch();
      for (let i = 0; i < 3; i++) {
        const t0 = 4.6 + i * 0.35;
        const walk = E.outCubic(H.seg(t, t0, t0 + 1.4));
        const x = M.mix(2.4, -0.95 + i * 0.95, walk);
        const peck = t > t0 + 1.5 ? Math.max(0, Math.sin((t - t0) * 7 + i)) * 0.5 : 0;
        const sh = Sh.ibis({ vest: true, hardhat: true, walk: (1 - walk) > 0.01 ? t * 11 + i : 0, peck });
        St.emitRaw(b, recol(sh.strokes, NAVY), { model: Mat.chain(Mat.translate(x, -0.25, 0), Mat.scale(0.55, 0.55, 1)), alpha: a });
        // lanyard badge
        const ba = a * M.clamp(walk * 2 - 1);
        if (ba > 0) {
          S.card(cam, { mode: 'flat', tint: CORP_BLUE, model: Mat.translate(x - 0.02, -0.64, 0.01), size: [0.56, 0.13], alpha: ba }, 'over');
          S.text(D.txt('corpK', 'EXTERNAL EXPERT', 0.05), { cam, style: 'fill', col: [1, 1, 1], model: Mat.translate(x - 0.02, -0.64, 0.02), alpha: ba });
        }
      }
      S.solid(b, cam, { minPx: 1.4 });
    }
    // --- "We sincerely apologise for any inconvenience." (a mail-merge template, then copies of it)
    else if (t < 13.2) {
      S.cut('sorry');
      const a = H.env(t, 7.5, 13.2, 0.25, 0.3);
      const n = 1 + Math.floor(Math.pow(H.seg(t, 11.3, 12.9), 1.5) * 24);
      for (let i = n - 1; i >= 0; i--) {
        const jx = i ? (R.hash(i * 3.3) - 0.5) * 3.0 : 0, jy = i ? (R.hash(i * 7.1) - 0.5) * 1.5 : 0, rr = i ? (R.hash(i) - 0.5) * 0.5 : 0;
        const s = i ? 0.45 : 1;
        const m = Mat.chain(Mat.translate(jx, jy + 0.02, -i * 0.01), Mat.rotZ(rr), Mat.scale(s, s, 1));
        S.card(cam, { mode: 'paper', tint: [1, 1, 1], model: m, size: [2.0, 1.25], alpha: a }, 'over');
        const head = D.txt('corpK', 'A MESSAGE TO OUR VALUED CUSTOMERS', 0.055);
        S.text(head, { cam, style: 'fill', col: CORP_BLUE, model: Mat.mul(m, Mat.translate(0, 0.47, 0.001)), alpha: a });
        S.text(D.txt('corp', 'Dear [CUSTOMER_FIRST_NAME],', 0.07, { align: 'left' }), { cam, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.88, 0.28, 0.001)), alpha: a * (i ? 1 : H.ramp(t, 7.6, 7.9)) });
        if (i === 0) {
          D.lyric(S, 2, t, { font: 'corpB', size: 0.105, maxW: 1.8, y: 0.02, cam, model: m, col: NAVY, anim: 'type', hold: 3, until: 13.0, exitDur: 0.2 });
          // the mail-merge field glows
          const hl = H.ramp(t, 11.16, 11.4);
          if (hl > 0) S.card(cam, { mode: 'flat', tint: [1, 0.9, 0.2], model: Mat.mul(m, Mat.translate(0.35, -0.12, -0.0005)), size: [1.05, 0.12], alpha: a * hl * 0.55 }, 'over');
          S.text(D.txt('corp', 'Sincerely, The Board (via template 7b)', 0.055, { align: 'left' }), { cam, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.88, -0.42, 0.001)), alpha: a * H.ramp(t, 10.4, 10.8) });
        } else {
          S.text(D.txt('corpB', 'We sincerely apologise for any\ninconvenience.', 0.105), { cam, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(0, 0.02, 0.001)), alpha: a });
        }
      }
      stamp(S, t, 8.38, 'SINCERELY*', 0.95, 0.62, { size: 0.12, rot: 0.14, until: 13.0 });
      if (t > 8.8) S.text(D.txt('corp', '*terms and conditions apply', 0.045), { cam: flat, style: 'fill', col: NAVY, model: Mat.translate(1.15, -0.8, 0), alpha: a * H.ramp(t, 8.8, 9.2) * 0.8 });
    }
    // --- "Would you like to join our rewards program?" + click → the hack
    else {
      S.cut('popup');
      const a = H.env(t, 13.2, 18.4, 0.25, 0.01);
      const pop = E.outBack(H.seg(t, 13.6, 14.0), 1.6);
      const m = Mat.scale(pop, pop, 1);
      if (pop > 0) {
        uiWin(S, flat, 0, 0.05, 2.3, 1.2, { title: 'Rewards+                                        x', model: m, alpha: a });
        S.text(D.txt('corpK', '★ JOIN REWARDS+ ★'.replace(/★/g, '*'), 0.09), { cam: flat, style: 'fill', col: CORP_BLUE, model: Mat.mul(m, Mat.translate(0, 0.32, 0.01)), alpha: a });
        D.lyric(S, 3, t, { font: 'corpB', size: 0.085, maxW: 2.0, y: 0.13, cam: flat, model: m, col: NAVY, anim: 'pop', hold: 2, until: 18.4, exitDur: 0.01 });
        S.text(D.txt('corp', 'By joining you agree to share your data with 1,284 trusted partners.', 0.032), { cam: flat, style: 'fill', col: [0.45, 0.5, 0.6], model: Mat.mul(m, Mat.translate(0, -0.42, 0.01)), alpha: a });
        button(S, flat, -0.45 * pop, -0.2 * pop, 0.7 * pop, 0.16 * pop, 'YES', { alpha: a });
        button(S, flat, 0.45 * pop, -0.2 * pop, 0.7 * pop, 0.16 * pop, 'YES, PLEASE', { alpha: a, col: hex('#0d9c55') });
      }
      // cursor glides to YES and clicks on the downbeat before the band comes in
      const click = 17.4;
      const g = E.inOutCubic(H.seg(t, 15.6, click - 0.15));
      const cx = M.mix(1.3, -0.47, g), cy = M.mix(-0.75, -0.22, g);
      const press = H.pulse(t, click, 0.15);
      cursor(S, cx, cy, a * H.ramp(t, 15.2, 15.6), press);
      if (t > click) {
        P.glitch = H.ramp(t, click, 18.2) * 0.9; P.ca = 0.004 + H.ramp(t, click, 18.3) * 0.02; P.vhs = H.ramp(t, click, 18.3) * 0.8;
        P.vhsRoll = t * 1.5;
        dataRain(S, t, flat, H.ramp(t, click, 18.2), { cols: 26 });
        osd(S, 'ACCESS GRANTED', -0.62, 0.62, 0.16, Math.floor(t * 8) % 2 ? 1 : 0.2, [0.3, 1, 0.5]);
        P.shake = H.shake(H.ramp(t, click, 18.3) * 0.8, t);
      }
    }
    ticker(S, t, (1 - corrupt) * H.ramp(t, 0.6, 1.2), 'COMPANY “DEEPLY SORRY” FOR THE 4TH TIME THIS YEAR   •   CUSTOMERS ADVISED TO “REMAIN VIGILANT”   •   EXPERTS ENGAGED   •   NO FURTHER ACTION REQUIRED (BY US)   •   ');
    liveBug(S, t, 1 - corrupt);
  }

  // ---------------------------------------------------------------- TITLE 18.32 – 20.3: the band comes in
  function titleCard(S, t) {
    const P = S.post;
    const t0 = 18.32;
    const k = H.kick(t, 0.14);
    outback(S, t, { u_speed: (t - t0) * 3.0, u_pulse: k, u_road: 1, u_sunY: M.mix(0.05, 0.24, E.outCubic(H.seg(t, t0, 19.5))), u_roll: Math.sin(t * 0.6) * 0.03 });
    P.flash = [1, 1, 0.9, H.pulse(t, t0, 0.18) * 0.85];
    P.zoom = 1 + k * 0.015;
    P.bloom = 1.0; P.sat = 1.15;
    const flat = H.flat();
    dataRain(S, t, flat, 1 - H.ramp(t, t0, t0 + 0.5), { cols: 26 });
    const out = H.ramp(t, 19.85, 20.25, E.inCubic);
    const tcam = St.camera({ eye: [0, 0, 3 - out * 2.6] });
    const sway = Mat.chain(Mat.rotY(Math.sin(t * 0.9) * 0.15), Mat.scale(1 + k * 0.03, 1 + k * 0.03, 1));
    const d1 = E.outBack(H.seg(t, t0, t0 + 0.35), 1.6), d2 = E.outExpo(H.seg(t, t0 + 0.42, t0 + 0.6));
    S.text(D.txt('chrome', 'AUSTRALIA’S', 0.24, { tracking: 0.03 }), Object.assign({ cam: tcam, model: Mat.chain(Mat.translate(0, 0.28 + (1 - d1) * 1.2, 0), sway), alpha: 1 - out }, ST.chrome));
    S.text(D.txt('chrome', 'LATEST EXPORT', 0.27, { tracking: 0.02 }), Object.assign({ cam: tcam, model: Mat.chain(Mat.translate(0, -0.12, 0), sway, Mat.scale(M.mix(2.5, 1, d2), M.mix(2.5, 1, d2), 1)), alpha: (1 - out) * M.clamp(d2 * 3) }, ST.gold));
    if (t > t0 + 0.42) S.parts(flat, { mode: 'sparks', t0: t0 + 0.42, count: 500, origin: [-1.2, -0.3, 0], origin2: [1.2, -0.3, 0], spread: 1.2, grav: 1.5, life: 0.9, size: 0.02, seed: 3 });
    hud(S, t, H.ramp(t, t0 + 0.6, t0 + 0.9));
  }

  // ================================================================ VERSE 1 20.3 – 34.42: the receipt
  const RECEIPT = [
    [4, '$13.00'], [5, '$4.80'], [6, '$0.00'], [7, 'FREE'], [8, '4,210 PTS'], [9, '-$0.50'], [10, '$0.00'], [11, 'SOLD'],
  ];
  let V1;
  function verse1(S, t) {
    const P = S.post;
    P.bw = 0; P.grain = 0.06; P.vig = 0.4; P.bloom = 0.5; P.bloomThresh = 0.75; P.contrast = 1.05; P.sat = 1.05;
    P.inkCol = [0.27, 0.2, 0.35]; P.inkAmt = 0.95;            // thermal printer ink: faded purple-grey
    const t0 = 20.25;
    const into = H.ramp(t, t0, t0 + 0.5, E.outCubic);
    S.bg('void', { u_c1: hex('#123826'), u_c2: hex('#030a06'), u_stars: 0, u_warp: 0, u_grid: 0.4 });
    const cam = St.camera({ eye: [Math.sin(t * 0.25) * 0.12, 0.02 + Math.sin(t * 0.19) * 0.04, M.mix(1.4, 3.05, into)], at: [0, 0.0, 0], roll: Math.sin(t * 0.3) * 0.015 });
    // the receipt (a long strip of thermal paper, zigzag tear at the top)
    S.card(cam, { mode: 'paper', tint: [0.985, 0.975, 0.95], model: Mat.translate(0, -0.35, 0), size: [2.7, 3.0], zigzag: 26 }, 'scene');
    // header
    S.text(D.txt('term', 'YOUR LOCAL SUPERMARKET  •  TAX INVOICE', 0.07), { cam, style: 'fill', col: [0.3, 0.24, 0.38], model: Mat.translate(0, 0.98, 0.001), alpha: 0.9 });
    // the drawing (thermal ink), morphing through the verse
    const [A, B, k, ci] = chainAt(V1, t);
    const ib = S.batch();
    const dm = Mat.chain(Mat.translate(0, 0.42, 0), Mat.scale(0.52, 0.52, 1));
    St.emit(ib, A, B, k, { model: dm, time: t, jitter: 0.004, passes: 2, swirl: 0.35, stagger: 0.5 });
    S.ink(ib, cam, { intensity: 1 });
    // colour accents (marker) on paper
    const mk = S.batch(), nb = S.batch();
    const vi = chainIdx(V1, t);
    if (vi === 2) { // half the country: the hatched half fills red, a counter runs
      const n = Math.floor(M.clamp(H.seg(t, 24.4, 25.6)) * 13500000);
      S.text(D.txt('news', n.toLocaleString('en-AU'), 0.16), { cam, style: 'fill', col: [0.86, 0.1, 0.12], model: Mat.translate(0.78, 0.66, 0.001) });
      S.text(D.txt('news', 'CUSTOMERS', 0.09), { cam, style: 'fill', col: [0.86, 0.1, 0.12], model: Mat.translate(0.78, 0.52, 0.001) });
      for (const sg of Sh.hatchEll(-0.35, 0.05, 0.5, 0.55, 0.8, 0.07)) St.emitRaw(mk, [{ p: sg, c: [0.9, 0.15, 0.15], w: 0.01 }], { model: dm, alpha: H.ramp(t, 24.4, 24.9) * 0.6 });
    }
    if (vi === 3) { // unexpected item in the bagging area
      const bl = Math.floor(t * 4) % 2 ? 1 : 0.25;
      S.text(D.txt('corpK', 'UNEXPECTED ITEM', 0.075), { cam, style: 'fill', col: [0.86, 0.1, 0.12], model: Mat.translate(0.0, 0.07, 0.002), alpha: bl });
      S.text(D.txt('corpK', 'IN BAGGING AREA', 0.075), { cam, style: 'fill', col: [0.86, 0.1, 0.12], model: Mat.translate(0.0, -0.03, 0.002), alpha: bl });
      St.emitRaw(nb, [{ p: [[0.53, -0.265, 0], [0.86, -0.265, 0]], c: C.red, w: 0.012 }], { model: dm, alpha: 0.6 + 0.4 * Math.sin(t * 30) });
    }
    if (vi === 4) { // points ticking up on the card
      const pts = 4000 + Math.floor(H.seg(t, 27.8, 28.9) * 210);
      S.text(D.txt('news', pts.toLocaleString('en-AU') + ' PTS', 0.16), { cam, style: 'fill', col: [0.1, 0.55, 0.25], model: Mat.translate(0.95, 0.58, 0.001), alpha: H.ramp(t, 27.8, 28.0) });
    }
    if (vi === 5) stamp(S, t, 30.42, '50c OFF', 0.95, 0.65, { cam, size: 0.12, rot: 0.18 });
    if (vi === 6) { // the stranger: a green screen glow and the hooded ibis behind the laptop
      St.emitRaw(nb, [{ p: Sh.rrect(0, 0.23, 1.06, 0.62, 0.01), c: C.term, w: 0.01, closed: true }], { model: dm, alpha: 0.8 * H.ramp(t, 31.3, 31.6) });
      St.emitRaw(mk, SH.hacker.strokes, { model: Mat.chain(dm, Mat.translate(1.35, 0.05, 0), Mat.scale(-0.6, 0.6, 1)), color: [0.1, 0.55, 0.3], alpha: H.ramp(t, 31.4, 31.8) });
      S.text(D.txt('term', 'whoami', 0.06, { align: 'left' }), { cam, style: 'fill', col: [0.1, 0.9, 0.4], glow: 3, glowCol: [0.1, 1, 0.4], model: Mat.chain(dm, Mat.translate(-0.45, 0.4, 0.002), Mat.scale(1.6, 1.6, 1)), alpha: H.ramp(t, 31.7, 31.8) });
    }
    if (vi === 7) stamp(S, t, 33.46, 'IDENTIFIED', 0.95, 0.66, { cam, size: 0.11, rot: 0.15 });
    S.neon(nb, cam, { intensity: 0.8 });
    S.solid(mk, cam, { minPx: 1.2 });
    // printed lines: the sung line prints on the receipt with a dotted leader and a price
    const shown = [];
    for (let r = 0; r < RECEIPT.length; r++) if (t >= lineS(RECEIPT[r][0]) - 0.1) shown.push(r);
    const cur = shown.length ? shown[shown.length - 1] : -1;
    const scroll = (rr) => { const L0 = lineS(RECEIPT[rr][0]); return E.outCubic(H.seg(t, L0 - 0.1, L0 + 0.15)); };
    for (const r of shown) {
      const [li, price] = RECEIPT[r];
      const age = cur - r - 1 + scroll(cur);
      const y = -0.3 - 0.13 * 2 + age * 0.13;
      if (y > -0.05) continue;
      const fade = M.clamp((-0.08 - y) / 0.06);
      D.lyric(S, li, t, { font: 'term', size: 0.1, maxW: 1.95, x: -1.22, y, cam, col: [0.3, 0.24, 0.38], anim: 'type', upper: true, until: 1e9, hold: 0, lead: 0.02, charStagger: 0.012, align: 'left', alpha: fade });
      if (t > lineE(li) - 0.2) S.text(D.txt('term', price, 0.1, { align: 'right' }), { cam, style: 'fill', col: [0.3, 0.24, 0.38], model: Mat.translate(1.2, y, 0.001), alpha: fade * H.ramp(t, lineE(li) - 0.2, lineE(li)) });
    }
    hud(S, t);
  }
  // pre-chorus 34.42 – 42.85: the media statement, then the kerbside giveaway
  function pre(S, t) {
    const P = S.post;
    const cam0 = H.flat();
    if (t < 37.65) {
      P.grain = 0.04; P.vig = 0.35; P.bloom = 0.4; P.bloomThresh = 0.8;
      paperBg(S, 1, { paper: [0.97, 0.97, 0.95] });
      const cam = St.camera({ eye: [0, 0, 3.0 - H.seg(t, 34.42, 37.65) * 0.5], at: [0, 0, 0], roll: -0.02 });
      S.text(D.txt('corpK', 'MEDIA STATEMENT', 0.13), { cam, style: 'fill', col: CORP_BLUE, model: Mat.translate(-0.55, 0.72, 0) });
      S.card(cam, { mode: 'flat', tint: CORP_BLUE, model: Mat.translate(0, 0.6, 0), size: [3.0, 0.012] }, 'over');
      S.text(D.txt('corp', 'FOR IMMEDIATE RELEASE  •  Page 1 of 1  •  Approved by Legal', 0.045), { cam, style: 'fill', col: NAVY, model: Mat.translate(0, 0.53, 0), alpha: 0.7 });
      D.lyric(S, 12, t, { font: 'corpB', size: 0.13, maxW: 2.8, y: 0.25, cam, col: NAVY, anim: 'type', until: 37.65, hold: 0 });
      // EXTREMELY / SERIOUSLY rubber stamps on the beat
      const e0 = tokT(13, 0), s0 = tokT(13, 1);
      stamp(S, t, e0, 'EXTREMELY', -0.55, -0.25, { cam, size: 0.28, rot: -0.1 });
      stamp(S, t, s0, 'SERIOUSLY', 0.65, -0.58, { cam, size: 0.28, rot: 0.08 });
      P.shake = H.shake(H.pulse(t, e0, 0.15) * 1.4 + H.pulse(t, s0, 0.15) * 1.4, t);
      P.zoom = 1 + H.pulse(t, e0, 0.15) * 0.03 + H.pulse(t, s0, 0.15) * 0.03;
      hud(S, t);
      return;
    }
    // the giveaway: a cardboard box on the nature strip, a hand-lettered FREE sign, bin chickens moving in
    S.cut('kerb');
    P.grain = 0.06; P.vig = 0.5; P.bloom = 0.9; P.sat = 1.1;
    const fl = t > 41.95 ? (t < 42.55 ? flicker(t, 41.95, 3, 0.6) * (1 - H.seg(t, 42.4, 42.8)) : 0) : 1;
    S.bg('kerb', { u_skyTop: hex('#02040c'), u_skyBot: hex('#0d0b22'), u_lampCol: hex('#ffc46b'), u_hor: -0.05, u_lamp: 0.25, u_scroll: t * 0.02, u_flick: fl });
    const cam = St.camera({ eye: [0.25 + Math.sin(t * 0.3) * 0.1, 0.05, 3.2 - H.seg(t, 37.65, 42.8) * 0.7], at: [0.15, -0.3, 0] });
    // box
    const bx = 0.2, by = -0.62;
    const b = S.batch();
    St.emitRaw(b, Sh.parcel({ col: C.brown }).strokes, { model: Mat.chain(Mat.translate(bx, by, 0), Mat.scale(0.6, 0.6, 1)), alpha: fl * 0.9 + 0.1 });
    // spilling papers (IDs and folders)
    for (let i = 0; i < 7; i++) {
      const a0 = 38.0 + i * 0.32;
      const u = H.seg(t, a0, a0 + 1.4);
      if (u <= 0) continue;
      const x = bx + (R.hash(i) - 0.5) * 1.4 * u, y = by + 0.15 + Math.sin(u * Math.PI) * 0.35 - u * 0.25;
      St.emitRaw(b, (i % 2 ? SH.folder : SH.id).strokes, { model: Mat.chain(Mat.translate(x, y, 0.05), Mat.rotZ((R.hash(i + 3) - 0.5) * 2 * u), Mat.scale(0.18, 0.18, 1)), alpha: 0.9 * (fl * 0.8 + 0.2) });
    }
    // bin chickens walk in from the left
    for (let i = 0; i < 2; i++) {
      const w = E.outCubic(H.seg(t, 39.2 + i * 0.5, 40.8 + i * 0.5));
      const x = M.mix(-2.4, -0.55 - i * 0.55, w);
      const peck = w > 0.99 ? Math.max(0, Math.sin(t * 6 + i * 2)) * 0.7 : 0;
      St.emitRaw(b, Sh.ibis({ walk: w < 0.99 ? t * 10 + i : 0, peck }).strokes, { model: Mat.chain(Mat.translate(x, -0.45 - i * 0.05, 0.1), Mat.scale(-0.42, 0.42, 1)), alpha: fl * 0.9 + 0.1 });
    }
    S.neon(b, cam, { intensity: 1.1 });
    // FREE sign (cardboard, marker)
    const ft = tokT(15, 5);
    const up = E.outBack(H.seg(t, ft - 0.25, ft + 0.05), 2);
    if (up > 0) {
      const m = Mat.chain(Mat.translate(bx + 0.05, by + 0.42, 0.06), Mat.rotZ(0.08), Mat.scale(up, up, 1));
      S.card(cam, { mode: 'paper', tint: [0.78, 0.6, 0.4], model: m, size: [0.62, 0.34] }, 'over');
      S.text(D.txt('marker', 'FREE', 0.24), { cam, style: 'fill', col: [0.08, 0.06, 0.05], model: Mat.mul(m, Mat.translate(0, -0.02, 0.001)) });
      S.text(D.txt('marker', 'help yourself', 0.06), { cam, style: 'fill', col: [0.08, 0.06, 0.05], model: Mat.mul(m, Mat.translate(0.05, -0.13, 0.001)) });
    }
    // lyric: hand lettering above the street
    D.lyric(S, 14, t, { font: 'hand', size: 0.15, maxW: 3.2, y: 0.62, cam: cam0, st: ST.white, style: 'fill', col: [1, 1, 1], col2: [0, 0, 0], outline: 3, anim: 'pop', hold: 0.3 });
    D.lyric(S, 15, t, { font: 'hand', size: 0.15, maxW: 3.2, y: 0.62, cam: cam0, style: 'fill', col: [1, 0.86, 0.2], col2: [0, 0, 0], outline: 3, anim: 'pop', hold: 0.4, until: 42.3 });
    P.fade = H.ramp(t, 42.45, 42.84);
    hud(S, t, 1 - P.fade);
  }

  // ================================================================ CHORUSES
  const nrm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  // time of the occ-th token of line li that starts with w
  const wt = (li, w, occ = 0) => { let n = 0; for (const tk of D.TOK[li].toks) if (nrm(tk.txt).startsWith(w) && n++ === occ) return tk.t0; return lineS(li); };
  let SHX = {};
  function neonDraw(S, cam, A, B, k, t, o = {}) {
    const b = S.batch();
    St.emit(b, A, B, k, Object.assign({ time: t, swirl: 0.35, stagger: 0.5 }, o));
    S.neon(b, cam, { intensity: o.intensity || 1.1 });
    return b;
  }
  function lemniscate(cx, cy, r, n = 64) {
    const p = [];
    for (let i = 0; i < n; i++) { const q = (i / n) * M.TAU, d = 1 + Math.sin(q) ** 2; p.push([cx + (r * Math.cos(q)) / d, cy + (r * Math.sin(q) * Math.cos(q)) / d, 0]); }
    return p;
  }
  // the sung line as part of the picture: chunky neon-sign lettering along the top
  function topLine(S, li, t, o = {}) {
    D.lyric(S, li, t, Object.assign({ font: 'comic', size: 0.14, maxW: 3.3, y: 0.72, col: [1, 1, 1], col2: [0.02, 0.02, 0.02], outline: 6, glow: 2, glowCol: o.glowCol || [0.1, 1, 0.45], anim: 'pop', hold: 0.25 }, o));
  }
  function chorusWorld(S, t, which, hookOn) {
    const k = H.kick(t, 0.14);
    if (which === 2) {
      S.bg('harbour', { u_skyTop: hex('#02030d'), u_skyBot: hex('#14123a'), u_water: hex('#030716'), u_glow: hex('#2a6bff'), u_hor: -0.32, u_refl: 1, u_flash: k * 0.6, u_flashCol: hex('#19e37b'), u_flashPos: [0, 0.2] });
      return;
    }
    const xmas = which === 3;
    outback(S, t, {
      u_speed: t * 2.2, u_pulse: k, u_road: 1, u_lights: xmas ? 1 : 0, u_sunY: hookOn ? 0.2 : -0.02, u_sunR: hookOn ? 0.42 : 0.3, u_camH: 0.35,
      u_skyBot: xmas ? hex('#7a1c3a') : hex('#a1361c'), u_gridCol: xmas ? hex('#ff3b3b') : hex('#19e37b'), u_roll: Math.sin(t * 0.5) * 0.02,
    });
  }
  // "I've been hacked again, mate / I've been hacked again!"
  function hook(S, t, la, lb) {
    const P = S.post, flat = H.flat();
    const iv1 = wt(la, 'ive'), h1 = wt(la, 'hacked'), a1 = wt(la, 'again'), m1 = wt(la, 'mate');
    const iv2 = wt(lb, 'ive'), h2 = wt(lb, 'hacked'), a2 = wt(lb, 'again');
    const end1 = iv2 - 0.1, end2 = lineE(lb) + 0.1;
    // the bloke on the left: phone buzzing, then the facepalm, then the shrug
    const bl = [{ shape: SHX.phone, t: -1 }, { shape: SH.facepalm, t: h1, lead: 0.08, dur: 0.25 }, { shape: SH.shrug, t: h2, lead: 0.08, dur: 0.25 }];
    const [A, B, k] = chainAt(bl, t);
    const bm = Mat.chain(Mat.translate(-1.28, -0.2 + H.kick(t, 0.1) * 0.02, 0), Mat.scale(0.72, 0.72, 1));
    neonDraw(S, flat, A, B, k, t, { model: bm, intensity: 1.2 });
    if (t < h1) { const b = S.batch(); for (let i = 0; i < 3; i++) { const u = ((t * 2.5 + i / 3) % 1); ring(b, -1.28 + 0.29 * 0.72, -0.2 + 0.47 * 0.72, 0.04 + u * 0.2, [1, 0.3, 0.3], 0.008, 1 - u, 36); } S.neon(b, flat); }
    const X = 0.32;
    if (t < end1 + 0.4) {
      word(S, t, 'I’VE BEEN', iv1, { font: 'comic', size: 0.13, x: X, y: 0.62, anim: 'pop', st: ST.comicW, until: end1, exitDur: 0.2 });
      word(S, t, 'HACKED', h1, { font: 'chrome', size: 0.44, x: X, y: 0.27, anim: 'slam', st: ST.chrome, until: end1, exitDur: 0.2, breathe: 0.05 });
      word(S, t, 'AGAIN,', a1, { font: 'chrome', size: 0.36, x: X, y: -0.14, anim: 'drop', st: ST.green, until: end1, exitDur: 0.2 });
      word(S, t, 'MATE', m1, { font: 'comic', size: 0.32, x: X + 0.1, y: -0.52, anim: 'stamp', rot: -0.09, st: ST.comic, until: end1, exitDur: 0.2, shadow: true });
    }
    if (t >= end1) {
      const sw = Math.sin((t - iv2) * 3) * 0.04;
      word(S, t, 'I’VE BEEN', iv2, { font: 'comic', size: 0.13, x: X, y: 0.64, anim: 'pop', st: ST.comicW, until: end2, exitDur: 0.25 });
      word(S, t, 'HACKED', h2, { font: 'chrome', size: 0.5, x: X, y: 0.24, anim: 'slam', st: ST.red, rot: 0.05 + sw, until: end2, exitDur: 0.25, breathe: 0.06 });
      word(S, t, 'AGAIN!', a2, { font: 'chrome', size: 0.5, x: X, y: -0.26, anim: 'slam', st: ST.gold, rot: -0.04 - sw, until: end2, exitDur: 0.25, breathe: 0.06 });
      // a red alarm wash on the second line
      P.tint = [1, 0.85 + 0.15 * Math.cos((t - h2) * 12), 0.85 + 0.15 * Math.cos((t - h2) * 12)];
    }
    for (const x of [h1, a1, m1, h2, a2]) glitchHit(P, t, x, x === h1 || x === h2 ? 1 : 0.55);
    chromeFlash(P, t, h1, 0.55); chromeFlash(P, t, h2, 0.55);
    P.zoom = 1 + H.pulse(t, h1, 0.2) * 0.05 + H.pulse(t, h2, 0.2) * 0.05 + H.kick(t, 0.1) * 0.012;
    P.shake = H.shake(H.pulse(t, h1, 0.2) * 1.5 + H.pulse(t, h2, 0.2) * 1.5 + H.pulse(t, m1, 0.15), t);
  }

  // ---- picture beats used by the choruses (each gets the line index it illustrates)
  function shared(S, t, li) {
    const flat = H.flat(), ts = wt(li, 'shared');
    topLine(S, li, t);
    const n = 14, fan = E.outCubic(H.seg(t, ts, ts + 0.6));
    const b = S.batch();
    for (let i = n - 1; i >= 0; i--) {
      const q = (i / n) * M.TAU + t * 0.4;
      const x = Math.cos(q) * 1.35 * fan, y = -0.12 + Math.sin(q) * 0.5 * fan, r = (R.hash(i) - 0.5) * 0.6 * fan;
      if (i && fan <= 0.01) continue;
      St.emit(b, SH.id, null, 0, { model: Mat.chain(Mat.translate(x, y, -i * 0.01), Mat.rotZ(r), Mat.scale(i ? 0.3 : 0.5, i ? 0.3 : 0.5, 1)), alpha: i ? 0.85 : 1, from: 0, to: H.ramp(t, lineS(li) - 0.1, lineS(li) + 0.5), revealGlobal: true });
    }
    S.neon(b, flat, { intensity: 1.15 });
    if (fan > 0) S.parts(flat, { mode: 'sparkle', t0: ts, count: 250, origin: [0, -0.12, 0], spread: 1.4, life: 1.2, size: 0.016, seed: 7 });
  }
  function million(S, t, li) {
    const tm = wt(li, 'million'), tf = wt(li, 'brand');
    topLine(S, li, t, { glowCol: [1, 0.75, 0.05] });
    const cam = St.camera({ eye: [Math.sin(t * 0.4) * 0.3, 0.55, 3.2], at: [0, 0.1, -3] });
    const grow = H.ramp(t, tm - 0.3, tf + 0.4, E.inQuad);
    const N = 6 + Math.floor(grow * 94);
    const b = S.batch();
    for (let i = 0; i < N; i++) {
      const row = Math.floor(i / 11), col = i % 11;
      const z = 0.4 - row * 1.3, x = (col - 5) * 0.55 + (row % 2) * 0.27;
      const hop = Math.max(0, Math.sin(t * 9 + i * 1.7)) * 0.08;
      const sh = i % 3 === 0 ? SH.cheer : i % 3 === 1 ? SHX.wave : SH.bloke;
      const hue = i % 2 ? [1, 0.8, 0.1] : [0.1, 1, 0.45];
      St.emitRaw(b, sh.strokes, { model: Mat.chain(Mat.translate(x, -0.55 + 0.42 + hop, z), Mat.scale(0.42, 0.42, 1)), color: hue, alpha: M.clamp((N - i) / 4) * (1 - row * 0.08) });
    }
    S.neon(b, cam, { intensity: 0.75 });
    const cnt = Math.floor(Math.pow(H.seg(t, tm, tf + 0.6), 2.2) * 1000000);
    if (t > tm) S.card(H.flat(), { mode: 'flat', tint: [0, 0, 0], model: Mat.translate(0, -0.8, 0), size: [2.2, 0.22], alpha: 0.65 }, 'over');
    word(S, t, cnt.toLocaleString('en-AU') + ' NEW FRIENDS', tm, { font: 'news', size: 0.16, y: -0.8, anim: 'pop', st: ST.neonY, until: lineE(li) + 0.1, exitDur: 0.15, top: true });
  }
  function birthday(S, t, li) {
    const flat = H.flat(), tb = wt(li, 'birth');
    topLine(S, li, t, { glowCol: [1, 0.2, 0.6] });
    const b = neonDraw(S, flat, SH.cake, null, 0, t, { model: Mat.chain(Mat.translate(-0.75, -0.22, 0), Mat.scale(0.62, 0.62, 1)), from: 0, to: H.ramp(t, lineS(li) - 0.15, lineS(li) + 0.45), revealGlobal: true });
    // candle flames
    const fb = S.batch();
    for (let i = 0; i < 3; i++) ring(fb, -0.75 + (i - 1) * 0.22 * 0.62, -0.22 + 0.62 * 0.62 + Math.sin(t * 20 + i) * 0.005, 0.02 + 0.006 * Math.sin(t * 30 + i * 2), [1, 0.7, 0.2], 0.012, H.ramp(t, lineS(li) + 0.3, lineS(li) + 0.5), 16);
    S.neon(fb, flat, { intensity: 1.4 });
    void b;
    word(S, t, '12/03/1984', tb, { font: 'chrome', size: 0.3, x: 0.75, y: -0.15, anim: 'slam', st: ST.gold, until: lineE(li) + 0.15, exitDur: 0.15, breathe: 0.04 });
    word(S, t, 'D.O.B. CONFIRMED', tb + 0.25, { font: 'term', size: 0.09, x: 0.75, y: -0.42, anim: 'fade', st: ST.neonG, until: lineE(li) + 0.15, exitDur: 0.15 });
    glitchHit(S.post, t, tb, 0.5);
  }
  function address(S, t, li) {
    const flat = H.flat(), ta = wt(li, 'address'), th = wt(li, 'home');
    topLine(S, li, t, { glowCol: [0.1, 0.65, 1] });
    neonDraw(S, flat, SH.house, null, 0, t, { model: Mat.chain(Mat.translate(-0.45, -0.3, 0), Mat.scale(0.5, 0.5, 1)), from: 0, to: H.ramp(t, lineS(li) - 0.15, th + 0.4), revealGlobal: true });
    // a map pin drops onto the roof
    const d = E.outBounce(H.seg(t, th, th + 0.55));
    if (t > th) {
      const pb = S.batch(), py = M.mix(1.3, 0.25, d);
      St.emitRaw(pb, [{ p: Sh.pl([[0, 0], [-0.1, 0.16], ...Sh.arc(0, 0.2, 0.1, Math.PI * 1.2, -Math.PI * 0.2, 16), [0.1, 0.16], [0, 0]]), c: C.red, w: 0.016, closed: true }, { p: Sh.circ(0, 0.2, 0.035, 12), c: C.white, w: 0.01, closed: true }], { model: Mat.translate(-0.45, py, 0.01) });
      S.neon(pb, flat, { intensity: 1.4 });
    }
    // the street sign, typed out on "address"
    if (t > ta - 0.1) {
      const L = D.txt('news', '7 GUM TREE CRT', 0.15), L2 = D.txt('news', 'WOOP WOOP NSW 2999', 0.1);
      const k = H.seg(t, ta - 0.1, ta + 0.35);
      S.card(flat, { mode: 'flat', tint: [0.05, 0.4, 0.15], model: Mat.translate(0.95, 0.0, 0), size: [L.width + 0.2, 0.42], alpha: M.clamp(k * 4) }, 'over');
      S.text(L, { cam: flat, style: 'fill', col: [1, 1, 1], model: Mat.translate(0.95, 0.07, 0.01), anim: writeOn(k * 1.15, L) });
      S.text(L2, { cam: flat, style: 'fill', col: [1, 1, 1], model: Mat.translate(0.95, -0.11, 0.01), anim: writeOn(H.seg(t, ta + 0.2, ta + 0.6) * 1.15, L2) });
    }
  }
  function exportShot(S, t, li, which) {
    const P = S.post, flat = H.flat();
    const tl = wt(li, 'latest'), te = wt(li, 'export'), ta = wt(li, 'australia');
    const cam = St.camera({ eye: [0.2 + Math.sin(t * 0.3) * 0.15, 0.1, 3.3], at: [0.2, -0.05, 0] });
    // crane lowers the container (with the bloke's face on it) onto the ship
    const low = E.inOutCubic(H.seg(t, lineS(li) - 0.2, te + 0.1));
    const b = S.batch();
    St.emit(b, SH.crane, null, 0, { model: Mat.chain(Mat.translate(-0.9, -0.05, 0), Mat.scale(0.62, 0.62, 1)) });
    St.emit(b, SH.ship, null, 0, { model: Mat.chain(Mat.translate(0.55 + H.seg(t, te + 0.6, te + 3) * 0.4, -0.72 + Math.sin(t * 1.6) * 0.012, 0), Mat.scale(0.6, 0.6, 1)) });
    const cx = M.mix(-0.9 + 1.4 * 0.62, 0.45, H.ramp(t, lineS(li) - 0.2, tl)), cy = M.mix(0.25, -0.38, low);
    St.emitRaw(b, [{ p: [[-0.9 + 1.4 * 0.62 + (cx - (-0.9 + 1.4 * 0.62)), 0.29, 0], [cx, cy + 0.27, 0]], c: C.white, w: 0.005 }]);
    St.emit(b, SH.container, null, 0, { model: Mat.chain(Mat.translate(cx, cy, 0), Mat.scale(0.3, 0.3, 1)), color: which === 2 ? C.sky : C.red });
    St.emitRaw(b, Sh.blokeBust().strokes, { model: Mat.chain(Mat.translate(cx, cy - 0.12, 0.01), Mat.scale(0.22, 0.22, 1)), color: C.gold });
    S.neon(b, cam, { intensity: 1.15 });
    word(S, t, 'I’M AUSTRALIA’S', ta - 0.25, { font: 'comic', size: 0.14, y: 0.78, anim: 'pop', st: ST.comicW, until: lineE(li) + 0.05, exitDur: 0.2 });
    word(S, t, 'LATEST', tl, { font: 'chrome', size: 0.3, x: -0.55, y: 0.52, anim: 'slam', st: ST.chrome, until: lineE(li) + 0.05, exitDur: 0.2 });
    word(S, t, 'EXPORT', te, { font: 'chrome', size: 0.3, x: 0.62, y: 0.52, anim: 'slam', st: ST.gold, until: lineE(li) + 0.05, exitDur: 0.2 });
    glitchHit(P, t, te, 0.6); chromeFlash(P, t, te, 0.3);
    if (t > te + 0.1) stamp(S, t, te + 0.12, 'EXPORT GRADE • FRAGILE', 0.75, 0.05, { size: 0.07, rot: 0.06, col: [1, 0.85, 0.2], neon: true, until: lineE(li) + 0.05 });
  }
  function cheap(S, t, li, sectionEnd) {
    const P = S.post, flat = H.flat();
    const tm = wt(li, 'much'), tl = wt(li, 'less'), ts = wt(li, 'selling');
    topLine(S, li, t, { glowCol: [1, 0.2, 0.2] });
    const sw = Math.sin(t * 3.2) * 0.12 * (1 - H.seg(t, tl, tl + 1.2) * 0.7);
    const m = Mat.chain(Mat.translate(-0.25, 0.05, 0), Mat.rotZ(sw - 0.15), Mat.scale(0.95, 0.95, 1));
    neonDraw(S, flat, SH.tag, null, 0, t, { model: m, from: 0, to: H.ramp(t, lineS(li) - 0.32, ts), revealGlobal: true, intensity: 1.2 });
    const tx = Mat.chain(m, Mat.translate(-0.12, 0, 0.01));
    if (t > ts) {
      S.text(D.txt('chrome', '$99.99', 0.24), Object.assign({ cam: flat, model: tx, alpha: 1 - H.ramp(t, tl, tl + 0.1) * 0.6 }, ST.neonY));
      const k = H.seg(t, tm, tm + 0.18);
      if (k > 0) { const b = S.batch(); St.emitRaw(b, [{ p: [[-0.45, -0.07, 0], [-0.45 + 0.68 * k, 0.07, 0]], c: C.red, w: 0.03 }], { model: tx }); S.neon(b, flat, { intensity: 1.4 }); }
    }
    word(S, t, '2¢', tl, { font: 'chrome', size: 0.6, x: 0.95, y: -0.2, anim: 'stamp', rot: 0.1, st: ST.red, until: sectionEnd - 0.1, exitDur: 0.15, shadow: true, breathe: 0.06 });
    if (t > tl) { glitchHit(P, t, tl, 0.8); chromeFlash(P, t, tl, 0.4); }
    if (t > tl + 0.5) stamp(S, t, nearestBeat(tl + 0.88), 'CLEARANCE', -0.25, -0.62, { size: 0.16, rot: -0.08, neon: true, until: sectionEnd - 0.1 });
    if (t > tl) S.parts(flat, { mode: 'confetti', t0: tl, count: 400, origin: [0.95, 0.3, 0], spread: 1.5, grav: 1.2, life: 2.0, size: 0.02, seed: 11 });
  }
  function noShop(S, t, li) {
    const flat = H.flat(), tsh = wt(li, 'shop'), tth = wt(li, 'there');
    topLine(S, li, t);
    const roll = E.outCubic(H.seg(t, lineS(li) - 0.2, tsh + 0.2));
    neonDraw(S, flat, SH.trolley, null, 0, t, { model: Mat.chain(Mat.translate(M.mix(-2.6, -0.1, roll), -0.2, 0), Mat.scale(0.75, 0.75, 1)) });
    stamp(S, t, tth, 'NEVER SHOPPED HERE', 0.15, -0.1, { size: 0.15, rot: -0.12, neon: true });
    glitchHit(S.post, t, tth, 0.5);
  }
  function viaFriend(S, t, li) {
    const flat = H.flat(), tf = wt(li, 'friend'), tg = wt(li, 'get');
    topLine(S, li, t);
    const me = [0.95, -0.2], mate = [-0.15, -0.2], hk = [-1.25, -0.2];
    const b = S.batch();
    St.emitRaw(b, SH.bloke.strokes, { model: Mat.chain(Mat.translate(me[0], me[1], 0), Mat.scale(0.42, 0.42, 1)), color: C.gold });
    St.emitRaw(b, SH.cheer.strokes, { model: Mat.chain(Mat.translate(mate[0], mate[1], 0), Mat.scale(0.42, 0.42, 1)), color: C.green });
    St.emitRaw(b, SH.hacker.strokes, { model: Mat.chain(Mat.translate(hk[0], hk[1] - 0.12, 0), Mat.scale(-0.4, 0.4, 1)), color: C.term, alpha: H.ramp(t, lineS(li) - 0.2, lineS(li) + 0.3) });
    // the link: hacker -> Gazza -> me
    const k1 = H.seg(t, tg - 0.1, tg + 0.45), k2 = H.seg(t, tf - 0.15, tf + 0.35);
    St.emitRaw(b, [{ p: [[hk[0] + 0.25, 0.05, 0], [mate[0] - 0.2, 0.05, 0]], c: C.red, w: 0.012 }], { to: k1 });
    St.emitRaw(b, [{ p: [[mate[0] + 0.2, 0.05, 0], [me[0] - 0.2, 0.05, 0]], c: C.red, w: 0.012 }], { to: k2 });
    for (const [k, x0, x1] of [[k1, hk[0] + 0.25, mate[0] - 0.2], [k2, mate[0] + 0.2, me[0] - 0.2]]) if (k > 0 && k < 1) ring(b, M.mix(x0, x1, k), 0.05, 0.03, [1, 0.3, 0.3], 0.012, 1, 16);
    S.neon(b, flat, { intensity: 1.2 });
    osd(S, 'GAZZA (MATE SINCE YEAR 7)', mate[0] - 0.62, -0.7, 0.075, H.ramp(t, lineS(li), lineS(li) + 0.3), [0.6, 1, 0.7]);
    osd(S, 'YOU', me[0] - 0.08, -0.7, 0.085, 1, [1, 0.9, 0.4]);
    if (t > tf) stamp(S, t, tf, 'HACKED VIA A MATE', 0.4, 0.3, { size: 0.1, rot: 0.08, neon: true });
  }
  function chorus(S, t, which) {
    const P = S.post;
    P.bloom = 0.8; P.bloomThresh = 0.6; P.vig = 0.45; P.grain = 0.04; P.sat = 1.15; P.ca = 0.0015; P.contrast = 1.05;
    const L0 = which === 1 ? 16 : which === 2 ? 40 : 64;
    const hookOn = t < lineE(L0 + 1) + 0.15;
    chorusWorld(S, t, which, hookOn);
    if (which === 2) { // the harbour skyline sits on the water line in every chorus 2 shot
      const hb = S.batch();
      St.emit(hb, SH.harbour, null, 0, { model: Mat.chain(Mat.translate(0.15, -0.115, 0), Mat.scale(0.8, 0.8, 1)), alpha: hookOn ? 0.55 : 0.4 });
      S.neon(hb, H.flat(), { intensity: 0.9 });
    }
    const t0 = which === 1 ? 42.85 : which === 2 ? 87.53 : 150.80;
    P.flash = [1, 1, 1, H.pulse(t, t0, 0.15) * 0.6];
    if (hookOn) hook(S, t, L0, L0 + 1);
    else {
      const li = D.lineIndexAt(t, 0.12);
      if (li >= L0 + 2) S.cut('l' + li);
      const end = which === 1 ? 58.62 : which === 2 ? 101.98 : 165.04;
      const f = {
        1: { 18: shared, 19: million, 20: birthday, 21: address, 22: (S, t, li) => exportShot(S, t, li, 1), 23: (S, t, li) => cheap(S, t, li, end) },
        2: { 42: noShop, 43: viaFriend, 44: birthday, 45: address, 46: (S, t, li) => exportShot(S, t, li, 2), 47: (S, t, li) => cheap(S, t, li, end) },
        3: { 66: breachMail, 67: breachmas, 68: monitoring, 69: eternity, 70: lovelyEmail, 71: valueMe },
      }[which];
      const fn = f[Math.min(li, L0 + 7)];
      if (fn) fn(S, t, Math.min(li, L0 + 7));
      for (let l = L0 + 2; l <= L0 + 7; l++) P.zoom = Math.max(P.zoom, 1 + H.pulse(t, lineS(l), 0.2) * 0.04);
      P.zoom += H.kick(t, 0.1) * 0.012;
    }
    hud(S, t);
  }
  // chorus 3 picture beats: an Aussie Christmas of breach letters
  function breachMail(S, t, li) {
    const flat = H.flat(), tn = wt(li, 'breach');
    topLine(S, li, t, { glowCol: [1, 0.2, 0.2] });
    const b = S.batch();
    St.emit(b, SH.letterbox, null, 0, { model: Mat.chain(Mat.translate(-0.2, -0.1, 0), Mat.scale(0.75, 0.75, 1)) });
    const n = Math.floor(H.seg(t, tn - 0.3, lineE(li) + 0.3) * 26);
    for (let i = 0; i < n; i++) {
      const t0 = tn - 0.3 + i * 0.07, u = H.seg(t, t0, t0 + 0.8);
      const x = M.mix((R.hash(i) - 0.5) * 3.4, 0.0 + (R.hash(i + 9) - 0.5) * 1.4, u), y = M.mix(1.2, -0.65 + R.hash(i + 4) * 0.5, E.outBounce(u));
      St.emitRaw(b, SH.envelope.strokes, { model: Mat.chain(Mat.translate(x, y, 0.02), Mat.rotZ((R.hash(i + 2) - 0.5) * 1.2), Mat.scale(0.22, 0.22, 1)), color: i % 2 ? C.white : C.gold });
    }
    S.neon(b, flat, { intensity: 1.1 });
    if (t > tn) word(S, t, 'NOTICE OF DATA BREACH', tn, { font: 'news', size: 0.13, x: 0.6, y: 0.4, rot: 0.06, anim: 'stamp', st: ST.neonR, until: lineE(li) + 0.1, exitDur: 0.15 });
  }
  function breachmas(S, t, li) {
    const flat = H.flat(), tc = wt(li, 'christmas');
    topLine(S, li, t, { glowCol: [0.1, 1, 0.45] });
    const b = S.batch();
    St.emit(b, SH.tree, null, 0, { model: Mat.chain(Mat.translate(-0.7, -0.2, 0), Mat.scale(0.7, 0.7, 1)), color: C.green, from: 0, to: H.ramp(t, lineS(li) - 0.2, lineS(li) + 0.4), revealGlobal: true });
    for (let i = 0; i < 7; i++) {
      const x = -0.7 + (R.hash(i * 2.2) - 0.5) * 0.7 * (1 - (i / 7) * 0.6), y = -0.55 + (i / 7) * 0.8;
      St.emitRaw(b, (i % 2 ? SH.bell : SH.envelope).strokes, { model: Mat.chain(Mat.translate(x, y, 0.01), Mat.rotZ(Math.sin(t * 3 + i) * 0.2), Mat.scale(0.12, 0.12, 1)), color: i % 2 ? C.gold : C.red, alpha: H.ramp(t, lineS(li) + i * 0.1, lineS(li) + i * 0.1 + 0.2) });
    }
    St.emitRaw(b, [{ p: Sh.star(-0.7, -0.2 + 0.92 * 0.7 + 0.06, 0.09, 0.04), c: C.gold, w: 0.014, closed: true }]);
    S.neon(b, flat, { intensity: 1.2 });
    word(S, t, 'MERRY', tc, { font: 'surf', size: 0.24, x: 0.75, y: 0.15, anim: 'pop', st: ST.neonY, rot: -0.06, until: lineE(li) + 0.15, exitDur: 0.15 });
    word(S, t, 'BREACHMAS', tc + 0.25, { font: 'chrome', size: 0.26, x: 0.75, y: -0.18, anim: 'slam', st: ST.red, rot: -0.06, until: lineE(li) + 0.15, exitDur: 0.15 });
  }
  function monitoring(S, t, li) {
    const flat = H.flat(), tf = wt(li, 'free');
    topLine(S, li, t, { glowCol: [1, 0.75, 0.05] });
    const m = Mat.chain(Mat.translate(0, -0.12, 0), Mat.scale(0.95, 0.95, 1));
    neonDraw(S, flat, SH.cert, null, 0, t, { model: m, color: C.gold, from: 0, to: H.ramp(t, lineS(li) - 0.2, tf + 0.3), revealGlobal: true });
    if (t > tf) {
      S.text(D.txt('chrome', 'CERTIFICATE OF', 0.06), Object.assign({ cam: flat, model: Mat.mul(m, Mat.translate(0, 0.33, 0.01)) }, ST.neonY));
      S.text(D.txt('comic', 'FREE CREDIT MONITORING', 0.12), Object.assign({ cam: flat, model: Mat.mul(m, Mat.translate(0, 0.14, 0.01)), anim: writeOn(H.seg(t, tf, tf + 0.6) * 1.15, D.txt('comic', 'FREE CREDIT MONITORING', 0.12)) }, ST.comicW));
      S.text(D.txt('hand', 'valid for 12 months*', 0.07), Object.assign({ cam: flat, model: Mat.mul(m, Mat.translate(0, -0.05, 0.01)), alpha: H.ramp(t, tf + 0.6, tf + 0.9) }, ST.neonC));
      S.text(D.txt('corp', '*of your data being on the dark web', 0.035), Object.assign({ cam: flat, model: Mat.mul(m, Mat.translate(0, -0.42, 0.01)), alpha: H.ramp(t, tf + 1.0, tf + 1.3) }, ST.white));
    }
  }
  function eternity(S, t, li) {
    const P = S.post, flat = H.flat(), te = wt(li, 'eternity');
    topLine(S, li, t, { glowCol: [0.6, 0.3, 1] });
    const spin = E.inOutCubic(H.seg(t, te, te + 0.6)) * Math.PI;
    neonDraw(S, flat, SH.hourglass, null, 0, t, { model: Mat.chain(Mat.translate(-0.9, -0.15, 0), Mat.rotZ(spin), Mat.scale(0.7, 0.7, 1)), color: C.sky });
    const k = H.seg(t, te, te + 0.5);
    if (k > 0) {
      const b = S.batch();
      St.emitRaw(b, [{ p: lemniscate(0.55, -0.15, 0.75), c: C.gold, w: 0.04, closed: true }], { to: E.outCubic(k) });
      S.neon(b, flat, { intensity: 1.4 });
    }
    P.fb = { amt: 0.5, zoom: 1.01, rot: 0.004, decay: 0.85, hue: 0.01, dx: 0, dy: 0, mode: 0 };
  }
  function lovelyEmail(S, t, li) {
    const flat = H.flat(), te = wt(li, 'email');
    topLine(S, li, t, { glowCol: [1, 0.4, 0.7] });
    const pop = E.outBack(H.seg(t, lineS(li) - 0.1, lineS(li) + 0.25), 1.6);
    if (pop <= 0) return;
    const m = Mat.chain(Mat.translate(0, -0.15, 0), Mat.scale(pop, pop, 1));
    uiWin(S, flat, 0, 0, 2.6, 1.15, { title: 'Inbox (1,284)', model: m, barCol: hex('#d1356b') });
    const lines = [['corpB', 'From: noreply@totally-legit-company', 0.05, 0.34], ['corpK', 'Subject: We value you <3', 0.07, 0.22], ['corp', 'Dear Valued Customer,', 0.055, 0.06], ['corp', 'Your data was involved in a small, enormous incident.', 0.05, -0.05], ['corp', 'As a token of our appreciation, enjoy this voucher:', 0.05, -0.15]];
    lines.forEach(([f, s, z, y], i) => {
      const L = D.txt(f, s, z, { align: 'left' });
      const k = H.seg(t, te - 0.4 + i * 0.25, te + i * 0.25);
      S.text(L, { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-1.18, y, 0.01)), anim: (g) => (g.cx / Math.max(L.width, 0.01) < k ? {} : null) });
    });
    const tv = te + 1.0;
    if (t > tv) {
      button(S, flat, 0, -0.38 * pop - 0.15, 0.9 * pop, 0.16 * pop, '$0.02 VOUCHER', { col: hex('#0d9c55') });
    }
  }
  function valueMe(S, t, li) {
    const P = S.post, flat = H.flat(), tv = wt(li, 'value'), tm = wt(li, 'me');
    topLine(S, li, t, { glowCol: [1, 0.2, 0.5] });
    const beat = 1 + H.beat(t, 0.12) * 0.15 + H.pulse(t, tv, 0.2) * 0.3;
    neonDraw(S, flat, SH.heart, null, 0, t, { model: Mat.chain(Mat.translate(0, -0.12, 0), Mat.scale(1.1 * beat, 1.1 * beat, 1)), color: C.pink, intensity: 1.3 });
    word(S, t, '$0.02', tv, { font: 'chrome', size: 0.24, y: -0.08, anim: 'pop', st: ST.gold, until: 165.0, exitDur: 0.1 });
    stamp(S, t, tm, 'VALUED', 0.95, -0.5, { size: 0.18, rot: -0.12, neon: true, until: 165.0 });
    if (t > tm) S.parts(flat, { mode: 'confetti', t0: tm, count: 300, origin: [0, -0.1, 0], spread: 1.3, grav: 1.0, life: 1.5, size: 0.018, seed: 21 });
  }

  // ================================================================ VERSE 2 58.62 – 73.51: the post (kraft parcel paper)
  let V2;
  const KRAFT = [0.8, 0.63, 0.43], BROWN = [0.18, 0.1, 0.05];
  function verse2(S, t) {
    const P = S.post;
    P.bloom = 0.35; P.bloomThresh = 0.85; P.vig = 0.55; P.grain = 0.07; P.sat = 1.05; P.contrast = 1.08;
    P.inkCol = BROWN; P.inkAmt = 0.95;
    paperBg(S, 1, { paper: KRAFT, vig: 0.45, lines: 0, halftone: 0, tint2: [0.7, 0.52, 0.34] });
    const cam = H.orbit(t, { amp: 0.35, z: 3.05 });
    const flat = H.flat();
    P.flash = [1, 1, 1, H.pulse(t, 58.62, 0.12) * 0.5];
    // a shipping label across the top carries the sung line
    S.card(flat, { mode: 'paper', tint: [0.98, 0.97, 0.94], model: Mat.chain(Mat.translate(0, 0.73, 0), Mat.rotZ(-0.012)), size: [3.25, 0.34] }, 'scene');
    const li = D.lineIndexAt(t, 0.25);
    if (li >= 24 && li <= 31) D.lyric(S, li, t, { font: 'news', size: 0.15, maxW: 3.0, y: 0.72, col: BROWN, anim: 'slam', hold: 0.15, model: Mat.rotZ(-0.012) });
    S.text(D.txt('term', 'PRIORITY • SIGNATURE ON DELIVERY (NOT REQUIRED)', 0.045), { cam: flat, style: 'fill', col: [0.6, 0.1, 0.1], model: Mat.translate(0, 0.6, 0), alpha: 0.8 });
    // the drawing morphs through the verse
    const [A, B, k] = chainAt(V2, t);
    const vi = chainIdx(V2, t);
    const b = S.batch();
    const dm = Mat.chain(Mat.translate(-0.35, -0.2, 0), Mat.scale(0.62, 0.62, 1));
    St.emit(b, A, B, k, { model: dm, time: t, jitter: 0.005, passes: 2, swirl: 0.3, stagger: 0.5 });
    S.ink(b, cam);
    const mk = S.batch();
    // per line accents in red/blue marker
    if (vi === 0) { // van shudders, smoke puffs on "trouble"
      const tt = wt(24, 'trouble');
      if (t > tt) for (let i = 0; i < 4; i++) { const u = H.seg(t, tt + i * 0.1, tt + i * 0.1 + 0.9); if (u > 0 && u < 1) ring(mk, -0.35 - 0.7 * 0.62 - u * 0.4, -0.38 + u * 0.15, 0.05 + u * 0.08, [0.35, 0.3, 0.3], 0.01, 1 - u, 20); }
      stamp(S, t, tt, 'TROUBLE', 0.95, 0.05, { cam, size: 0.2, rot: -0.1 });
      P.shake = H.shake(H.pulse(t, tt, 0.4) * 1.2, t);
    }
    if (vi === 1 || vi === 2) { // files fly out of the cabinet, then zip off fast
      const te = wt(25, 'exposed'), tq = wt(26, 'quickly');
      for (let i = 0; i < 9; i++) {
        const t0 = te + i * 0.08, u = H.seg(t, t0, t0 + 0.7), zip = E.inExpo(H.seg(t, tq - 0.5 + i * 0.05, tq + 0.3 + i * 0.05));
        if (u <= 0) continue;
        const x = -0.4 + Math.cos(i * 0.7) * 0.9 * u + zip * 4.5, y = -0.1 + Math.sin(u * Math.PI) * 0.5 + (i % 3) * 0.15 - 0.2;
        St.emitRaw(mk, SH.folder.strokes, { model: Mat.chain(Mat.translate(x, y, 0.02), Mat.rotZ((R.hash(i) - 0.5) * 1.5 * (1 - zip)), Mat.scale(0.22, 0.22, 1)), color: i % 2 ? [0.85, 0.15, 0.12] : [0.12, 0.3, 0.8] });
        if (zip > 0.02) for (let s = 0; s < 3; s++) St.emitRaw(mk, [{ p: [[x - 0.12 - zip * 0.9, y - 0.05 + s * 0.05, 0], [x - 0.12, y - 0.05 + s * 0.05, 0]], c: BROWN, w: 0.006 }]);
      }
      if (t > te) stamp(S, t, te, 'EXPOSED', 0.95, 0.05, { cam, size: 0.2, rot: 0.08, until: wt(26, 'how') - 0.05 });
      if (vi === 2) word(S, t, 'ZOOOM!', tq, { font: 'comic', size: 0.24, x: 0.95, y: -0.1, anim: 'right', st: ST.comicR, rot: -0.08, until: 65.2, exitDur: 0.15, cam });
    }
    if (vi === 3) { // nobody knows: three question marks
      for (let i = 0; i < 3; i++) word(S, t, '?', wt(27, 'nobody') + 0.25 + i * 0.22, { font: 'marker', size: 0.32, x: 0.25 + i * 0.32, y: 0.15 + (i % 2) * 0.1, anim: 'pop', rot: (i - 1) * 0.25, st: { style: 'fill', col: [0.12, 0.3, 0.8], col2: [0.12, 0.3, 0.8], outline: 0, glow: 0 }, until: 66.7, exitDur: 0.15, cam });
    }
    if (vi === 4 || vi === 5) { // "sorry we missed you" card on the door
      const tp = wt(28, 'parcels');
      const k2 = E.outBack(H.seg(t, tp, tp + 0.25), 2);
      if (k2 > 0) {
        const m = Mat.chain(dm, vi === 5 ? Mat.translate(-0.62 + 0.02, 0.35, 0.02) : Mat.translate(0.0, 0.35, 0.02), Mat.rotZ(0.12), Mat.scale(k2 * (vi === 5 ? 0.7 : 1), k2 * (vi === 5 ? 0.7 : 1), 1));
        S.card(cam, { mode: 'paper', tint: [1, 0.95, 0.4], model: m, size: [0.8, 0.5] }, 'over');
        S.text(D.txt('corpK', 'SORRY WE', 0.09), { cam, style: 'fill', col: [0.75, 0.1, 0.1], model: Mat.mul(m, Mat.translate(0, 0.11, 0.001)) });
        S.text(D.txt('corpK', 'MISSED YOU!', 0.09), { cam, style: 'fill', col: [0.75, 0.1, 0.1], model: Mat.mul(m, Mat.translate(0, -0.01, 0.001)) });
        S.text(D.txt('hand', 'you were home', 0.06), { cam, style: 'fill', col: BROWN, model: Mat.mul(m, Mat.translate(0, -0.14, 0.001)) });
      }
      if (vi === 5) { const td = wt(29, 'door'); word(S, t, 'KNOCK KNOCK', td - 0.35, { font: 'comic', size: 0.13, x: 0.95, y: 0.35, anim: 'pop', st: ST.comicW, rot: 0.1, until: 70.1, exitDur: 0.15, cam }); }
    }
    if (vi === 6) { // personal information goes into a box
      const tp = wt(30, 'personal'), drop = E.outBounce(H.seg(t, tp, tp + 0.6));
      St.emitRaw(mk, SH.id.strokes, { model: Mat.chain(dm, Mat.translate(0.05, M.mix(1.4, 0.1, drop), 0.02), Mat.scale(0.42, 0.42, 1)), color: [0.12, 0.3, 0.8] });
      stamp(S, t, nearestBeat(tp + 0.7), 'PERSONAL', 0.95, 0.05, { cam, size: 0.18, rot: -0.08 });
    }
    if (vi === 7) { // express to Singapore: a dashed flight path off the top-left of the map
      const te = wt(31, 'express'), ts = wt(31, 'singapore');
      const syd = Sh.proj(...Sh.CITIES.Sydney), sg = [-1.65, 0.75, 0];
      const k3 = E.inOutCubic(H.seg(t, te - 0.1, ts + 0.1));
      const path = [];
      for (let i = 0; i <= 40; i++) { const u = (i / 40) * k3; path.push([M.mix(syd[0], sg[0], u), M.mix(syd[1], sg[1], u) + Math.sin(u * Math.PI) * 0.5, 0]); }
      if (path.length > 1) St.emitRaw(mk, [{ p: path, c: [0.85, 0.15, 0.12], w: 0.012 }], { model: dm });
      const tip = path[path.length - 1], prev = path[Math.max(0, path.length - 3)];
      St.emitRaw(mk, SH.plane.strokes, { model: Mat.chain(dm, Mat.translate(tip[0], tip[1], 0.02), Mat.rotZ(Math.atan2(tip[1] - prev[1], tip[0] - prev[0])), Mat.scale(0.25, 0.25, 1)), color: [0.12, 0.3, 0.8] });
      stamp(S, t, te, 'EXPRESS', 0.95, 0.1, { cam, size: 0.2, rot: 0.1 });
      word(S, t, 'SINGAPORE!', ts, { font: 'comic', size: 0.17, x: 0.95, y: -0.25, anim: 'pop', st: ST.comicR, rot: -0.05, until: 73.55, exitDur: 0.1, cam });
    }
    S.solid(mk, cam, { minPx: 1.3 });
    hud(S, t);
  }

  // ================================================================ VERSE 3 73.51 – 87.53: the departures board
  const BOARD = { cx: 0, cy: 0.36, w: 3.3, h: 0.86, cols: 26, rows: 3 };
  const FLAPCH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  function flapRow(S, str, r, t, t0, col, o = {}) {
    const cw = BOARD.w / BOARD.cols, ch = BOARD.h / BOARD.rows;
    const y = BOARD.cy + BOARD.h / 2 - (r + 0.5) * ch;
    const s = str.toUpperCase().slice(0, BOARD.cols);
    const off = o.left ? 0 : Math.floor((BOARD.cols - s.length) / 2);
    for (let c = 0; c < BOARD.cols; c++) {
      const target = c >= off && c < off + s.length ? s[c - off] : ' ';
      const settle = t0 + 0.12 + (c - off) * 0.028 + R.hash(c * 3.1 + r) * 0.12;
      let chr = target, flip = 0;
      if (t < t0) continue;
      if (t < settle && target !== ' ') { chr = FLAPCH[Math.floor(R.hash(c + r * 31 + Math.floor(t * 28) * 7.7) * FLAPCH.length)]; flip = (t * 28) % 1; }
      if (chr === ' ') continue;
      const L = D.txt('news', chr, ch * 0.62);
      const sy = flip ? Math.abs(Math.cos(flip * Math.PI)) : 1;
      S.text(L, { cam: H.flat(), style: 'fill', col: col || [0.97, 0.95, 0.85], col2: [0, 0, 0], model: Mat.chain(Mat.translate(BOARD.cx - BOARD.w / 2 + (c + 0.5) * cw, y, 0), Mat.scale(1, sy, 1)) });
    }
  }
  function splitLine(str, n) {
    if (str.length <= n) return [str, ''];
    let k = str.lastIndexOf(' ', n);
    if (k < 0) k = n;
    return [str.slice(0, k), str.slice(k + 1)];
  }
  const STATUS = { 32: ['INCIDENT', [1, 0.3, 0.25]], 33: ['DEPARTED', [1, 0.85, 0.2]], 34: ['ON HOLIDAY', [0.3, 1, 0.5]], 35: ['NOT YOU', [1, 0.3, 0.25]], 36: ['IN TRANSIT', [1, 0.85, 0.2]], 37: ['AT HOME', [0.3, 1, 0.5]], 38: ['POSTCARD', [0.4, 0.8, 1]], 39: ['UNKNOWN', [1, 0.3, 0.25]] };
  function verse3(S, t) {
    const P = S.post, flat = H.flat();
    P.bloom = 0.75; P.bloomThresh = 0.58; P.vig = 0.5; P.grain = 0.05; P.sat = 1.15; P.ca = 0.001;
    S.bg('flaps', { u_rect: [BOARD.cx, BOARD.cy, BOARD.w, BOARD.h], u_rows: BOARD.rows, u_cols: BOARD.cols, u_frame: [1, 0.75, 0.1] });
    P.flash = [1, 1, 1, H.pulse(t, 73.51, 0.12) * 0.4];
    // header
    S.text(D.txt('corpK', 'DEPARTURES', 0.07, { tracking: 0.3 }), { cam: flat, style: 'fill', col: [1, 0.8, 0.1], glow: 3, glowCol: [1, 0.6, 0.0], model: Mat.translate(0, BOARD.cy + BOARD.h / 2 + 0.07, 0) });
    const li = M.clamp(D.lineIndexAt(t, 0.3), 32, 39);
    const str = D.display(li).replace(/[‘’]/g, '').replace(/[^A-Za-z0-9 ]/g, '');
    const [r1, r2] = splitLine(str.toUpperCase(), BOARD.cols);
    const t0 = lineS(li) - 0.3;
    flapRow(S, r1, 0, t, t0);
    flapRow(S, r2, 1, t, t0 + 0.15);
    const st = STATUS[li];
    const blink = t > t0 + 0.9 && Math.floor(t * 3) % 2 ? 0.55 : 1;
    flapRow(S, 'STATUS ' + st[0], 2, t, t0 + 0.3, st[1].map((v) => v * blink));
    // lower half: the story in neon
    const b = S.batch();
    const cam = St.camera({ eye: [Math.sin(t * 0.3) * 0.1, -0.1, 3], at: [0, -0.1, 0] });
    if (li <= 33) { // the plane, then the passport flies off
      const f = H.seg(t, 73.5, 77.3);
      const px = M.mix(-2.2, 2.4, f), py = -0.5 + Math.sin(f * 9) * 0.06 + (li === 32 ? Math.sin(t * 13) * 0.04 * H.seg(t, wt(32, 'incident'), 75.6) : 0);
      St.emit(b, SH.plane, null, 0, { model: Mat.chain(Mat.translate(px, py, 0), Mat.rotZ(Math.sin(t * 13) * 0.25 * H.seg(t, wt(32, 'incident'), 75.6)), Mat.scale(0.5, 0.5, 1)), color: C.white });
      if (li === 33) {
        const k = H.seg(t, wt(33, 'details'), 77.2);
        St.emit(b, SH.passport, null, 0, { model: Mat.chain(Mat.translate(M.mix(-0.6, px - 0.25, k), M.mix(-0.5, py, k), 0.02), Mat.rotZ(k * 6), Mat.scale(0.32 * (1 - k * 0.5), 0.32 * (1 - k * 0.5), 1)), color: C.sky });
        stamp(S, t, wt(33, 'abroad'), 'ABROAD', 1.05, -0.25, { size: 0.15, neon: true, rot: 0.1 });
      }
      if (li === 32) for (let i = 0; i < 6; i++) { const u = (t * 1.5 + i / 6) % 1; ring(b, px - 0.35 - u * 0.6, py, 0.03 + u * 0.05, [0.6, 0.6, 0.6], 0.008, (1 - u) * H.seg(t, wt(32, 'incident'), 75.0), 16); }
    } else if (li <= 35) { // the holiday the passport had without me
      const sway = Math.sin(t * 1.2) * 0.04;
      St.emit(b, SH.palm, null, 0, { model: Mat.chain(Mat.translate(-1.25, -0.55, 0), Mat.rotZ(sway), Mat.scale(0.48, 0.48, 1)), color: C.green, from: 0, to: H.ramp(t, 77.1, 77.6), revealGlobal: true });
      St.emit(b, SH.sun, null, 0, { model: Mat.chain(Mat.translate(1.35, -0.4, 0), Mat.rotZ(t * 0.4), Mat.scale(0.3, 0.3, 1)), color: C.gold });
      St.emit(b, SH.deckchair, null, 0, { model: Mat.chain(Mat.translate(-0.1, -0.62, 0), Mat.scale(0.6, 0.6, 1)), color: C.red });
      St.emit(b, SH.passport, null, 0, { model: Mat.chain(Mat.translate(-0.15, -0.5, 0.01), Mat.rotZ(0.6), Mat.scale(0.22, 0.22, 1)), color: C.sky });
      St.emitRaw(b, [{ p: Sh.pl([[-0.26, -0.42], [-0.2, -0.4], [-0.15, -0.42]]), c: C.white, w: 0.008 }, { p: Sh.circ(-0.3, -0.43, 0.035, 12), c: C.white, w: 0.008, closed: true }, { p: Sh.circ(-0.11, -0.43, 0.035, 12), c: C.white, w: 0.008, closed: true }]);
      // the wave line
      const wv = []; for (let i = 0; i <= 60; i++) { const x = -1.9 + i * 0.064; wv.push([x, -0.86 + Math.sin(x * 5 + t * 2) * 0.03, 0]); }
      St.emitRaw(b, [{ p: wv, c: C.sky, w: 0.012 }]);
      if (li === 35) {
        const ta = wt(35, 'afford');
        word(S, t, '$12,499 PP', wt(35, 'that'), { font: 'news', size: 0.16, x: 0.75, y: -0.4, anim: 'pop', st: ST.neonY, until: 80.7, exitDur: 0.1 });
        if (t > ta) { const k = H.seg(t, ta, ta + 0.15); St.emitRaw(b, [{ p: [[0.3, -0.47, 0], [0.3 + 0.9 * k, -0.33, 0]], c: C.red, w: 0.025 }]); }
      }
    } else if (li <= 37) { // split: passport in Paris | me mowing the front lawn
      St.emitRaw(b, [{ p: [[0, -1.0, 0], [0, -0.12, 0]], c: C.white, w: 0.006, a: 0.6 }]);
      St.emit(b, SH.eiffel, null, 0, { model: Mat.chain(Mat.translate(-1.1, -0.55, 0), Mat.scale(0.42, 0.42, 1)), color: C.gold, from: 0, to: H.ramp(t, 80.6, 81.2), revealGlobal: true });
      const hop = Math.abs(Math.sin(t * 5)) * 0.05;
      St.emit(b, SH.passport, null, 0, { model: Mat.chain(Mat.translate(-0.45, -0.6 + hop, 0), Mat.rotZ(Math.sin(t * 5) * 0.15), Mat.scale(0.25, 0.25, 1)), color: C.sky });
      S.text(D.txt('surf', 'Paris', 0.1), Object.assign({ cam: flat, model: Mat.translate(-0.85, -0.2, 0) }, ST.neonY));
      const mw = H.seg(t, 82.4, 84.3);
      if (t > 82.4) {
        St.emit(b, SHX.mow, null, 0, { model: Mat.chain(Mat.translate(0.55 + mw * 0.6, -0.55, 0), Mat.scale(0.45, 0.45, 1)), color: C.gold });
        St.emit(b, SH.mower, null, 0, { model: Mat.chain(Mat.translate(0.95 + mw * 0.6, -0.72, 0), Mat.scale(0.28, 0.28, 1)), color: C.red });
        S.text(D.txt('surf', 'Woop Woop', 0.1), Object.assign({ cam: flat, model: Mat.translate(0.9, -0.2, 0) }, ST.neonG));
        S.parts(flat, { mode: 'sparks', t0: 82.4, count: 220, origin: [0.85 + mw * 0.6, -0.82, 0], origin2: [0.95 + mw * 0.6, -0.82, 0], spread: 0.35, grav: 1.6, life: 0.6, size: 0.012, seed: 4 });
      }
    } else { // the postcard: front, then the back
      const fl = E.inOutCubic(H.seg(t, wt(39, 'wherever') - 0.3, wt(39, 'wherever') + 0.2));
      const back = fl > 0.5;
      const ang = fl * Math.PI;
      const m = Mat.chain(Mat.translate(0, -0.56, 0), Mat.rotY(ang + (back ? Math.PI : 0)), Mat.rotZ(-0.05), Mat.scale(0.7, 0.7, 1));
      const pc = H.flat();
      const k0 = E.outBack(H.seg(t, 84.0, 84.4), 1.5);
      if (k0 > 0) {
        const mm = Mat.mul(m, Mat.scale(k0, k0, 1));
        S.card(pc, { mode: 'paper', tint: back ? [0.98, 0.96, 0.9] : [0.3, 0.75, 0.95], model: mm, size: [1.5, 0.82] }, 'over');
        if (!back) {
          S.text(D.txt('surf', 'Greetings from', 0.1), { cam: pc, style: 'fill', col: [1, 1, 1], col2: [0, 0, 0], outline: 3, model: Mat.mul(mm, Mat.translate(0, 0.22, 0.001)) });
          S.text(D.txt('chrome', 'OVERSEAS!', 0.2), Object.assign({ cam: pc, model: Mat.mul(mm, Mat.translate(0, -0.05, 0.001)) }, ST.chrome));
          S.text(D.txt('hand', '(somewhere nice)', 0.06), { cam: pc, style: 'fill', col: [1, 1, 1], model: Mat.mul(mm, Mat.translate(0.3, -0.27, 0.001)) });
        } else {
          S.text(D.txt('hand', 'Having a great time!\nWish you were here.\nLove, your passport xx', 0.07, { align: 'left' }), { cam: pc, style: 'fill', col: [0.12, 0.2, 0.5], model: Mat.mul(mm, Mat.translate(-0.68, 0.2, 0.001)) });
          S.text(D.txt('term', 'TO: B. BATTLER\n7 GUM TREE CRT\nWOOP WOOP NSW', 0.055, { align: 'left' }), { cam: pc, style: 'fill', col: [0.2, 0.2, 0.25], model: Mat.mul(mm, Mat.translate(0.12, -0.1, 0.001)) });
        }
      }
    }
    S.neon(b, cam, { intensity: 1.1 });
    hud(S, t);
  }

  // ================================================================ VERSE 4 101.98 – 116.87: down, down / download / cyber scare
  function verse4(S, t) {
    const P = S.post, flat = H.flat();
    P.bloom = 0.8; P.bloomThresh = 0.58; P.vig = 0.45; P.grain = 0.05; P.sat = 1.15; P.ca = 0.0015;
    const li = M.clamp(D.lineIndexAt(t, 0.25), 48, 55);
    S.cut('l' + (li <= 48 ? 48 : li <= 51 ? 49 : 52));
    if (li === 48) { // down, down: prices falling
      const d1 = wt(48, 'down', 0), d2 = wt(48, 'down', 1);
      S.bg('burst', { u_rays: 18, u_spin: t * 0.4, u_c1: hex('#e8141c'), u_c2: hex('#ffd21f'), u_center: [0, 0.2], u_halftone: 0.6 });
      P.flash = [1, 1, 1, H.pulse(t, 101.98, 0.12) * 0.5];
      D.lyric(S, 48, t, { font: 'comic', size: 0.17, maxW: 3.2, x: -0.8, y: 0.62, col: [1, 1, 1], col2: [0.05, 0, 0], outline: 7, anim: 'pop', hold: 0.1, range: [0, 1], until: 104.0 });
      const b = S.batch();
      for (let i = 0; i < 14; i++) {
        const sp = 0.6 + R.hash(i) * 0.6, x = -1.7 + (i / 13) * 3.4, y = 1.3 - (((t - 101.9) * sp + R.hash(i * 3) * 2.6) % 2.6);
        St.emitRaw(b, SH.tag.strokes, { model: Mat.chain(Mat.translate(x, y, 0), Mat.rotZ(Math.sin(t * 2 + i) * 0.4), Mat.scale(0.22, 0.22, 1)), color: [1, 1, 1] });
      }
      S.solid(b, flat, { minPx: 1.4 });
      for (const [tt, x] of [[d1, -0.75], [d2, 0.75]]) {
        word(S, t, 'DOWN,', tt, { font: 'chrome', size: 0.42, x, y: -0.05, anim: 'fall', st: ST.comicW, until: 104.05, exitDur: 0.15, shadow: true });
        if (t > tt) { const ab = S.batch(); St.emitRaw(ab, SH.arrow.strokes, { model: Mat.chain(Mat.translate(x, -0.55 - E.outBounce(H.seg(t, tt, tt + 0.4)) * 0.05, 0), Mat.scale(0.35, 0.35, 1)), color: [1, 1, 1] }); S.solid(ab, flat, { minPx: 2 }); }
        P.shake = H.shake(H.pulse(t, tt, 0.15) * 2, t);
      }
    } else if (li <= 51) { // the hackers hear "download, download"
      const tunnel = li >= 50;
      if (tunnel) S.bg('tunnel', { u_speed: t * (1 + H.seg(t, 106.6, 108) * 3), u_twist: 0.3, u_rad: 1, u_hue: 0.33, u_pulse: H.kick(t, 0.12), u_sides: 6, u_center: [0, 0] });
      else S.bg('void', { u_c1: hex('#06301a'), u_c2: hex('#010805'), u_stars: 0.3, u_warp: 0, u_grid: 1 });
      dataRain(S, t, flat, tunnel ? 0.35 : 0.6, { cols: 22, speed: tunnel ? 3 : 1 });
      const b = S.batch();
      if (li === 49) {
        const tc = wt(49, 'call');
        D.lyric(S, 49, t, { font: 'term', size: 0.15, maxW: 3.2, y: 0.72, col: [0.4, 1, 0.55], glow: 4, glowCol: [0.1, 1, 0.4], anim: 'type', hold: 0.1 });
        for (let i = 0; i < 3; i++) {
          const x = (i - 1) * 1.05, perk = H.ramp(t, tc + i * 0.08, tc + i * 0.08 + 0.15);
          St.emitRaw(b, Sh.ibis({ hood: true, headphones: true, peck: -0.5 * perk }).strokes, { model: Mat.chain(Mat.translate(x - 0.1, -0.2 + perk * 0.06, 0), Mat.scale(-0.5, 0.5, 1)), color: C.term });
          St.emitRaw(b, SH.laptop.strokes, { model: Mat.chain(Mat.translate(x + 0.25, -0.5, 0.01), Mat.scale(0.28, 0.28, 1)), color: C.white });
          if (t > tc + i * 0.08) word(S, t, '!', tc + i * 0.08, { font: 'comic', size: 0.25, x: x - 0.25, y: 0.3, anim: 'pop', st: ST.neonY, until: 105.3, exitDur: 0.1 });
        }
      } else if (li === 50) {
        const d1 = wt(50, 'download', 0), d2 = wt(50, 'download', 1);
        D.lyric(S, 50, t, { font: 'term', size: 0.13, maxW: 3.3, y: 0.72, col: [0.4, 1, 0.55], glow: 4, glowCol: [0.1, 1, 0.4], anim: 'type', hold: 0.1 });
        for (const [tt, y, lbl] of [[d1, 0.1, 'DOWNLOAD'], [d2, -0.38, 'DOWNLOAD']]) {
          word(S, t, lbl, tt - 0.05, { font: 'chrome', size: 0.26, y: y + 0.08, anim: 'slam', st: ST.green, until: 107.2, exitDur: 0.1 });
          const k = E.outCubic(H.seg(t, tt, tt + 0.9));
          if (t > tt) {
            St.emitRaw(b, [{ p: Sh.rrect(0, y - 0.13, 2.0, 0.1, 0.02), c: C.term, w: 0.01, closed: true }, { p: [[-0.97, y - 0.13, 0], [-0.97 + 1.94 * k, y - 0.13, 0]], c: C.gold, w: 0.06 }]);
            osd(S, Math.floor(k * 100) + '%', 1.08, y - 0.15, 0.08, 1, [0.4, 1, 0.55]);
          }
        }
      } else {
        const tg = wt(51, 'grab'), ta = wt(51, 'all');
        D.lyric(S, 51, t, { font: 'term', size: 0.15, maxW: 3.2, y: 0.72, col: [0.4, 1, 0.55], glow: 4, glowCol: [0.1, 1, 0.4], anim: 'type', hold: 0.1 });
        const x = M.mix(-2.6, 0.4, E.outCubic(H.seg(t, 107.2, tg + 0.2))) + H.seg(t, ta + 0.3, 109.0) * 3;
        St.emitRaw(b, SH.trolley.strokes, { model: Mat.chain(Mat.translate(x, -0.35, 0), Mat.scale(0.8, 0.8, 1)), color: C.white });
        St.emitRaw(b, Sh.ibis({ hood: true, walk: t * 10 }).strokes, { model: Mat.chain(Mat.translate(x - 1.0, -0.27, 0), Mat.scale(-0.55, 0.55, 1)), color: C.term });
        const n = Math.floor(H.seg(t, tg - 0.2, ta + 0.2) * 12);
        for (let i = 0; i < n; i++) St.emitRaw(b, (i % 3 ? SH.folder : SH.id).strokes, { model: Mat.chain(Mat.translate(x + (i % 4 - 1.5) * 0.22 + 0.1, -0.12 + Math.floor(i / 4) * 0.12, 0.01), Mat.rotZ((R.hash(i) - 0.5) * 0.5), Mat.scale(0.18, 0.18, 1)), color: i % 2 ? C.gold : C.sky });
        word(S, t, 'ALL OF IT', ta, { font: 'chrome', size: 0.26, x: 0.6, y: 0.3, anim: 'slam', st: ST.gold, rot: -0.06, until: 108.9, exitDur: 0.1 });
      }
      S.neon(b, flat, { intensity: 1.15 });
    } else { // Origin: power lines, a ghost, a lucky horseshoe, the meter and the aircon
      const night = outback(S, t, { u_sunY: -0.3, u_slit: 0, u_road: 0, u_skyBot: hex('#1a1040'), u_horGlow: hex('#3a2a8a'), u_gridCol: hex('#45b4ff'), u_speed: t * 0.5, u_pulse: H.kick(t, 0.12) });
      void night;
      const tsc = wt(52, 'scare');
      const tcy = wt(52, 'cyber');
      const bolt = li === 52 && ((t > tsc - 0.05 && t < tsc + 0.2) || (t > tcy && t < tcy + 0.12));
      if (bolt) P.flash = [0.7, 0.8, 1, 0.25];
      P.bloom = 0.75; P.bloomThresh = 0.6;
      const b = S.batch();
      // pylons marching across the background
      for (let i = 0; i < 4; i++) St.emitRaw(b, SH.pylon.strokes, { model: Mat.chain(Mat.translate(-1.5 + i * 1.0, -0.2, -1.5 - i * 0.2), Mat.scale(0.45, 0.45, 1)), color: [0.5, 0.75, 1], alpha: 0.5 });
      if (li === 52) {
        D.lyric(S, 52, t, { font: 'comic', size: 0.13, maxW: 3.2, y: 0.72, col: [1, 1, 1], col2: [0, 0, 0], outline: 4, glow: 3, glowCol: [0.3, 0.6, 1], anim: 'pop', hold: 0.1 });
        if (bolt) { const p = [[0.2, 1, 0]]; for (let i = 1; i < 9; i++) p.push([0.2 + (R.hash(i + Math.floor(t * 20)) - 0.5) * 0.3, 1 - i * 0.18, 0]); St.emitRaw(b, [{ p, c: [0.8, 0.9, 1], w: 0.02 }]); }
        const k = E.outBack(H.seg(t, tsc, tsc + 0.3), 2.5);
        if (k > 0) St.emit(b, SH.ghost, null, 0, { model: Mat.chain(Mat.translate(0.2, -0.2 + Math.sin(t * 4) * 0.05, 0.1), Mat.scale(0.6 * k, 0.6 * k, 1)), color: C.white });
        word(S, t, 'BOO!', tsc, { font: 'comic', size: 0.35, x: 1.0, y: 0.15, anim: 'stamp', st: ST.neonC, rot: 0.15, until: 110.95, exitDur: 0.1 });
        word(S, t, 'CYBER', wt(52, 'cyber'), { font: 'chrome', size: 0.2, x: -0.9, y: 0.25, anim: 'pop', st: ST.chromeG, rot: -0.08, until: 110.95, exitDur: 0.1 });
      } else if (li === 53) {
        D.lyric(S, 53, t, { font: 'comic', size: 0.13, maxW: 3.2, y: 0.72, col: [1, 1, 1], col2: [0, 0, 0], outline: 4, glow: 3, glowCol: [1, 0.75, 0.05], anim: 'pop', hold: 0.1 });
        const tt = wt(53, 'turned');
        const fl = E.outBack(H.seg(t, tt, tt + 0.35), 1.5) * Math.PI;
        St.emit(b, SH.horseshoe, null, 0, { model: Mat.chain(Mat.translate(0, -0.25, 0), Mat.rotZ(fl), Mat.scale(0.9, 0.9, 1)), color: C.gold });
        if (t < tt) S.parts(flat, { mode: 'sparkle', t0: 111.0, count: 120, origin: [0, -0.05, 0], spread: 0.5, life: 2, size: 0.02, seed: 5 });
        else stamp(S, t, tt + 0.05, 'UNLUCKY', 0.95, -0.45, { size: 0.15, rot: -0.1, neon: true });
      } else if (li === 54) {
        D.lyric(S, 54, t, { font: 'comic', size: 0.12, maxW: 3.3, y: 0.72, col: [1, 1, 1], col2: [0, 0, 0], outline: 4, glow: 3, glowCol: [0.1, 1, 0.45], anim: 'pop', hold: 0.1 });
        St.emit(b, SH.meter, null, 0, { model: Mat.chain(Mat.translate(-0.4, -0.25, 0), Mat.scale(0.75, 0.75, 1)), color: C.white });
        const a = t * 9;
        St.emitRaw(b, [{ p: [[-0.4, -0.25, 0], [-0.4 + Math.cos(a) * 0.25, -0.25 + Math.sin(a) * 0.25, 0]], c: C.red, w: 0.016 }]);
        const kwh = String(Math.floor(4000 + (t - 112.4) * 380)).padStart(6, '0');
        word(S, t, kwh + ' kWh', 112.6, { font: 'term', size: 0.18, x: 0.85, y: -0.1, anim: 'fade', st: ST.neonG, until: 114.5, exitDur: 0.1 });
        // eyes in the dark (they're watching)
        for (let i = 0; i < 2; i++) { const ex = 0.75 + i * 0.22, open = 1 - Math.max(0, Math.sin(t * 2.5) - 0.95) * 20; St.emitRaw(b, [{ p: Sh.ell(ex, 0.3, 0.08, 0.05 * Math.max(0.1, open)), c: C.term, w: 0.01, closed: true }, { p: Sh.circ(ex + 0.02, 0.3, 0.02, 10), c: C.term, w: 0.02, closed: true }], { alpha: H.ramp(t, wt(54, 'knew'), wt(54, 'knew') + 0.2) }); }
      } else {
        D.lyric(S, 55, t, { font: 'comic', size: 0.13, maxW: 3.2, y: 0.72, col: [1, 1, 1], col2: [0, 0, 0], outline: 4, glow: 3, glowCol: [1, 0.3, 0.1], anim: 'pop', hold: 0.3, until: 116.85 });
        const tb = wt(55, 'burned');
        St.emit(b, SH.aircon, null, 0, { model: Mat.chain(Mat.translate(-0.75, 0.25, 0), Mat.scale(0.7, 0.7, 1)), color: C.white });
        for (let i = 0; i < 5; i++) { const u = (t * 1.4 + i / 5) % 1; St.emitRaw(b, [{ p: Sh.spline([[-1.2 + i * 0.2, 0.05], [-1.15 + i * 0.2, -0.15 - u * 0.2], [-1.25 + i * 0.2, -0.35 - u * 0.4]], 8), c: C.sky, w: 0.01, a: 1 - u }]); }
        // the bill
        const m = Mat.chain(Mat.translate(0.75, -0.25, 0), Mat.rotZ(0.06), Mat.scale(E.outBack(H.seg(t, 114.6, 114.9), 1.6), E.outBack(H.seg(t, 114.6, 114.9), 1.6), 1));
        if (t > 114.6) {
          S.card(flat, { mode: 'paper', tint: [1, 1, 1], model: m, size: [1.1, 0.9] }, 'over');
          S.text(D.txt('corpK', 'YOUR ENERGY BILL', 0.07), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(0, 0.3, 0.001)) });
          S.text(D.txt('term', 'USAGE: 4,812 kWh\nTHAT ONE HOT ARVO\nWHERE YOU LIVE:\nWE KNOW.', 0.065, { align: 'left' }), { cam: flat, style: 'fill', col: [0.2, 0.2, 0.25], model: Mat.mul(m, Mat.translate(-0.45, 0.12, 0.001)) });
          if (t > tb) S.parts(flat, { mode: 'sparks', t0: tb, count: 600, origin: [0.3, -0.7, 0], origin2: [1.2, -0.7, 0], spread: 0.8, grav: -0.6, life: 1.2, size: 0.025, seed: 9 });
        }
        if (t > tb) { word(S, t, 'BURNED!', tb, { font: 'chrome', size: 0.3, x: 0.75, y: -0.78, anim: 'slam', st: ST.red, until: 116.85, exitDur: 0.1 }); glitchHit(P, t, tb, 0.6); }
      }
      S.neon(b, flat, { intensity: 1.15 });
    }
    hud(S, t);
  }

  // ================================================================ BREAK 116.87 – 129.57: the data pokies
  const REEL_SYMS = () => [SH.ibis, SH.roo, SH.padlock, SH.ham, SH.tp, SH.id];
  const SPINS = [ // [start, stop1, stop2, stop3, result symbols]
    [117.3, 118.62, 119.06, 119.5, [1, 3, 2]],
    [120.4, 121.69, 122.13, 122.57, [0, 0, 4]],
    [123.45, 125.19, 125.63, 126.95, [0, 0, 0]],
  ];
  function pokies(S, t) {
    const P = S.post, flat = H.flat();
    P.bloom = 0.7; P.bloomThresh = 0.65; P.vig = 0.5; P.grain = 0.04; P.sat = 1.2; P.ca = 0.0012; P.neonGain = 0.7;
    const jack = SPINS[2][3];
    S.bg('beams', { u_n: 6, u_spread: 0.6, u_sweep: Math.sin(t * 1.3) * 0.6, u_int: 0.22 + H.kick(t, 0.15) * 0.25 + H.pulse(t, jack, 1.0) * 0.5, u_srcY: 1.2, u_c1: hex('#7a2cff'), u_c2: hex('#ffcd00') });
    P.flash = [1, 1, 1, H.pulse(t, 116.87, 0.12) * 0.4 + H.pulse(t, jack, 0.2) * 0.45];
    const cam = St.camera({ eye: [Math.sin(t * 0.35) * 0.25, 0.1, 3.1 - H.ramp(t, jack, jack + 0.6) * 0.5], at: [0, 0.05, 0], roll: Math.sin(t * 0.4) * 0.02 });
    const pm = Mat.chain(Mat.translate(-0.15, -0.12, 0), Mat.scale(0.82, 0.82, 1));
    const b = S.batch();
    // cabinet lights chase on the beat
    St.emit(b, SH.pokie, null, 0, { model: pm, colorMul: [1 + H.beat(t, 0.15) * 0.4, 1 + H.beat(t, 0.15) * 0.4, 1 + H.beat(t, 0.15) * 0.4] });
    for (let i = 0; i < 10; i++) { const on = (Math.floor(t / 0.219) + i) % 3 === 0; const q = Math.PI * (i / 9); ring(b, -0.15 + Math.cos(q) * 0.62 * 0.82, -0.12 + (0.6 + Math.sin(q) * 0.62) * 0.82, 0.02, on ? C.gold : C.red, 0.012, on ? 1 : 0.3, 10); }
    // reels
    const syms = REEL_SYMS();
    let spin = SPINS[0];
    for (const s of SPINS) if (t >= s[0] - 0.2) spin = s;
    for (let r = 0; r < 3; r++) {
      const stop = spin[r + 1], res = spin[4][r];
      const rx = (-0.4 + r * 0.4), ry = 0.12;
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
    // the lever pulls on each spin
    const pull = Math.max(...SPINS.map((s) => H.pulse(t, s[0], 0.25)));
    St.emitRaw(b, [{ p: [[0.72, 0.0, 0], [0.86, 0.0, 0], [0.86, 0.5 - pull * 0.4, 0]], c: C.white, w: 0.014 }, { p: Sh.circ(0.86, 0.58 - pull * 0.4, 0.07, 14), c: C.red, w: 0.013, closed: true }], { model: pm });
    S.neon(b, cam, { intensity: 1.15 });
    // marquee
    S.text(D.txt('chrome', 'BREACH BONANZA', 0.13), Object.assign({ cam, model: Mat.chain(pm, Mat.translate(0, 0.86, 0.02)) }, ST.gold));
    const credits = 4210 - Math.floor(H.seg(t, 117.3, jack) * 4210);
    osd(S, 'CREDITS ' + (t > jack ? '1,284 PARTNERS' : credits), 0.35, -0.85, 0.07, 1, [1, 0.85, 0.2]);
    word(S, t, 'SPIN TO WIN', 116.95, { font: 'comic', size: 0.16, x: 1.3, y: 0.45, rot: -0.12, anim: 'pop', st: ST.comic, until: 123.2, exitDur: 0.15 });
    word(S, t, '(YOUR OWN DATA)', 117.4, { font: 'hand', size: 0.08, x: 1.3, y: 0.28, rot: -0.12, anim: 'pop', st: ST.white, until: 123.2, exitDur: 0.15 });
    if (t > SPINS[0][3]) word(S, t, 'SO CLOSE', SPINS[0][3] + 0.05, { font: 'news', size: 0.12, x: 1.3, y: -0.05, anim: 'pop', st: ST.neonC, until: SPINS[1][0], exitDur: 0.1 });
    if (t > SPINS[1][3] && t < SPINS[2][0]) word(S, t, 'NEARLY!', SPINS[1][3] + 0.05, { font: 'news', size: 0.14, x: 1.3, y: -0.05, anim: 'pop', st: ST.neonY, until: SPINS[2][0] - 0.05, exitDur: 0.1 });
    if (t > jack) {
      word(S, t, 'JACKPOT!', jack, { font: 'chrome', size: 0.42, y: 0.45, anim: 'slam', st: ST.rainbow, breathe: 0.08, top: true });
      word(S, t, '3 BIN CHOOKS — YOUR DATA WINS A TRIP OVERSEAS', jack + 0.45, { font: 'corpK', size: 0.065, y: -0.62, anim: 'rise', st: ST.white, top: true });
      S.parts(flat, { mode: 'confetti', t0: jack, count: 600, origin: [-1.8, 1.1, 0], origin2: [1.8, 1.1, 0], spread: 1.5, grav: 0.8, life: 3.0, size: 0.022, seed: 31 });
      S.parts(flat, { mode: 'sparks', t0: jack, count: 400, origin: [-0.15, 0.0, 0], spread: 1.6, grav: 1.0, life: 1.4, size: 0.02, seed: 33 });
      P.zoom = 1 + H.kick(t, 0.1) * 0.03;
    }
    P.fade = H.ramp(t, 129.3, 129.57) * 0.6;
    hud(S, t);
  }

  // ================================================================ VERSE 5 129.57 – 150.80: toilet paper and the password
  function verse5(S, t) {
    const P = S.post, flat = H.flat();
    const li = M.clamp(D.lineIndexAt(t, 0.25), 56, 63);
    if (li <= 59) {
      S.cut('tp');
      P.bloom = 0.75; P.bloomThresh = 0.58; P.vig = 0.45; P.grain = 0.05; P.sat = 1.1;
      S.bg('void', { u_c1: hex('#123a5a'), u_c2: hex('#040c18'), u_stars: 0, u_warp: 0, u_grid: 1 });
      P.flash = [1, 1, 1, H.pulse(t, 129.57, 0.12) * 0.5];
      D.lyric(S, li, t, { font: 'comic', size: 0.13, maxW: 3.2, y: 0.72, col: [1, 1, 1], col2: [0, 0, 0], outline: 4, glow: 3, glowCol: [0.3, 0.7, 1], anim: 'pop', hold: 0.15 });
      const b = S.batch();
      if (li <= 57) {
        // the roll unspools a strip of personal data
        const tp = wt(56, 'toilet');
        St.emit(b, SH.tp, null, 0, { model: Mat.chain(Mat.translate(-0.9, 0.05, 0), Mat.scale(0.55, 0.55, 1)), color: C.white });
        const un = E.outCubic(H.seg(t, tp, tp + 2.5));
        const L = D.txt('term', 'BARRY BATTLER • 12/03/1984 • 7 GUM TREE CRT • MEDICARE 2950 1234 5 • PIN 1234 • MUM: SHEILA • ', 0.06, { align: 'left' });
        const len = un * 2.6;
        St.emitRaw(b, [{ p: [[-0.9 + 0.2, -0.2, 0], [-0.7 + len, -0.2, 0]], c: C.white, w: 0.006 }, { p: [[-0.9 + 0.2, -0.42, 0], [-0.7 + len, -0.42, 0]], c: C.white, w: 0.006 }]);
        for (let i = 1; i < 12; i++) if (i * 0.22 < len) St.emitRaw(b, [{ p: [[-0.7 + i * 0.22, -0.2, 0], [-0.7 + i * 0.22, -0.42, 0]], c: C.white, w: 0.003, a: 0.5 }]);
        S.text(L, { cam: flat, style: 'fill', col: [0.6, 0.85, 1], glow: 3, glowCol: [0.3, 0.6, 1], model: Mat.translate(-0.68, -0.31, 0), anim: (g) => (g.cx < len - 0.05 && g.cx < 2.5 ? {} : null) });
        if (li === 57) {
          const ts = wt(57, 'scare');
          const k = E.outBack(H.seg(t, ts, ts + 0.3), 2.5);
          if (k > 0) St.emit(b, SH.ghost, null, 0, { model: Mat.chain(Mat.translate(-0.9, 0.5 + Math.sin(t * 4) * 0.04, 0.1), Mat.scale(0.45 * k, 0.45 * k, 1)), color: C.white });
          word(S, t, 'CYBER SCARE!', ts, { font: 'chrome', size: 0.24, x: 0.6, y: 0.25, anim: 'stamp', st: ST.chromeG, rot: 0.06, until: 133.4, exitDur: 0.1 });
          if (t > ts) glitchHit(P, t, ts, 0.7);
        }
      } else if (li === 58) {
        // 2020 flashback: the trolley piled with rolls
        const tr = wt(58, 'rolls');
        const x = M.mix(-2.5, -0.1, E.outCubic(H.seg(t, 133.4, 134.4)));
        St.emit(b, SH.trolley, null, 0, { model: Mat.chain(Mat.translate(x, -0.3, 0), Mat.scale(0.9, 0.9, 1)), color: C.white });
        const n = Math.floor(H.seg(t, 133.6, tr + 0.1) * 21);
        for (let i = 0; i < n; i++) { const row = Math.floor(i / 6), c = i % 6; St.emitRaw(b, SH.tp.strokes, { model: Mat.chain(Mat.translate(x - 0.35 + c * 0.17 + (row % 2) * 0.08, -0.05 + row * 0.2, 0.01), Mat.scale(0.12, 0.12, 1)), color: i % 2 ? C.white : C.sky }); }
        word(S, t, 'LIMIT 2 PER CUSTOMER', 133.7, { font: 'news', size: 0.1, x: 1.05, y: -0.55, anim: 'pop', st: ST.neonR, rot: 0.08, until: 135.5, exitDur: 0.1 });
        word(S, t, 'ROLLS!', tr, { font: 'chrome', size: 0.26, x: 1.0, y: 0.15, anim: 'slam', st: ST.chrome, until: 135.5, exitDur: 0.1 });
      } else {
        // backup somewhere? no.
        const tb = wt(59, 'backup');
        St.emit(b, Sh.tpRoll({ sheet: false }), null, 0, { model: Mat.chain(Mat.translate(-1.1, -0.25, 0), Mat.scale(0.5, 0.5, 1)), color: [0.6, 0.6, 0.6] });
        const pop = E.outBack(H.seg(t, tb - 0.1, tb + 0.2), 1.8);
        if (pop > 0) {
          const m = Mat.chain(Mat.translate(0.35, -0.15, 0), Mat.scale(pop, pop, 1));
          uiWin(S, flat, 0.35, -0.15, 2.0, 0.9, { title: 'Backup Assistant', model: Mat.scale(pop, pop, 1), barCol: hex('#c4282d') });
          S.text(D.txt('corpK', 'BACKUP NOT FOUND', 0.11), { cam: flat, style: 'fill', col: [0.75, 0.1, 0.1], model: Mat.mul(m, Mat.translate(0, 0.1, 0.01)) });
          S.text(D.txt('corp', 'Last backup: never. Have you checked behind the toilet?', 0.042), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(0, -0.06, 0.01)) });
          button(S, flat, 0.35 - 0.4 * pop, -0.15 - 0.26 * pop, 0.6 * pop, 0.13 * pop, 'RETRY', { size: 0.05 });
          button(S, flat, 0.35 + 0.4 * pop, -0.15 - 0.26 * pop, 0.6 * pop, 0.13 * pop, 'PANIC', { size: 0.05, col: hex('#c4282d') });
        }
      }
      S.neon(b, flat, { intensity: 1.15 });
    } else {
      // the password form
      S.cut('pw');
      P.bloom = 0.4; P.bloomThresh = 0.85; P.vig = 0.3; P.grain = 0.03; P.sat = 1.0; P.ca = 0.0008;
      const share = 149.0;
      corpBg(S, t, { u_corrupt: H.ramp(t, share, 150.6, E.inQuad), u_c1: hex('#cfe0ff'), u_acc: hex('#0d9c55') });
      P.flash = [1, 1, 1, H.pulse(t, 137.5, 0.12) * 0.4];
      const pop = E.outBack(H.seg(t, 137.5, 137.85), 1.5);
      const m = Mat.scale(pop, pop, 1);
      uiWin(S, flat, -0.62, -0.02, 2.0, 1.55, { title: 'Create a new password', model: m, barCol: hex('#0d9c55') });
      // the sung line is the form's instruction
      D.lyric(S, li, t, { font: 'corpB', size: 0.08, maxW: 1.8, x: -0.62, y: 0.47, model: m, col: NAVY, anim: 'type', hold: 0.15 });
      const steps = [[wt(60, 'capital'), 'P', 'A capital letter', null], [wt(61, 'symbol'), 'P@', 'A symbol', null], [wt(61, 'sign'), 'P@+', 'A sign', SH.sign], [wt(62, 'kangaroo'), 'P@+R00-B+', 'Blood type of a kangaroo', SH.roo], [wt(63, 'mine'), 'P@+R00-B+6430', 'Postcode of a mine', SH.mine]];
      let pw = '', done = 0;
      for (const s of steps) if (t >= s[0]) { pw = s[1]; done++; }
      // field
      S.card(flat, { mode: 'flat', tint: [0.93, 0.95, 0.98], model: Mat.mul(m, Mat.translate(-0.62, 0.22, 0.01)), size: [1.7, 0.18] }, 'over');
      const cur = Math.floor(t * 2.5) % 2 ? '|' : '';
      S.text(D.txt('term', 'PASSWORD: ' + pw + cur, 0.1, { align: 'left' }), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-1.42, 0.21, 0.02)) });
      // checklist
      const b = S.batch(), nb = S.batch();
      steps.forEach((s, i) => {
        const y = 0.06 - i * 0.13, ok = t >= s[0];
        S.text(D.txt('corpB', s[2], 0.06, { align: 'left' }), { cam: flat, style: 'fill', col: ok ? hex('#0d7a43') : [0.5, 0.52, 0.6], model: Mat.mul(m, Mat.translate(-1.25, y, 0.02)), alpha: pop });
        St.emitRaw(b, [{ p: Sh.rrect(-1.38, y, 0.09, 0.09, 0.015), c: [0.5, 0.52, 0.6], w: 0.006, closed: true }], { model: m, alpha: pop });
        if (ok) { const k = H.seg(t, s[0], s[0] + 0.2); St.emitRaw(b, Sh.check({ col: [0.05, 0.6, 0.3], w: 0.03 }).strokes, { model: Mat.chain(m, Mat.translate(-1.37, y + 0.01, 0.03), Mat.scale(0.2, 0.2, 1)), to: k }); }
      });
      S.solid(b, flat, { minPx: 1.3 });
      // the icon for the newest rule, big on the right
      const lastI = done - 1;
      if (lastI >= 2 && t < share) {
        const s = steps[lastI], k = E.outBack(H.seg(t, s[0], s[0] + 0.35), 1.8);
        St.emit(nb, s[3], null, 0, { model: Mat.chain(Mat.translate(1.15, 0.0, 0), Mat.scale(0.6 * k, 0.6 * k, 1)), color: lastI === 2 ? C.gold : lastI === 3 ? C.ochre : C.orange });
        if (lastI === 3) word(S, t, 'ROO+', s[0] + 0.3, { font: 'chrome', size: 0.2, x: 1.2, y: -0.62, anim: 'pop', st: ST.red, until: 145.2, exitDur: 0.1 });
        if (lastI === 4) word(S, t, '6430', s[0] + 0.1, { font: 'chrome', size: 0.22, x: 1.2, y: -0.62, anim: 'pop', st: ST.gold, until: share, exitDur: 0.1 });
      }
      if (lastI < 2 && done > 0 && t < share) word(S, t, lastI === 0 ? 'A' : '@', steps[lastI][0], { font: 'chrome', size: 0.6, x: 1.15, y: 0.0, anim: 'pop', st: ST.chromeG, until: steps[lastI + 1][0] - 0.05, exitDur: 0.1 });
      S.solid(nb, flat, { minPx: 1.5 });
      // strength meter
      const str = done / 5 + H.ramp(t, 148.2, 148.8) * 0.05;
      S.card(flat, { mode: 'flat', tint: [0.85, 0.87, 0.9], model: Mat.mul(m, Mat.translate(-0.62, -0.7, 0.01)), size: [1.7, 0.06] }, 'over');
      S.card(flat, { mode: 'flat', tint: done >= 5 ? hex('#0d9c55') : done >= 3 ? hex('#e5a800') : hex('#c4282d'), model: Mat.mul(m, Mat.translate(-0.62 - 0.85 + 0.85 * Math.min(1, str), -0.7, 0.02)), size: [1.7 * Math.min(1, str), 0.06] }, 'over');
      S.text(D.txt('corpK', done >= 5 ? 'STRENGTH: UNHACKABLE' : 'STRENGTH: WEAK', 0.05, { align: 'left' }), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-1.47, -0.6, 0.02)) });
      if (t > share) {
        stamp(S, t, share, 'SHARED WITH 1,284 PARTNERS', 0.1, -0.05, { size: 0.16, rot: -0.12 });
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
    P.bloom = 0.85; P.bloomThresh = 0.55; P.vig = 0.45; P.grain = 0.04; P.sat = 1.2; P.ca = 0.0015;
    const li = M.clamp(D.lineIndexAt(t, 0.2), 72, 78);
    const k = H.kick(t, 0.14);
    if (li <= 73) { // hack me here / hack me there
      S.cut('here');
      outback(S, t, { u_speed: t * 3, u_pulse: k, u_road: 1, u_sunY: 0.2, u_camX: li === 72 ? -0.4 : 0.4 });
      P.flash = [1, 1, 1, H.pulse(t, 165.04, 0.12) * 0.6];
      const right = li === 73, x = right ? 0.85 : -0.85;
      const th = right ? wt(73, 'there') : wt(72, 'here'), tk = right ? wt(73, 'hack') : wt(72, 'hack');
      const b = S.batch();
      St.emit(b, SH.cheer, null, 0, { model: Mat.chain(Mat.translate(-x, -0.25, 0), Mat.scale(0.65, 0.65, 1)), color: C.gold });
      // target reticle locks onto the side being sung
      const lock = E.outExpo(H.seg(t, tk, th));
      const rr = M.mix(0.9, 0.35, lock);
      ring(b, -x, -0.05, rr, C.red, 0.012, 1, 64);
      for (let i = 0; i < 4; i++) { const q = (i * Math.PI) / 2 + t * 0.8 * (1 - lock); St.emitRaw(b, [{ p: [[-x + Math.cos(q) * (rr + 0.05), -0.05 + Math.sin(q) * (rr + 0.05), 0], [-x + Math.cos(q) * (rr - 0.12), -0.05 + Math.sin(q) * (rr - 0.12), 0]], c: C.red, w: 0.014 }]); }
      S.neon(b, flat, { intensity: 1.2 });
      word(S, t, 'HACK ME', tk, { font: 'chrome', size: 0.3, x, y: 0.25, anim: right ? 'right' : 'left', st: ST.chrome, until: right ? 166.74 : 166.05, exitDur: 0.08 });
      word(S, t, right ? 'THERE,' : 'HERE,', th, { font: 'chrome', size: 0.36, x, y: -0.15, anim: 'slam', st: ST.red, until: right ? 166.74 : 166.05, exitDur: 0.08 });
      glitchHit(P, t, tk, 0.8); glitchHit(P, t, th, 0.6);
      P.shake = H.shake(H.pulse(t, th, 0.15) * 2, t);
    } else if (li <= 76) { // the map: everywhere, bush to Bondi, the enormous breach
      S.cut('map');
      S.bg('void', { u_c1: hex('#0a2a1a'), u_c2: hex('#020604'), u_stars: 1, u_warp: 0, u_grid: 0.5 });
      const tb = wt(75, 'bush'), tbo = wt(75, 'bondi'), ten = wt(76, 'enormous'), td = wt(76, 'data'), tbr = wt(76, 'breach');
      // camera: whole map, then a sweep from the bush (centre) to Bondi (east coast)
      const bush = Sh.proj(133.9, -23.7), bondi = Sh.proj(...Sh.CITIES.Bondi);
      const pan = H.ramp(t, tb - 0.3, tbo + 0.1), zin = H.ramp(t, tb - 0.4, tb) * (1 - H.ramp(t, 170.1, 170.6));
      const MS = 1.15, fx = M.mix(bush[0], bondi[0], pan) * MS * zin, fy = M.mix(bush[1], bondi[1], pan) * MS * zin;
      const cam = St.camera({ eye: [fx, fy - 0.15, 3 - zin * 1.4], at: [fx, fy, 0], roll: Math.sin(t * 0.5) * 0.02 });
      const mm = Mat.chain(Mat.translate(0, -0.05, 0), Mat.scale(MS, MS, 1));
      const b = S.batch();
      const crack = H.seg(t, ten, tbr + 0.1);
      const split = E.outBack(H.seg(t, tbr, tbr + 0.4), 1.5) * 0.12;
      // after the breach the two halves of the continent pull apart
      if (split > 0) {
        St.emit(b, SH.map, null, 0, { model: Mat.chain(Mat.translate(-split, 0, 0), mm), color: C.green, warp: (x, y, z) => [x, y, z] , from: 0, to: 1 });
        St.emit(b, SH.map, null, 0, { model: Mat.chain(Mat.translate(split, 0, 0), mm), color: C.gold, alpha: 0.6 });
      } else St.emit(b, SH.map, null, 0, { model: mm, color: C.green, from: 0, to: H.ramp(t, 166.4, 167.0), revealGlobal: true });
      // pins drop everywhere on "everywhere"
      const names = Object.keys(Sh.CITIES);
      const te = wt(74, 'everywhere');
      names.forEach((nm, i) => {
        const t0 = 166.9 + (i / names.length) * (te + 0.4 - 166.9);
        const d = E.outBounce(H.seg(t, t0, t0 + 0.35));
        if (d <= 0) return;
        const p = Sh.proj(...Sh.CITIES[nm]);
        const x = p[0] * MS, y = p[1] * MS - 0.05 + (1 - d) * 0.6;
        St.emitRaw(b, [{ p: Sh.pl([[0, 0], [-0.03, 0.05], ...Sh.arc(0, 0.065, 0.032, Math.PI * 1.2, -Math.PI * 0.2, 10), [0.03, 0.05], [0, 0]]), c: i % 2 ? C.red : C.gold, w: 0.008, closed: true }], { model: Mat.translate(x, y, 0.01) });
      });
      // crack line across the country
      if (crack > 0) {
        const cp = [];
        for (let i = 0; i <= 14; i++) cp.push([(-0.05 + (R.hash(i * 5.5) - 0.5) * 0.15) * MS, (0.8 - i * 0.115) * MS, 0.02]);
        St.emitRaw(b, [{ p: cp, c: [1, 0.25, 0.2], w: 0.022 }], { to: crack });
      }
      // gum tree in the bush, the surf at Bondi
      if (t > tb - 0.2) St.emit(b, SH.gum, null, 0, { model: Mat.chain(Mat.translate(bush[0] * MS, bush[1] * MS + 0.08, 0.05), Mat.scale(0.14, 0.14, 1)), color: C.lime, alpha: H.ramp(t, tb - 0.2, tb) });
      if (t > tbo - 0.2) {
        St.emit(b, SH.wave, null, 0, { model: Mat.chain(Mat.translate(bondi[0] * MS + 0.12, bondi[1] * MS - 0.02, 0.05), Mat.scale(0.07, 0.07, 1)), color: C.sky, alpha: H.ramp(t, tbo - 0.2, tbo) });
        St.emit(b, SH.flag, null, 0, { model: Mat.chain(Mat.translate(bondi[0] * MS + 0.05, bondi[1] * MS + 0.02, 0.05), Mat.scale(0.07, 0.07, 1)), alpha: H.ramp(t, tbo - 0.2, tbo) });
      }
      S.neon(b, cam, { intensity: 1.2 });
      if (li === 74) {
        D.lyric(S, 74, t, { font: 'comic', size: 0.13, maxW: 3.2, y: 0.78, col: [1, 1, 1], col2: [0, 0, 0], outline: 4, glow: 3, glowCol: [0.1, 1, 0.45], anim: 'pop', hold: 0.1, layer: 'top' });
        word(S, t, 'EVERYWHERE!', te, { font: 'chrome', size: 0.3, y: -0.72, anim: 'slam', st: ST.gold, until: 168.4, exitDur: 0.1, top: true });
      }
      if (li === 75) {
        word(S, t, 'THE BUSH', tb, { font: 'surf', size: 0.13, x: bush[0] * MS * zin, y: 0.15, anim: 'pop', st: ST.neonG, cam, until: 170.2, exitDur: 0.1 });
        word(S, t, 'BONDI BEACH', tbo, { font: 'surf', size: 0.13, x: bondi[0] * MS * zin - 0.1, y: bondi[1] * MS * zin + 0.2, anim: 'pop', st: ST.neonC, cam, until: 170.2, exitDur: 0.1 });
      }
      if (li === 76) {
        word(S, t, 'ENORMOUS', ten, { font: 'chrome', size: 0.3, y: 0.55, anim: 'slam', st: ST.chrome, top: true, until: 172.15, exitDur: 0.1 });
        word(S, t, 'DATA', td, { font: 'chrome', size: 0.36, x: -0.55, y: 0.0, anim: 'slam', st: ST.green, top: true, until: 172.15, exitDur: 0.1 });
        word(S, t, 'BREACH!', tbr, { font: 'chrome', size: 0.36, x: 0.55, y: -0.45, anim: 'stamp', st: ST.red, top: true, until: 172.15, exitDur: 0.1, breathe: 0.06 });
        if (t > tbr) {
          S.parts(flat, { mode: 'sparks', t0: tbr, count: 900, origin: [-0.1, 0.8, 0], origin2: [0.0, -0.8, 0], spread: 1.6, grav: 0.6, life: 1.2, size: 0.02, seed: 41 });
          glitchHit(P, t, tbr, 1); chromeFlash(P, t, tbr, 0.6);
          P.shake = H.shake(H.pulse(t, tbr, 0.3) * 3, t);
        }
        for (const x of [ten, td]) glitchHit(P, t, x, 0.5);
      }
    } else if (li === 77) { // Advance Australia Fair: fireworks over the harbour
      S.cut('fair');
      S.bg('harbour', { u_skyTop: hex('#010210'), u_skyBot: hex('#0d1240'), u_water: hex('#020614'), u_glow: hex('#1a6a3a'), u_hor: -0.35, u_refl: 1, u_flash: 0.6 + k * 0.6, u_flashCol: hex('#ffcd00'), u_flashPos: [0, 0.4] });
      const cam = St.camera({ eye: [Math.sin(t * 0.25) * 0.3, 0.0, 3.2 - H.seg(t, 172.2, 176.6) * 0.4], at: [0, 0.05, 0] });
      const b = S.batch();
      St.emit(b, SH.harbour, null, 0, { model: Mat.chain(Mat.translate(0.15, -0.38, -0.2), Mat.scale(0.85, 0.85, 1)), color: null, from: 0, to: H.ramp(t, 172.1, 172.9), revealGlobal: true });
      St.emit(b, SH.cross, null, 0, { model: Mat.chain(Mat.translate(-1.35, 0.55, -0.5), Mat.rotZ(Math.sin(t * 0.3) * 0.1), Mat.scale(0.3, 0.3, 1)), color: C.white, alpha: 0.9 });
      S.neon(b, cam, { intensity: 1.15 });
      const arr = new Float32Array(32);
      const db = T.beats.filter((d) => d <= t && d > t - 2.0).slice(-8);
      for (let i = 0; i < 8; i++) { const d = db.length ? db[i % db.length] + (i >= db.length ? 0.11 * i : 0) : -9; arr.set([(R.hash(d * 7.1 + i) - 0.5) * 3.2, 0.3 + R.hash(d * 3.3 + i) * 0.55, -0.4, d], i * 4); }
      S.parts(cam, { mode: 'fireworks', count: 2200, bursts: arr, spread: 0.5, grav: 0.3, life: 1.7, size: 0.03, seed: 100 });
      const ta = wt(77, 'advance'), tau = wt(77, 'australia'), tf = wt(77, 'fair');
      word(S, t, 'ADVANCE', ta, { font: 'chrome', size: 0.26, y: 0.58, anim: 'drop', st: ST.green, breathe: 0.05 });
      word(S, t, 'AUSTRALIA', tau, { font: 'chrome', size: 0.4, y: 0.22, anim: 'slam', st: ST.chrome, breathe: 0.05 });
      word(S, t, 'FAIR', tf, { font: 'chrome', size: 0.3, y: -0.14, anim: 'pop', st: ST.gold, breathe: 0.05 });
      word(S, t, '(conditions apply)', 174.4, { font: 'hand', size: 0.07, x: 0.7, y: -0.32, anim: 'fade', st: ST.white, until: 176.4, exitDur: 0.2 });
      chromeFlash(P, t, tau, 0.4);
      P.zoom = 1 + k * 0.02;
      P.fade = H.ramp(t, 176.35, 176.62) * 0.7;
    } else { // a copy of me everywhere: the clone crowd in an endless feedback tunnel
      S.cut('copy');
      outback(S, t, { u_speed: t * 4, u_pulse: k, u_road: 0, u_sunY: 0.22, u_grid: 1.3 });
      const tc = wt(78, 'copy'), te = wt(78, 'everywhere');
      const N = 1 + Math.floor(Math.pow(H.seg(t, tc - 0.2, te + 0.6), 1.4) * 70);
      const b = S.batch();
      for (let i = 0; i < N; i++) {
        const ring_ = Math.floor(Math.sqrt(i)), q = i * 2.399 + t * 0.4 * (ring_ % 2 ? 1 : -1);
        const r = ring_ * 0.32;
        const x = i ? Math.cos(q) * r * 1.6 : 0, y = i ? Math.sin(q) * r * 0.9 - 0.1 : -0.1;
        const s = i ? 0.26 : 0.6;
        St.emitRaw(b, (i % 3 === 0 ? SH.cheer : i % 3 === 1 ? SHX.wave : SH.bloke).strokes, { model: Mat.chain(Mat.translate(x, y, i ? -0.2 : 0), Mat.scale(s, s, 1)), color: i === 0 ? C.gold : i % 2 ? C.green : C.amber, alpha: i ? 0.85 : 1 });
      }
      S.neon(b, flat, { intensity: 1.1 });
      P.fb = { amt: 0.55 * H.ramp(t, tc, te), zoom: 1.03, rot: 0.01, decay: 0.85, hue: 0.02, dx: 0, dy: 0, mode: 0 };
      word(S, t, 'A COPY OF ME', tc - 0.2, { font: 'chrome', size: 0.26, y: 0.55, anim: 'slam', st: ST.chrome, top: true, until: 180.6, exitDur: 0.4 });
      word(S, t, 'EVERYWHERE!', te, { font: 'chrome', size: 0.36, y: -0.62, anim: 'slam', st: ST.gold, top: true, breathe: 0.06, until: 180.6, exitDur: 0.4 });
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
      P.open = 1;
      const corrupt = H.ramp(t, SUBMIT, 197.0, E.inQuad);
      corpBg(S, t, { u_corrupt: corrupt });
      P.flash = [1, 1, 1, H.pulse(t, 181.2, 0.2) * 0.3];
      if (t < 183.4) {
        const b = S.batch();
        St.emit(b, SH.lectern, null, 0, { model: Mat.chain(Mat.translate(0, -0.55, 0), Mat.scale(0.6, 0.6, 1)), color: NAVY });
        St.emitRaw(b, Sh.ibis({ vest: false }).strokes, { model: Mat.chain(Mat.translate(0.05, -0.15, -0.01), Mat.scale(0.45, 0.45, 1)), color: NAVY });
        S.solid(b, flat, { minPx: 1.4 });
        D.lyric(S, 79, t, { font: 'corpK', size: 0.15, maxW: 3.2, y: 0.55, col: NAVY, anim: 'rise', hold: 0.5, until: 183.3, exitDur: 0.2 });
      } else {
        const pop = E.outBack(H.seg(t, 183.4, 183.75), 1.5);
        const m = Mat.scale(pop, pop, 1);
        uiWin(S, flat, 0, -0.02, 2.9, 1.7, { title: 'Unsubscribe from this song', model: m });
        D.lyric(S, 80, t, { font: 'corpB', size: 0.075, maxW: 2.6, x: -1.3, y: 0.55, model: m, col: NAVY, anim: 'type', hold: 0, until: 1e9, align: 'left' });
        FORM.forEach(([li, w, label, val], i) => {
          const y = 0.33 - i * 0.24, t0 = wt(li, w);
          S.text(D.txt('corpB', label, 0.05, { align: 'left' }), { cam: flat, style: 'fill', col: [0.35, 0.38, 0.48], model: Mat.mul(m, Mat.translate(-1.3, y + 0.04, 0.02)), alpha: pop });
          S.card(flat, { mode: 'flat', tint: t >= t0 ? [0.9, 1, 0.92] : [0.94, 0.95, 0.97], model: Mat.mul(m, Mat.translate(0.2, y + 0.04, 0.01)), size: [1.8, 0.13] }, 'over');
          const L = D.txt('corp', val, 0.06, { align: 'left' });
          const n = Math.floor(H.seg(t, t0 - 0.15, t0 + 0.7) * val.length + 0.001);
          S.text(L, { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.65, y + 0.03, 0.02)), anim: (g) => (g.i < n ? {} : null) });
          if (t >= t0 && n < val.length && Math.floor(t * 6) % 2) S.text(D.txt('corp', '|', 0.06), { cam: flat, style: 'fill', col: NAVY, model: Mat.mul(m, Mat.translate(-0.65 + (L.glyphs[Math.max(0, n - 1)] ? L.glyphs[Math.max(0, Math.min(n, L.glyphs.length) - 1)].penX + 0.04 : 0), y + 0.03, 0.02)) });
        });
        // the sung prompts appear under the fields as captions on the form
        const sub = E.outBack(H.seg(t, 195.6, 195.9), 2);
        if (sub > 0) button(S, flat, 0.9 * pop, -0.68, 0.8 * sub, 0.16 * sub, 'SUBMIT', { col: hex('#0d9c55') });
        S.text(D.txt('corp', 'By submitting you consent to us sharing this with 1,284 trusted partners.', 0.032), { cam: flat, style: 'fill', col: [0.5, 0.52, 0.6], model: Mat.mul(m, Mat.translate(-0.3, -0.69, 0.02)), alpha: pop });
        const g = E.inOutCubic(H.seg(t, 194.8, SUBMIT - 0.12));
        cursor(S, M.mix(1.5, 0.92, g), M.mix(-0.95, -0.7, g), H.ramp(t, 194.4, 194.8), H.pulse(t, SUBMIT, 0.15));
        if (t > SUBMIT) {
          P.glitch = H.ramp(t, SUBMIT, 197.0) * 0.9; P.ca = 0.004 + H.ramp(t, SUBMIT, 197.0) * 0.02; P.vhs = H.ramp(t, SUBMIT, 197.0);
          dataRain(S, t, flat, H.ramp(t, SUBMIT, 196.9), { cols: 26 });
          osd(S, 'DATA SHARED SUCCESSFULLY', -1.0, 0.0, 0.12, Math.floor(t * 8) % 2 ? 1 : 0.2, [0.3, 1, 0.5]);
        }
      }
      return;
    }
    // "Oh, not again." / "Not again!"
    S.cut('again');
    P.bloom = 0.8; P.bloomThresh = 0.58; P.vig = 0.5; P.grain = 0.05; P.sat = 1.1;
    const k = H.kick(t, 0.14);
    outback(S, t, { u_speed: t * 0.6, u_pulse: k, u_road: 1, u_sunY: M.mix(0.02, -0.3, H.seg(t, 197, 204)), u_sunR: 0.32, u_skyBot: hex('#6a1a2a') });
    P.flash = [1, 1, 1, H.pulse(t, 197.0, 0.15) * 0.6];
    const b = S.batch();
    const pose = t < wt(86, 'not') ? SH.facepalm : SH.shrug;
    St.emit(b, pose, null, 0, { model: Mat.chain(Mat.translate(0, -0.25, 0), Mat.scale(0.72, 0.72, 1)), color: C.gold });
    // the bin chickens close in
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1, t0 = 197.6 + i * 0.35;
      const w = E.outCubic(H.seg(t, t0, t0 + 1.6));
      if (w <= 0) continue;
      const x = side * M.mix(2.4, 0.55 + Math.floor(i / 2) * 0.32, w);
      St.emitRaw(b, Sh.ibis({ walk: w < 0.99 ? t * 10 + i : 0, peck: w > 0.99 ? Math.max(0, Math.sin(t * 6 + i)) * 0.6 : 0, hood: i % 3 === 0 }).strokes, { model: Mat.chain(Mat.translate(x, -0.62 - (i % 3) * 0.06, -0.1 * (i % 3)), Mat.scale(side * 0.32, 0.32, 1)), color: i % 3 === 0 ? C.term : C.white });
    }
    S.neon(b, flat, { intensity: 1.15 });
    D.lyric(S, 85, t, { font: 'hand', size: 0.22, maxW: 3.2, y: 0.55, col: [1, 1, 1], col2: [0, 0, 0], outline: 5, glow: 2, glowCol: [1, 0.75, 0.1], anim: 'pop', hold: 0.6 });
    const tn = wt(86, 'not'), ta = wt(86, 'again');
    word(S, t, 'NOT', tn, { font: 'chrome', size: 0.3, x: 0, y: 0.7, anim: 'slam', st: ST.chrome, top: true, until: 204.2, exitDur: 0.3 });
    word(S, t, 'AGAIN!', ta, { font: 'chrome', size: 0.42, x: 0, y: 0.36, anim: 'slam', st: ST.red, top: true, until: 204.2, exitDur: 0.3, breathe: 0.05 });
    glitchHit(P, t, tn, 0.7); glitchHit(P, t, ta, 1); chromeFlash(P, t, ta, 0.5);
    P.shake = H.shake(H.pulse(t, ta, 0.25) * 2, t);
    // the counter rolls over and the set powers off
    P.open = 1 - H.ramp(t, 204.15, 204.9, E.inCubic);
    hud(S, t, 1 - H.ramp(t, 203.9, 204.2));
  }

  // ================================================================ timeline
  function withCaptions(fn) {
    return (S, t, a) => {
      fn(S, t, a);
      if (!D.captions) return;
      const li = D.lineIndexAt(t, 0.1);
      if (li >= 0 && t < lineE(li) + 0.6) {
        D.lyric(S, li, t, { caption: true, font: 'corpB', size: 0.075, maxW: 3.3, y: -0.8, col: [1, 1, 1], col2: [0, 0, 0], outline: 4, anim: 'type', hold: 0.6, layer: 'osd', lead: 0.02, charStagger: 0 });
      }
    };
  }
  Shots.init = function (d) {
    D = d; H = d.H;
    SH = Sh.all();
    SHX = { phone: Sh.bloke({ pose: 'phone', mood: 'grin' }), wave: Sh.bloke({ pose: 'wave' }), mow: Sh.bloke({ pose: 'mow' }), hips: Sh.bloke({ pose: 'hips' }) };
    const doorBloke = Sh.make(); doorBloke.merge(SH.door, { x: -0.55, s: 0.8 }); doorBloke.merge(SHX.wave, { x: 0.55, s: 0.9, y: -0.1 });
    V1 = [
      { shape: SH.chook, t: -1 }, { shape: SH.loaf, t: wt(5, 'loaf') }, { shape: SH.mapHalf, t: wt(6, 'half') }, { shape: SH.checkout, t: wt(7, 'checkout') },
      { shape: SH.card, t: wt(8, 'saving') }, { shape: SH.ham, t: wt(9, 'ham') }, { shape: SH.laptop, t: wt(10, 'stranger') }, { shape: SH.id, t: wt(11, 'knows') },
    ];
    V2 = [
      { shape: SH.van, t: -1 }, { shape: SH.cabinet, t: wt(25, 'files') }, { shape: SH.folder, t: wt(26, 'how') }, { shape: SH.shrug, t: wt(27, 'nobody') },
      { shape: SH.door, t: wt(28, 'they') }, { shape: doorBloke, t: wt(29, 'standing') }, { shape: SH.parcel, t: wt(30, 'personal') }, { shape: SH.map, t: wt(31, 'express') },
    ];
    Shots.list = [
      { id: 'intro', t0: -1, t1: 18.32, draw: intro },
      { id: 'title', t0: 18.32, t1: 20.25, draw: titleCard },
      { id: 'verse1', t0: 20.25, t1: 34.42, draw: verse1 },
      { id: 'pre', t0: 34.42, t1: 42.85, draw: pre },
      { id: 'chorus1', t0: 42.85, t1: 58.62, draw: (S, t) => chorus(S, t, 1) },
      { id: 'verse2', t0: 58.62, t1: 73.51, draw: verse2 },
      { id: 'verse3', t0: 73.51, t1: 87.53, draw: verse3 },
      { id: 'chorus2', t0: 87.53, t1: 101.98, draw: (S, t) => chorus(S, t, 2) },
      { id: 'verse4', t0: 101.98, t1: 116.87, draw: verse4 },
      { id: 'break', t0: 116.87, t1: 129.57, draw: pokies },
      { id: 'verse5', t0: 129.57, t1: 150.8, draw: verse5 },
      { id: 'chorus3', t0: 150.8, t1: 165.04, draw: (S, t) => chorus(S, t, 3) },
      { id: 'finale', t0: 165.04, t1: 181.2, draw: finale },
      { id: 'outro', t0: 181.2, t1: 1e9, draw: outro },
    ].map((s) => Object.assign(s, { draw: withCaptions(s.draw) }));
    Shots.rewinds = [];
  };
})();
