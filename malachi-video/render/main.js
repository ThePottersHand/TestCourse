'use strict';
// ---------------------------------------------------------------------------
// Frame orchestration: background, scene schedule, fact cards, HUD, lyrics.
// window.renderFrame(t) draws the complete frame for song time t (seconds).
// ---------------------------------------------------------------------------
const TM = window.TIMING, AU = window.AUDIO;
const DUR = TM.duration;
const LINE = {}; TM.lines.forEach((L, i) => { L.i = i; LINE[L.id] = L; });

// ---------- palettes (colours + scalar "moods" that blend between sections) ----------
const PAL = {
  intro:  { top: '#ff9a3c', bot: '#ffd34e', h1: '#9bd85e', h2: '#6cbf4a', conf: 0.35, stars: 0, hud: 0 },
  verse1: { top: '#3fb4f0', bot: '#bdeeff', h1: '#8edb6e', h2: '#5cb85c', conf: 0, stars: 0, hud: 1 },
  chorus: { top: '#7a4cf0', bot: '#ff79b0', h1: '#b68cff', h2: '#9a6cf2', conf: 1, stars: 0, hud: 1 },
  verse2: { top: '#2fbf9f', bot: '#d8f7c4', h1: '#9be071', h2: '#69c04f', conf: 0, stars: 0, hud: 1 },
  verse3: { top: '#33307a', bot: '#f59e6b', h1: '#6b5bb5', h2: '#4a3f8f', conf: 0, stars: 0.6, hud: 1 },
  bridge: { top: '#141f5c', bot: '#4f3bb5', h1: '#3a3290', h2: '#2a2470', conf: 0, stars: 1, hud: 1 },
  final:  { top: '#ff5f8a', bot: '#ffc94a', h1: '#7fd36a', h2: '#4fb35a', conf: 1, stars: 0, hud: 1 },
  outro:  { top: '#ff9a3c', bot: '#ffd34e', h1: '#9bd85e', h2: '#6cbf4a', conf: 0.6, stars: 0, hud: 0 },
};
for (const k in PAL) for (const f of ['top', 'bot', 'h1', 'h2']) PAL[k][f] = hexRGB(PAL[k][f]);
const SECS = TM.sections.map((s, i) => Object.assign({}, s, { bg: i === 0 ? 0 : s.start - 0.9 }));
function palAt(t) {
  let p = PAL[SECS[0].pal];
  for (let k = 1; k < SECS.length; k++) {
    const w = inv(SECS[k].bg - 0.7, SECS[k].bg + 0.7, t);
    if (w <= 0) break;
    const q = PAL[SECS[k].pal], o = {};
    for (const f in p) o[f] = Array.isArray(p[f]) ? mixRGB(p[f], q[f], w) : lerp(p[f], q[f], w);
    p = o;
  }
  return p;
}
function sectionAt(t) { let s = SECS[0]; for (const x of SECS) if (t >= x.bg) s = x; return s; }

// ---------- beat pulse from the kick-drum envelope ----------
let PULSE = 0;
function pulseAt(t) {
  const k = AU.kick, i = Math.floor(t * 30);
  let p = 0;
  for (let j = 0; j < 7; j++) { const v = k[i - j] || 0; p = Math.max(p, clamp((v - 0.55) / 0.45, 0, 1) * Math.pow(0.7, j)); }
  return p;
}

// ---------- background ----------
function hillPath(base, amp, f1, f2, ph) {
  c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 32) c.lineTo(x, base + Math.sin(x * f1 + ph) * amp + Math.sin(x * f2 + ph * 2) * amp * 0.35);
  c.lineTo(W, H); c.closePath();
}
function drawBG(t, P) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, rgbCss(P.top)); g.addColorStop(0.75, rgbCss(P.bot)); g.addColorStop(1, rgbCss(P.bot));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  withT(CX, 430, 1, t * 0.04, () => rays(1700, 16, `rgba(255,255,255,${0.07 + 0.05 * PULSE})`, 0, 0.5));
  // twinkling stars on darker sections
  if (P.stars > 0.01) for (let i = 0; i < 40; i++) {
    const tw = 0.5 + 0.5 * Math.sin(t * (1.5 + rnd(i) * 2) + i);
    withT(rnd(i + 11) * W, rnd(i + 23) * 560, 0.3 + tw * 0.5, 0, () => sparkle(14, '#fff'), P.stars * (0.4 + 0.6 * tw));
  }
  // drifting bokeh
  for (let i = 0; i < 16; i++) {
    const sp = 14 + rnd(i) * 26, span = H + 300;
    const y = H + 150 - ((t * sp + rnd(i + 99) * span) % span), x = rnd(i + 50) * W + Math.sin(t * 0.4 + i) * 50;
    c.fillStyle = `rgba(255,255,255,${0.05 + 0.07 * rnd(i + 3)})`; circ(x, y, 24 + rnd(i + 7) * 60); c.fill();
  }
  // hills
  hillPath(712, 26, 0.0035, 0.009, 0.6); c.fillStyle = rgbCss(P.h1); c.fill(); c.lineWidth = 5; c.strokeStyle = 'rgba(42,35,70,.35)'; c.stroke();
  hillPath(800, 22, 0.0042, 0.011, 2.1); c.fillStyle = rgbCss(P.h2); c.fill(); c.stroke();
  // little flowers on the front hill
  for (let i = 0; i < 14; i++) {
    const x = 60 + i * 140 + rnd(i) * 60, y = 800 + Math.sin(x * 0.0042 + 2.1) * 22 + Math.sin(x * 0.011 + 4.2) * 7.7 + 30 + rnd(i + 5) * 40;
    withT(x, y, 0.5 + rnd(i + 8) * 0.3, Math.sin(t * 2 + i) * 0.2, () => { for (let k = 0; k < 5; k++) { const a = k * TAU / 5; circ(Math.cos(a) * 10, Math.sin(a) * 10, 8); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); } circ(0, 0, 7); c.fillStyle = 'rgba(255,210,63,.8)'; c.fill(); });
  }
}

// ---------- scene schedule ----------
const FACTS = {
  shelf: 'Malachi is book 39 — the LAST book of the Old Testament!',
  loved: 'Malachi 1:2 — “I have loved you,” says the LORD.',
  heart: '1 Samuel 16:7 — “The LORD looks at the heart.”',
  sheep: 'Malachi 1:8 — They offered God blind, lame and sick animals.',
  tithe: 'Malachi 3:10 — “Bring the whole tithe into the storehouse.”',
  ret:   'Malachi 3:7 — “Return to me, and I will return to you.”',
  way:   'Malachi 3:1 — “I will send my messenger, who will prepare the way.”',
  john:  'Mark 1:2–4 — John was the messenger Malachi wrote about!',
};
let occCounter = 0;
const chorusTitle = () => { const o = occCounter++; return { f: sceneChorusTitle, occ: o }; };
function chorusPlan(p) {
  return [
    Object.assign({ ids: [p + 1] }, chorusTitle()),
    { ids: [p + 2], f: sceneSky },
    Object.assign({ ids: [p + 3] }, chorusTitle()),
    { ids: [p + 4], f: sceneHeartSeen, fact: FACTS.heart },
    { ids: [p + 5], f: sceneGift },
    { ids: [p + 6], f: S => sceneLovesYou(S, false) },
    Object.assign({ ids: [p + 7] }, chorusTitle()),
    { ids: [p + 8], f: S => sceneRainbow(S, false) },
  ];
}
const PLAN = [
  { ids: ['I1', 'I2', 'I3'], f: sceneTitle, start: 0 },
  { ids: ['V1_1', 'V1_2'], f: sceneShelf, fact: FACTS.shelf },
  { ids: ['V1_3'], f: S => sceneChapters(S, false) },
  { ids: ['V1_4'], f: sceneMessenger },
  { ids: ['V1_5', 'V1_6'], f: scenePeople },
  { ids: ['V1_7', 'V1_8'], f: sceneLove, fact: FACTS.loved },
  ...chorusPlan('C1_'),
  { ids: ['V2_1'], f: sceneSheep, fact: FACTS.sheep },
  { ids: ['V2_2'], f: sceneTest },
  { ids: ['V2_3'], f: sceneKept, fact: FACTS.tithe },
  { ids: ['V2_4'], f: sceneForgot },
  { ids: ['V2_5', 'V2_6'], f: sceneReturn, fact: FACTS.ret },
  { ids: ['V2_7'], f: sceneHeartWords },
  { ids: ['V2_8'], f: sceneTrue },
  ...chorusPlan('C2_'),
  { ids: ['V3_1', 'V3_2'], f: sceneSunrise, fact: FACTS.way, factAt: 1 },
  { ids: ['V3_3'], f: sceneYears },
  { ids: ['V3_4'], f: sceneJohn, fact: FACTS.john },
  { ids: ['V3_5', 'V3_6'], f: scenePoint },
  { ids: ['V3_7'], f: sceneBirth },
  { ids: ['V3_8'], f: sceneGlobe },
  { ids: ['B1'], f: S => sceneQuiz(S, 0) },
  { ids: ['B2'], f: S => sceneQuiz(S, 1) },
  { ids: ['B3'], f: S => sceneQuiz(S, 2) },
  { ids: ['B4'], f: S => sceneQuiz(S, 3) },
  Object.assign({ ids: ['F1'] }, chorusTitle()),
  { ids: ['F2'], f: sceneGoodbye },
  Object.assign({ ids: ['F3'] }, chorusTitle()),
  { ids: ['F4'], f: sceneBethlehem },
  { ids: ['F5'], f: S => sceneChapters(S, true) },
  { ids: ['F6'], f: S => sceneLovesYou(S, true) },
  Object.assign({ ids: ['F7'] }, chorusTitle()),
  { ids: ['F8'], f: S => { sceneFireworks(S); sceneRainbow(S, true); } },
  { ids: ['O1', 'O2', 'O3'], f: S => { sceneFireworks(S); sceneOutro(S); } },
];
const LEAD = 0.3, XF = 0.35;
PLAN.forEach((p, i) => {
  p.lines = p.ids.map(id => LINE[id]);
  if (p.start === undefined) p.start = p.lines[0].start - LEAD;
});
PLAN.forEach((p, i) => { p.end = i < PLAN.length - 1 ? PLAN[i + 1].start : DUR + 1; });
function makeS(sc, t) {
  return {
    t, lt: t - sc.start, pulse: PULSE, occ: sc.occ || 0, dur: sc.end - sc.start,
    L: k => t - sc.lines[k].start,
    D: k => sc.lines[k].end - sc.lines[k].start,
    line: k => sc.lines[k],
    E: k => { const w = sc.lines[k].words.find(w => w.k === 'echo'); return w ? t - w.s : -99; },
  };
}
function drawScenes(t) {
  for (const sc of PLAN) {
    if (t < sc.start || t >= sc.end + XF) continue;
    const fade = 1 - inv(sc.end, sc.end + XF, t);
    c.save(); c.globalAlpha = fade;
    sc.f(makeS(sc, t));
    c.restore();
  }
}

// ---------- fact card ----------
function drawFact(t) {
  for (const sc of PLAN) {
    if (!sc.fact) continue;
    const a = (sc.factAt ? sc.lines[sc.factAt].start - 0.2 : sc.start + 0.7), b = sc.end + 0.1;
    if (t < a - 0.1 || t > b + 0.3) continue;
    const k = pop(t - a, 0, 0.45) * (1 - easeIn(inv(b - 0.1, b + 0.25, t)));
    withT(CX, 100, k, 0, () => {
      font(38, FL, '600');
      const tw = c.measureText(sc.fact).width, w = tw + 150;
      rr(-w / 2, -40, w, 80, 40); sf('#fff8e6', 6);
      // little book icon
      withT(-w / 2 + 55, 0, 1, 0, () => {
        rr(-30, -20, 30, 40, 4); sf('#3a7bd5', 4); rr(0, -20, 30, 40, 4); sf('#3a7bd5', 4);
        c.fillStyle = '#fff'; c.fillRect(-24, -14, 22, 28); c.fillRect(2, -14, 22, 28);
      });
      c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = OUT; c.fillText(sc.fact, -w / 2 + 100, 2);
    });
  }
}

// ---------- confetti ----------
function drawConfetti(t, amt) {
  if (amt < 0.02) return;
  for (let i = 0; i < 64; i++) {
    const sp = 110 + rnd(i) * 150, span = 1400;
    const y = ((t * sp + rnd(i + 1) * span) % span) - 120;
    const x = rnd(i + 2) * W + Math.sin(t * 1.7 + i) * 45;
    withT(x, y, 1, t * (2 + rnd(i + 3) * 4) + i, () => {
      c.fillStyle = RAINBOW[i % 6];
      c.scale(1, Math.sin(t * 6 + i) * 0.5 + 0.6);
      c.fillRect(-10, -6, 20, 12);
    }, amt * 0.85);
  }
}

// ---------- HUD ----------
let lastSecId = null, secChangeT = 0;
function drawHUD(t, P) {
  const a = P.hud;
  if (a < 0.02) return;
  const sec = sectionAt(t);
  const since = t - sec.bg;
  c.save(); c.globalAlpha = a;
  // top-left title badge
  withT(58, 58, 1, 0, () => {
    rr(-26, -26, 52, 52, 12); sf('#c0392b', 5);
    rr(-16, -18, 32, 36, 3); c.fillStyle = '#ffd23f'; c.fill();
    c.fillStyle = '#c0392b'; c.fillRect(-2, -12, 4, 22); c.fillRect(-9, -5, 18, 4);
    otext('MALACHI', 42, 3, 40, '#fff', { align: 'left', lw: 7 });
  });
  // top-right section chip
  withT(W - 60, 58, pop(since, 0.4, 0.45), 0, () => {
    const tw = textW(sec.label, 34, FT), w = tw + 50;
    rr(-w, -30, w, 60, 30); sf('rgba(42,35,70,.75)', 0);
    otext(sec.label, -w / 2, 3, 34, '#fff', { lw: 0, shadow: false });
  });
  c.restore();
}

// ---------- lyrics ----------
const LY_MAX = 1720, LY_SIZE = 84;
function layoutLine(L, size0 = LY_SIZE, maxW = LY_MAX, allowWrap = true) {
  const key = `${size0}_${maxW}_${allowWrap}`;
  L._lay = L._lay || {};
  if (L._lay[key]) return L._lay[key];
  const meas = size => { font(size, FL, '700'); const ws = L.words.map(w => c.measureText(w.t).width); const sp = size * 0.27; return { ws, sp, total: ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1) }; };
  let size = size0, m = meas(size), rows;
  if (m.total <= maxW) rows = [[0, L.words.length]];
  else if (!allowWrap || m.total <= maxW * 1.18) { size = Math.floor(size * maxW / m.total); m = meas(size); rows = [[0, L.words.length]]; }
  else {
    size = Math.round(size0 * 0.94); m = meas(size);
    let acc = 0, best = 1, bestD = 1e9;
    for (let i = 0; i < L.words.length - 1; i++) { acc += m.ws[i] + m.sp; const d = Math.abs(acc - m.total / 2); if (d < bestD) { bestD = d; best = i + 1; } }
    rows = [[0, best], [best, L.words.length]];
  }
  const pos = [];
  rows.forEach(([a, b], ri) => {
    let w = 0; for (let i = a; i < b; i++) w += m.ws[i] + (i > a ? m.sp : 0);
    let x = CX - w / 2;
    for (let i = a; i < b; i++) { pos[i] = { x: x + m.ws[i] / 2, w: m.ws[i], row: ri }; x += m.ws[i] + m.sp; }
  });
  return (L._lay[key] = { size, pos, rows: rows.length });
}
// display windows
TM.lines.forEach((L, i) => {
  const prev = TM.lines[i - 1];
  L.appear = i === 0 ? L.start - 1.6 : Math.max(L.start - 2.6, prev.end + 0.05);
});
TM.lines.forEach((L, i) => {
  const nx = TM.lines[i + 1];
  L.vanish = nx ? Math.min(nx.appear, L.end + 2.2) : L.end + 2.2;
});
function rowY(lay, row) { return lay.rows === 1 ? 900 : (row === 0 ? 852 : 950); }
function drawWordAt(wd, x, y, size, t, alpha) {
  const p = inv(wd.s, Math.max(wd.e, wd.s + 0.18), t);
  const act = t >= wd.s - 0.03 && t < wd.e + 0.12;
  const bump = act ? Math.sin(clamp((t - wd.s) / 0.28, 0, 1) * Math.PI) : 0;
  const echo = wd.k === 'echo';
  const base = echo ? '#c9f7ff' : '#ffffff', hi = echo ? '#45e6ff' : '#ffd23f';
  withT(x, y - bump * 14, 1 + bump * 0.1, 0, () => {
    font(size, FL, '700'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.miterLimit = 2;
    c.lineWidth = size * 0.2; c.strokeStyle = 'rgba(20,15,50,.45)'; c.strokeText(wd.t, 0, size * 0.08);
    c.strokeStyle = OUT; c.strokeText(wd.t, 0, 0);
    c.fillStyle = base; c.fillText(wd.t, 0, 0);
    if (p > 0) {
      const w = c.measureText(wd.t).width;
      c.save(); c.beginPath(); c.rect(-w / 2 - 6, -size, (w + 12) * p, size * 2); c.clip();
      c.fillStyle = hi; c.fillText(wd.t, 0, 0); c.restore();
    }
  }, alpha);
}
function drawBall(L, lay, t, alpha) {
  const ws = L.words, n = ws.length;
  const P = i => [lay.pos[i].x, rowY(lay, lay.pos[i].row) - lay.size * 0.78];
  let k = -1; for (let i = 0; i < n; i++) if (ws[i].s <= t) k = i;
  let x, y, sq = 1;
  if (k < 0) {
    // waiting above the first word, hopping in place on the beat
    [x, y] = P(0); y -= Math.abs(Math.sin(t * 6.8)) * 22;
  } else if (k < n - 1) {
    const [x0, y0] = P(k), [x1, y1] = P(k + 1);
    const u = inv(ws[k].s, ws[k + 1].s, t);
    const h = 40 + Math.min(70, Math.hypot(x1 - x0, y1 - y0) * 0.12);
    x = lerp(x0, x1, u); y = lerp(y0, y1, u) - Math.sin(u * Math.PI) * h;
    sq = u < 0.12 ? 0.75 + u * 2 : 1;
  } else {
    [x, y] = P(n - 1); const u = t - ws[n - 1].s; sq = u < 0.12 ? 0.75 + u * 2 : 1;
  }
  withT(x, y, 1, 0, () => { c.scale(1 / sq, sq); star(20, '#ffd23f', 5); }, alpha);
}
function drawLyrics(t) {
  for (let i = 0; i < TM.lines.length; i++) {
    const L = TM.lines[i];
    if (t < L.appear || t >= L.vanish) continue;
    const ain = easeOut(inv(L.appear, L.appear + 0.22, t)), aout = 1 - inv(L.vanish - 0.18, L.vanish, t);
    const alpha = ain * aout, dy = (1 - ain) * 50;
    const lay = layoutLine(L);
    L.words.forEach((wd, j) => drawWordAt(wd, lay.pos[j].x, rowY(lay, lay.pos[j].row) + dy, lay.size, t, alpha));
    drawBall(L, lay, t, alpha);
    // countdown dots when the line shows up early
    const lead = L.start - L.appear;
    if (lead > 1.4 && t < L.start) {
      const left = L.start - t;
      for (let d = 0; d < 3; d++) {
        const on = left > (d * 0.5);
        withT(CX - 40 + d * 40, rowY(lay, 0) - lay.size * 0.9 - 40, on ? 1 : 0, 0, () => { circ(0, 0, 13); sf('#ff4d6d', 5); }, alpha);
      }
    }
    // preview of the next line
    const N = TM.lines[i + 1];
    if (N && N.appear - t < 4 && N.appear > t) {
      const pa = alpha * 0.85 * easeOut(inv(N.appear - 4, N.appear - 3.6, t));
      const pl = layoutLine(N, 44, 1600, false);
      const y = lay.rows === 1 ? 1018 : 1040;
      font(pl.size, FL, '700');
      const text = N.words.map(w => w.t).join(' ');
      c.save(); c.globalAlpha = pa; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = pl.size * 0.2; c.strokeStyle = OUT; c.strokeText(text, CX, y);
      c.fillStyle = 'rgba(255,255,255,.92)'; c.fillText(text, CX, y);
      c.restore();
    }
  }
}

// ---------- frame ----------
function drawFrame(t) {
  PULSE = pulseAt(t);
  const P = palAt(t);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  drawBG(t, P);
  drawScenes(t);
  drawConfetti(t, P.conf);
  drawFact(t);
  drawHUD(t, P);
  const g = c.createLinearGradient(0, 760, 0, H);
  g.addColorStop(0, 'rgba(25,18,60,0)'); g.addColorStop(1, 'rgba(25,18,60,.5)');
  c.fillStyle = g; c.fillRect(0, 760, W, H - 760);
  drawLyrics(t);
  const fadeIn = 1 - inv(0, 0.6, t), fadeOut = inv(DUR - 1.3, DUR - 0.1, t);
  const f = Math.max(fadeIn, fadeOut);
  if (f > 0) { c.fillStyle = `rgba(10,6,30,${f})`; c.fillRect(0, 0, W, H); }
  c.restore();
}
window.renderFrame = drawFrame;
window.READY = (async () => {
  const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)).buffer;
  const faces = [
    new FontFace('Fredoka', b64(window.FONTS.fredoka600), { weight: '600' }),
    new FontFace('Fredoka', b64(window.FONTS.fredoka700), { weight: '700' }),
    new FontFace('Luckiest Guy', b64(window.FONTS.lucky), { weight: '400' }),
  ];
  for (const f of faces) { await f.load(); document.fonts.add(f); }
  return true;
})();
