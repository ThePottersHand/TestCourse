// Drawing library for "Australia's Latest Export".
// Plain Canvas 2D, so the same code runs in the browser player and in the Node frame renderer.
import { DATA } from './data.js';

export const W = 1080, H = 1920, FPS = 30;
export let c = null;
export let makeCanvas = (w, h) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
export function setCtx(x) { c = x; }
export function setMakeCanvas(fn) { makeCanvas = fn; }

export const P = {
  ink: '#1B1A2E', gold: '#FFCD00', dgold: '#E8A800', green: '#00843D', dgreen: '#005F2C', red: '#E63946', dred: '#B5121B',
  blue: '#2456A6', sky: '#86D9F7', ocean: '#0A8FD1', sand: '#F6D88F', ochre: '#D9692B', dirt: '#C2502B',
  white: '#FFFFFF', cream: '#FFF6E0', pink: '#FF7AA8', purple: '#6D4AC7', skin: '#F7C9A0', cheek: '#F2877A',
  grey: '#3C4150', lgrey: '#D9DEE7', navy: '#1E2A5A', orange: '#FF8A1F', teal: '#16B8A6', lime: '#9BE15D', brown: '#8B5A2B',
  grass: '#5DBB46', dgrass: '#3E9A33', hoodie: '#4A4F5C',
};
export const FONT = { pop: 'Luckiest Guy', sign: 'Bowlby One', hand: 'Permanent Marker', ui: 'InterX', uib: 'InterXB', uik: 'InterXK' };
const EMOJI_FAM = '"Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji"';
// The Node renderer registers each Inter weight as its own family; browsers fall back to Google's "Inter" at that weight.
const WEIGHT = { InterX: 400, InterXB: 700, InterXK: 900 };
export const F = (size, fam = FONT.pop) => `${WEIGHT[fam] || 400} ${Math.round(size)}px "${fam}"${WEIGHT[fam] ? ', "Inter"' : ''}, ${EMOJI_FAM}, "CJKFallback", sans-serif`;

// ---------- maths ----------
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const prog = (a, b, v) => clamp((v - a) / (b - a));
export const TAU = Math.PI * 2;
export const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  elastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
};
// 0 before t0, springs to 1 with overshoot
export const popIn = (t, t0, d = 0.35) => (t < t0 ? 0 : ease.back(clamp((t - t0) / d)));
export const fadeIn = (t, t0, d = 0.25) => clamp((t - t0) / d);
export function rnd(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
export const wob = (t, f = 1, a = 1, ph = 0) => Math.sin(t * f * TAU + ph) * a;

// ---------- song data ----------
const BEATS = DATA.beats;
export function beatInfo(t) {
  let lo = 0, hi = BEATS.length - 1;
  if (t < BEATS[0]) return { i: -1, since: 99 };
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (BEATS[m] <= t) lo = m; else hi = m - 1; }
  return { i: lo, since: t - BEATS[lo] };
}
export const beat = (t, k = 7) => Math.exp(-beatInfo(t).since * k); // 1 on the beat, decays
export const beatIdx = (t) => beatInfo(t).i;
export const envAt = (t) => DATA.env[clamp(Math.floor(t * FPS), 0, DATA.env.length - 1)] || 0;
const SECS = {};
DATA.lyrics.forEach((l) => { (SECS[l.sec] = SECS[l.sec] || []).push(l); });
export const line = (sec, i) => SECS[sec][i];
export const LS = (sec, i) => SECS[sec][i].s;
export const LE = (sec, i) => SECS[sec][i].e;
export const WS = (sec, i, j) => { const w = SECS[sec][i].words; return w[j < 0 ? w.length + j : j][1]; };
const ALLWORDS = DATA.lyrics.flatMap((l) => l.words.map((w) => ({ s: w[1], e: w[2], sec: l.sec })));
export function singing(t) { // mouth openness 0..1 while a word is being sung
  for (const w of ALLWORDS) {
    if (t >= w.s && t < w.e + 0.04) {
      const k = 0.55 + 0.45 * Math.abs(Math.sin((t - w.s) * 13));
      return clamp((0.45 + envAt(t) * 0.7) * k, 0, 1);
    }
  }
  return 0;
}

// ---------- transforms & paths ----------
export function push(x = 0, y = 0, s = 1, r = 0) { c.save(); c.translate(x, y); if (r) c.rotate(r); if (s !== 1) c.scale(s, s); }
export function pop() { c.restore(); }
export function alpha(a) { c.globalAlpha *= a; }
export function rr(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
export function circ(x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); }
export function ell(x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); }
export function poly(pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }
export function fs(fill, stroke = P.ink, lw = 7) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke && lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
export function seg(x1, y1, x2, y2, col = P.ink, lw = 6) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); }
export function limb(pts, w, col) { // thick outlined limb through points
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.strokeStyle = P.ink; c.lineWidth = w + 13; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
}
export function fillAll(col) { c.fillStyle = col; c.fillRect(-60, -60, W + 120, H + 120); }
export function vgrad(top, bot, y0 = 0, y1 = H, x0 = -60, x1 = W + 60) {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, top); g.addColorStop(1, bot);
  c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
}

// ---------- text ----------
export function txt(s, x, y, o = {}) {
  const { size = 80, fam = FONT.pop, fill = P.white, stroke = null, sw = 0, align = 'center', base = 'middle', rot = 0, sc = 1, a = 1, shadow = null, sh = 0.09, maxW = 0 } = o;
  if (a <= 0 || sc <= 0) return;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sc !== 1) c.scale(sc, sc); c.globalAlpha *= a;
  c.font = F(size, fam); c.textAlign = align; c.textBaseline = base;
  if (maxW) { const w = c.measureText(s).width; if (w > maxW) c.scale(maxW / w, maxW / w); }
  c.lineJoin = 'round'; c.miterLimit = 2;
  if (shadow) {
    const d = size * sh; c.fillStyle = shadow;
    if (stroke && sw) { c.strokeStyle = shadow; c.lineWidth = sw; c.strokeText(s, d * 0.5, d); }
    c.fillText(s, d * 0.5, d);
  }
  if (stroke && sw) { c.strokeStyle = stroke; c.lineWidth = sw; c.strokeText(s, 0, 0); }
  c.fillStyle = fill; c.fillText(s, 0, 0);
  c.restore();
}
export function measure(s, size, fam = FONT.pop) { c.font = F(size, fam); return c.measureText(s).width; }
// big cartoon headline text
export function shout(s, x, y, size, o = {}) {
  txt(s, x, y, { size, fill: o.fill || P.gold, stroke: o.stroke || P.ink, sw: size * 0.2, shadow: o.shadow === undefined ? P.ink : o.shadow, sh: 0.11, rot: o.rot || 0, sc: o.sc === undefined ? 1 : o.sc, a: o.a === undefined ? 1 : o.a, maxW: o.maxW || 0, fam: o.fam || FONT.pop });
}
export function emo(ch, x, y, size, rot = 0, a = 1) {
  if (a <= 0 || size <= 0) return;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.globalAlpha *= a;
  c.font = `${Math.round(size)}px ${EMOJI_FAM}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000';
  c.fillText(ch, 0, size * 0.04); c.restore();
}

// ---------- effects ----------
export function sunburst(cx, cy, n, rot, c1, c2, R = 2600) {
  fillAll(c1); c.fillStyle = c2; c.beginPath();
  for (let i = 0; i < n; i++) {
    const a0 = rot + (i * TAU) / n, a1 = a0 + Math.PI / n;
    c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); c.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R); c.closePath();
  }
  c.fill();
}
export function dots(col, a = 0.12, gap = 46, r = 6, ox = 0, oy = 0) {
  c.save(); c.globalAlpha *= a; c.fillStyle = col; c.beginPath();
  for (let y = -gap + (oy % gap); y < H + gap; y += gap) for (let x = -gap + (ox % gap) + ((Math.floor((y - oy) / gap) & 1) ? gap / 2 : 0); x < W + gap; x += gap) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
  c.fill(); c.restore();
}
export function starburst(x, y, r1, r2, n, col, rot = 0, lw = 7) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, r = i % 2 ? r2 : r1; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  c.closePath(); fs(col, P.ink, lw);
}
export function confetti(t, t0, seed, n = 90, o = {}) {
  const { x = W / 2, y = H * 0.45, sp = 1, dur = 3.2, g = 1500, cols = [P.gold, P.green, P.red, P.ocean, P.pink, P.white], up = 1 } = o;
  const lt = t - t0; if (lt < 0 || lt > dur) return;
  for (let i = 0; i < n; i++) {
    const r1 = rnd(seed + i * 1.37), r2 = rnd(seed + i * 2.71), r3 = rnd(seed + i * 5.13);
    const ang = -Math.PI / 2 * up + (r1 - 0.5) * (up ? 2.6 : TAU), v = (500 + r2 * 1300) * sp;
    const px = x + Math.cos(ang) * v * lt, py = y + Math.sin(ang) * v * lt + 0.5 * g * lt * lt;
    c.save(); c.translate(px, py); c.rotate(lt * (4 + r3 * 10)); c.scale(1, Math.cos(lt * (6 + r3 * 8)));
    c.globalAlpha *= clamp((dur - lt) * 2); c.fillStyle = cols[i % cols.length]; c.fillRect(-11, -7, 22, 14); c.restore();
  }
}
export function speedLines(t, col = '#fff', a = 0.5, n = 26, dir = 1) {
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const y = rnd(i * 3.3) * H, len = 200 + rnd(i * 7.1) * 500, sp = 2600 + rnd(i * 1.9) * 2400;
    const x = ((t * sp + rnd(i) * 4000) % (W + len + 400)) - len - 200;
    c.lineWidth = 6 + rnd(i * 4.4) * 10; c.beginPath();
    const xx = dir > 0 ? x : W - x; c.moveTo(xx, y); c.lineTo(xx + len * dir, y); c.stroke();
  }
  c.restore();
}
export function stamp(label, x, y, t, t0, o = {}) {
  const { col = P.red, size = 100, rot = -0.16, fam = FONT.sign, bg = null } = o;
  const lt = t - t0; if (lt < 0) return;
  const k = lt < 0.12 ? lerp(2.8, 1, ease.in(lt / 0.12)) : 1 + Math.exp(-(lt - 0.12) * 18) * 0.06;
  push(x, y, k, rot); alpha(clamp(lt / 0.08));
  const tw = measure(label, size, fam), bw = tw + size * 0.7, bh = size * 1.32;
  if (bg) { rr(-bw / 2, -bh / 2, bw, bh, size * 0.18); c.fillStyle = bg; c.fill(); }
  rr(-bw / 2, -bh / 2, bw, bh, size * 0.18); c.lineWidth = size * 0.11; c.strokeStyle = col; c.stroke();
  rr(-bw / 2 + size * 0.15, -bh / 2 + size * 0.15, bw - size * 0.3, bh - size * 0.3, size * 0.1); c.lineWidth = size * 0.04; c.stroke();
  txt(label, 0, size * 0.07, { size, fam, fill: col });
  pop();
}
export function bubble(s, x, y, o = {}) { // speech bubble, tail toward (tx,ty)
  const { size = 56, fam = FONT.pop, tx = x - 60, ty = y + 120, fill = P.white, col = P.ink, sc = 1, maxW = 760 } = o;
  if (sc <= 0) return;
  push(x, y, sc);
  const lines = s.split('\n'); let w = 0; for (const l of lines) w = Math.max(w, measure(l, size, fam)); w = Math.min(w, maxW);
  const bw = w + size * 1.1, bh = lines.length * size * 1.15 + size * 0.8;
  c.beginPath(); c.moveTo(-bw * 0.12, bh / 2 - 6); c.lineTo((tx - x) / sc, (ty - y) / sc); c.lineTo(bw * 0.1, bh / 2 - 6); c.closePath(); fs(fill, P.ink, 7);
  rr(-bw / 2, -bh / 2, bw, bh, size * 0.5); fs(fill, P.ink, 7);
  c.beginPath(); c.moveTo(-bw * 0.12 + 5, bh / 2 - 4); c.lineTo(bw * 0.1 - 5, bh / 2 - 4); c.strokeStyle = fill; c.lineWidth = 9; c.stroke();
  lines.forEach((l, i) => txt(l, 0, (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.05, { size, fam, fill: col, maxW }));
  pop();
}

// ---------- props ----------
export function idCard(x, y, s = 1, rot = 0, col = '#fff') {
  push(x, y, s, rot);
  rr(-70, -46, 140, 92, 12); fs(col, P.ink, 5);
  rr(-60, -34, 44, 60, 6); fs('#9FD3F0', P.ink, 3);
  circ(-38, -12, 11); fs(P.skin, null); rr(-52, 4, 28, 20, 8); fs(P.blue, null);
  c.fillStyle = P.ink; c.fillRect(-6, -30, 62, 9); c.fillStyle = '#9aa'; c.fillRect(-6, -12, 50, 7); c.fillRect(-6, 2, 56, 7); c.fillRect(-6, 16, 40, 7);
  c.fillStyle = P.red; c.fillRect(-66, 34, 132, 6);
  pop();
}
export function doc(x, y, s = 1, rot = 0, label = 'PRIVATE', col = P.red) {
  push(x, y, s, rot);
  c.beginPath(); c.moveTo(-55, -72); c.lineTo(30, -72); c.lineTo(55, -47); c.lineTo(55, 72); c.lineTo(-55, 72); c.closePath(); fs('#fff', P.ink, 5);
  c.beginPath(); c.moveTo(30, -72); c.lineTo(30, -47); c.lineTo(55, -47); fs('#ddd', P.ink, 4);
  c.fillStyle = '#b9c0cc'; for (let i = 0; i < 5; i++) c.fillRect(-40, -40 + i * 16, i === 4 ? 40 : 78, 6);
  if (label) txt(label, 0, 46, { size: 22, fam: FONT.sign, fill: col, rot: -0.12 });
  pop();
}
export function folder(x, y, s = 1, rot = 0, label = 'DATA', col = '#F4B942') {
  push(x, y, s, rot);
  rr(-80, -62, 60, 30, 8); fs(col, P.ink, 5);
  rr(-80, -48, 160, 110, 10); fs(col, P.ink, 5);
  txt(label, 0, 8, { size: 30, fam: FONT.sign, fill: P.ink, maxW: 140 });
  pop();
}
// stream of data papers flying from (x0,y0) in direction ang
export function dataFountain(t, t0, seed, n, x0, y0, o = {}) {
  const { ang = -Math.PI / 2, spread = 0.9, sp = 1100, g = 900, life = 2.2, rate = 14, s = 0.9, kinds = 3 } = o;
  const lt = t - t0; if (lt < 0) return;
  for (let i = 0; i < n; i++) {
    const birth = i / rate; const age = lt - birth; if (age < 0 || age > life) continue;
    const r1 = rnd(seed + i * 1.1), r2 = rnd(seed + i * 2.3), r3 = rnd(seed + i * 3.7);
    const a = ang + (r1 - 0.5) * spread * 2, v = sp * (0.6 + r2 * 0.6);
    const x = x0 + Math.cos(a) * v * age + Math.sin(age * 5 + i) * 30, y = y0 + Math.sin(a) * v * age + 0.5 * g * age * age;
    const rot = (r3 - 0.5) * 2 + age * (r3 - 0.5) * 6, k = s * (0.7 + r2 * 0.5) * clamp(age * 6);
    const kind = Math.floor(r3 * kinds);
    if (kind === 0) idCard(x, y, k, rot); else if (kind === 1) doc(x, y, k * 0.9, rot, i % 2 ? 'PRIVATE' : 'DOB'); else folder(x, y, k * 0.8, rot, i % 3 ? 'DATA' : 'YOU');
  }
}

// ---------- characters ----------
// Our Aussie: bucket hat, zinc on the nose, singlet, stubbies and thongs. Feet at (0,0), ~700 units tall.
export function aussie(x, y, s, o = {}) {
  const {
    mood = 'happy', mouth = 0, armL = [0.35, 0.25], armR = [0.35, 0.25], legL = 0.06, legR = 0.06, lean = 0, look = [0, 0],
    flip = false, sweat = 0, blink = false, holdR = null, holdL = null, hat = P.gold, band = P.green, singlet = P.blue,
    shorts = '#C9A66B', thongs = '#1E88E5', skin = P.skin, hair = P.brown, squash = 1, santa = false, old = 0, tear = 0, hatOff = false, face = null,
  } = o;
  push(x, y, s, lean); if (flip) c.scale(-1, 1); if (squash !== 1) c.scale(1 + (1 - squash) * 0.6, squash);
  const hairCol = old > 0.5 ? '#D8D8D8' : hair;
  // mullet (behind head)
  c.beginPath(); c.moveTo(-112, -600); c.lineTo(-118, -470); c.quadraticCurveTo(-142, -412, -100, -396); c.lineTo(-60, -420); c.lineTo(60, -420);
  c.lineTo(100, -396); c.quadraticCurveTo(142, -412, 118, -470); c.lineTo(112, -600); c.closePath(); fs(hairCol, P.ink, 6);
  // legs + thongs
  const hipL = [-40, -150], hipR = [40, -150];
  const fL = [hipL[0] - Math.sin(legL) * 150, hipL[1] + Math.cos(legL) * 150], fR = [hipR[0] + Math.sin(legR) * 150, hipR[1] + Math.cos(legR) * 150];
  for (const [hp, f, d] of [[hipL, fL, -1], [hipR, fR, 1]]) {
    ell(f[0] + d * 12, f[1] + 2, 44, 11); fs(thongs, P.ink, 5);
    limb([hp, f], 38, skin);
    ell(f[0] + d * 14, f[1] - 6, 30, 14); fs(skin, P.ink, 5);
    seg(f[0] + d * 22, f[1] - 14, f[0] + d * 6, f[1] + 2, thongs, 6); seg(f[0] + d * 22, f[1] - 14, f[0] + d * 36, f[1] + 2, thongs, 6);
  }
  // shorts
  c.beginPath(); c.moveTo(-84, -238); c.lineTo(84, -238); c.lineTo(92, -128); c.lineTo(10, -128); c.lineTo(0, -168); c.lineTo(-10, -128); c.lineTo(-92, -128); c.closePath(); fs(shorts, P.ink, 7);
  seg(-80, -220, 80, -220, 'rgba(0,0,0,0.18)', 6);
  // torso
  rr(-84, -428, 168, 210, 46); fs(skin, P.ink, 7);
  c.beginPath(); c.moveTo(-62, -428); c.lineTo(-36, -428); c.quadraticCurveTo(0, -372, 36, -428); c.lineTo(62, -428); c.quadraticCurveTo(68, -362, 84, -336);
  c.lineTo(82, -224); c.quadraticCurveTo(0, -210, -82, -224); c.lineTo(-84, -336); c.quadraticCurveTo(-68, -362, -62, -428); c.closePath(); fs(singlet, P.ink, 7);
  if (santa) { // tinsel scarf
    for (let i = 0; i < 9; i++) { circ(-70 + i * 17.5, -425 + Math.sin(i * 1.3) * 6, 13); fs(i % 2 ? P.gold : P.red, null); }
  }
  // arms
  const arm = (sh, a, b, side, hold) => {
    const d1 = [side * Math.sin(a), Math.cos(a)], el = [sh[0] + d1[0] * 88, sh[1] + d1[1] * 88];
    const a2 = a + b, d2 = [side * Math.sin(a2), Math.cos(a2)], hd = [el[0] + d2[0] * 84, el[1] + d2[1] * 84];
    limb([sh, el, hd], 30, skin); circ(hd[0], hd[1], 25); fs(skin, P.ink, 6);
    if (hold) { c.save(); if (flip) { c.translate(hd[0], hd[1]); c.scale(-1, 1); c.translate(-hd[0], -hd[1]); } hold(hd[0], hd[1]); c.restore(); }
  };
  arm([-76, -402], armL[0], armL[1], -1, holdL);
  arm([76, -402], armR[0], armR[1], 1, holdR);
  // head
  rr(-30, -446, 60, 40, 10); fs(skin, P.ink, 6);
  circ(-116, -528, 24); fs(skin, P.ink, 6); circ(116, -528, 24); fs(skin, P.ink, 6);
  circ(0, -545, 118); fs(skin, P.ink, 7);
  if (old > 0) { // wrinkles + beard
    c.save(); c.globalAlpha *= old; c.beginPath(); c.moveTo(-90, -500); c.quadraticCurveTo(0, -380, 90, -500); c.quadraticCurveTo(100, -430, 0, -405); c.quadraticCurveTo(-100, -430, -90, -500); fs('#E6E6E6', P.ink, 5);
    seg(-40, -600, 40, -600, 'rgba(0,0,0,0.3)', 4); seg(-30, -612, 30, -612, 'rgba(0,0,0,0.3)', 4); c.restore();
  }
  if (face) face(); else {
    const ex = 42, ey = -538 + (look[1] || 0) * 0.3;
    const shock = mood === 'shock';
    const ry = shock ? 36 : 30, pr = shock ? 8 : 12;
    for (const sx of [-1, 1]) {
      const exx = sx * ex;
      if (blink) { c.beginPath(); c.moveTo(exx - 22, ey); c.quadraticCurveTo(exx, ey + 12, exx + 22, ey); fs(null, P.ink, 6); continue; }
      ell(exx, ey, 25, ry); fs('#fff', P.ink, 5);
      circ(exx + (look[0] || 0) * 9, ey + 4 + (look[1] || 0) * 8, pr); fs(P.ink, null);
      circ(exx + (look[0] || 0) * 9 + 4, ey - 1 + (look[1] || 0) * 8, pr * 0.35); fs('#fff', null);
      if (mood === 'annoyed' || mood === 'smug') { c.save(); ell(exx, ey, 25, ry); c.clip(); c.fillStyle = skin; c.fillRect(exx - 30, ey - 40, 60, 34); c.restore(); seg(exx - 24, ey - 6, exx + 24, ey - 6, P.ink, 5); }
    }
    // brows
    const bc = old > 0.5 ? '#ddd' : hairCol;
    const br = { happy: [-0.1, -582], sing: [-0.15, -584], shock: [-0.05, -598], annoyed: [0.32, -578], sad: [-0.38, -580], smug: [0.15, -580], love: [-0.2, -586] }[mood] || [-0.1, -582];
    for (const sx of [-1, 1]) { push(sx * 44, br[1]); c.rotate(sx * br[0]); rr(-26, -7, 52, 14, 7); fs(bc, null); pop(); }
    // cheeks
    c.save(); c.globalAlpha *= 0.55; circ(-74, -496, 20); fs(P.cheek, null); circ(74, -496, 20); fs(P.cheek, null); c.restore();
    // nose with zinc
    ell(0, -505, 20, 17); fs('#F4B48C', P.ink, 5);
    c.save(); ell(0, -505, 20, 17); c.clip(); c.fillStyle = '#F4FBFF'; c.fillRect(-22, -520, 44, 14); c.restore();
    c.beginPath(); c.moveTo(-22, -519); c.quadraticCurveTo(0, -525, 22, -519); c.lineTo(20, -506); c.quadraticCurveTo(0, -511, -20, -506); c.closePath(); fs('#F4FBFF', null);
    // mouth
    const my = -462;
    if (mouth > 0.04) {
      const mh = 10 + mouth * 44, mw = 30 + mouth * 14;
      ell(0, my + mh * 0.25, mw, mh * 0.6); fs('#6B1B22', P.ink, 6);
      c.save(); ell(0, my + mh * 0.25, mw, mh * 0.6); c.clip(); ell(0, my + mh * 0.7, mw * 0.7, mh * 0.35); fs('#F07A8A', null); c.fillStyle = '#fff'; c.fillRect(-mw * 0.6, my + mh * 0.25 - mh * 0.6, mw * 1.2, mh * 0.22); c.restore();
    } else if (mood === 'shock') { ell(0, my + 4, 18, 24); fs('#6B1B22', P.ink, 6); }
    else if (mood === 'annoyed') { seg(-26, my + 6, 26, my, P.ink, 7); }
    else if (mood === 'sad') { c.beginPath(); c.arc(0, my + 26, 30, -Math.PI * 0.85, -Math.PI * 0.15); fs(null, P.ink, 7); }
    else if (mood === 'smug') { c.beginPath(); c.moveTo(-28, my); c.quadraticCurveTo(10, my + 18, 34, my - 10); fs(null, P.ink, 7); }
    else { c.beginPath(); c.arc(0, my - 14, 36, Math.PI * 0.18, Math.PI * 0.82); fs(null, P.ink, 7); }
    if (tear > 0) { c.save(); c.globalAlpha *= tear; const ty = -515 + ((tear * 3) % 1) * 60; c.beginPath(); c.moveTo(62, ty - 18); c.quadraticCurveTo(76, ty + 4, 62, ty + 8); c.quadraticCurveTo(48, ty + 4, 62, ty - 18); fs('#7CC8F5', P.ink, 4); c.restore(); }
  }
  if (sweat > 0) { c.save(); c.globalAlpha *= sweat; const sy = -620 + ((sweat * 2.3) % 1) * 30; c.beginPath(); c.moveTo(112, sy - 26); c.quadraticCurveTo(132, sy + 6, 112, sy + 12); c.quadraticCurveTo(92, sy + 6, 112, sy - 26); fs('#8ED6FF', P.ink, 4); c.restore(); }
  // hat
  if (!hatOff) {
    if (santa) {
      c.beginPath(); c.moveTo(-112, -600); c.quadraticCurveTo(-40, -760, 60, -740); c.quadraticCurveTo(150, -720, 170, -630); c.lineTo(112, -600); c.closePath(); fs(P.red, P.ink, 7);
      circ(176, -620, 26); fs('#fff', P.ink, 6);
      rr(-128, -628, 256, 52, 26); fs('#fff', P.ink, 7);
    } else {
      c.beginPath(); c.moveTo(-100, -604); c.bezierCurveTo(-104, -700, -80, -712, 0, -714); c.bezierCurveTo(80, -712, 104, -700, 100, -604); c.closePath(); fs(hat, P.ink, 7);
      c.beginPath(); c.moveTo(-101, -636); c.lineTo(101, -636); c.lineTo(100, -606); c.lineTo(-100, -606); c.closePath(); fs(band, null);
      c.beginPath(); c.moveTo(-166, -584); c.quadraticCurveTo(0, -646, 166, -584); c.quadraticCurveTo(178, -560, 156, -556); c.quadraticCurveTo(0, -604, -156, -556); c.quadraticCurveTo(-178, -560, -166, -584); c.closePath(); fs(hat, P.ink, 7);
      seg(-60, -690, -30, -700, 'rgba(255,255,255,0.5)', 6);
    }
  }
  pop();
}
// pose presets
export const POSE = {
  idle: { armL: [0.3, 0.2], armR: [0.3, 0.2] },
  cheer: { armL: [2.35, 0.35], armR: [2.35, 0.35] },
  shrug: { armL: [1.2, -1.6], armR: [1.2, -1.6] },
  hips: { armL: [0.9, -2.0], armR: [0.9, -2.0] },
  point: { armL: [0.3, 0.2], armR: [1.7, 0.1] },
  headclutch: { armL: [2.6, 1.6], armR: [2.6, 1.6] },
  facepalm: { armL: [0.3, 0.2], armR: [2.2, 2.1] },
  cross: { armL: [1.0, 2.0], armR: [1.0, 2.0] },
};

// Bin chicken (Australian white ibis). Feet at (0,0), faces right, ~380 tall.
export function ibis(x, y, s, o = {}) {
  const { flip = false, hood = false, vest = false, walk = 0, peck = 0, open = 0, glasses = false, santa = false, wing = 0, tie = false, headphones = false, cap = null } = o;
  push(x, y, s); if (flip) c.scale(-1, 1);
  const sw = Math.sin(walk) * 0.45;
  // legs
  for (const [lx, ph] of [[-14, sw], [22, -sw]]) {
    const kx = lx + Math.sin(ph) * 30, ky = -78, fx = lx + Math.sin(ph) * 70, fy = 0;
    c.beginPath(); c.moveTo(lx, -150); c.lineTo(kx, ky); c.lineTo(fx, fy); c.strokeStyle = '#2B2B2B'; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
    seg(fx - 16, fy, fx + 22, fy, '#2B2B2B', 7);
  }
  // tail plumes
  for (let k = 0; k < 4; k++) { ell(-112 - k * 7, -205 + k * 13, 46, 15, 0.45 + k * 0.12); fs('#1E1E1E', null); }
  // body
  const bodyCol = hood ? P.hoodie : '#F3F0E8';
  ell(0, -215, 112, 72, -0.12); fs(bodyCol, P.ink, 6);
  c.save(); ell(0, -215, 112, 72, -0.12); c.clip();
  if (!hood) { c.fillStyle = 'rgba(150,120,80,0.18)'; circ(-30, -190, 14); c.fill(); circ(20, -170, 9); c.fill(); }
  if (vest) { c.fillStyle = '#FF8A1F'; c.fillRect(-60, -300, 110, 200); c.fillStyle = '#E8F0F0'; c.fillRect(-60, -200, 110, 14); c.fillRect(-60, -240, 110, 14); }
  if (hood) { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(-20, -300, 10, 200); txt('</>', 10, -190, { size: 34, fam: FONT.uik, fill: 'rgba(255,255,255,0.35)' }); }
  c.restore();
  if (tie) { poly([[52, -268], [66, -268], [70, -200], [59, -186], [48, -200]]); fs(P.red, P.ink, 3); }
  // wing
  c.save(); push(-10, -222, 1, -0.2 - wing * 1.2); c.beginPath(); c.ellipse(-20, 0, 78, 40, 0, 0, TAU); fs(hood ? '#5A606E' : '#FFFFFF', P.ink, 5);
  c.beginPath(); c.ellipse(-80, 10, 26, 14, 0.3, 0, TAU); fs('#1E1E1E', null); pop(); c.restore();
  // neck + head
  const hx = 96 + peck * 50, hy = -345 + peck * 140;
  c.beginPath(); c.moveTo(66, -250); c.quadraticCurveTo(112 + peck * 20, -290 + peck * 60, hx, hy); c.strokeStyle = '#161616'; c.lineWidth = 26; c.lineCap = 'round'; c.stroke();
  if (hood) { circ(hx - 12, hy - 4, 50); fs(P.hoodie, P.ink, 6); circ(hx + 2, hy, 35); fs('#25272E', null); }
  if (headphones) { c.beginPath(); c.arc(hx, hy, 40, Math.PI * 1.1, Math.PI * 1.9); fs(null, '#222', 9); ell(hx - 34, hy + 4, 12, 20); fs(P.red, P.ink, 4); }
  circ(hx, hy, 27); fs('#161616', null);
  if (santa) { c.beginPath(); c.moveTo(hx - 34, hy - 16); c.quadraticCurveTo(hx - 10, hy - 90, hx - 70, hy - 80); c.lineTo(hx + 30, hy - 18); c.closePath(); fs(P.red, P.ink, 5); circ(hx - 72, hy - 80, 13); fs('#fff', P.ink, 4); rr(hx - 40, hy - 30, 76, 20, 10); fs('#fff', P.ink, 4); }
  if (cap) { c.beginPath(); c.arc(hx - 2, hy - 8, 30, Math.PI, 0); fs(cap, P.ink, 5); rr(hx + 10, hy - 14, 46, 12, 6); fs(cap, P.ink, 4); }
  circ(hx + 10, hy - 7, 6.5); fs('#fff', null); circ(hx + 11.5, hy - 7, 3.2); fs('#111', null);
  if (glasses) { rr(hx - 4, hy - 16, 34, 16, 6); fs('#111', null); seg(hx - 4, hy - 10, hx - 22, hy - 12, '#111', 4); }
  // beak (opens when talking)
  const ba = peck * 0.9;
  push(hx + 18, hy - 4, 1, ba);
  c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(95, -18 - open * 20, 128, 80 - open * 30); c.quadraticCurveTo(84, 0, 0, 8); c.closePath(); fs('#1A1A1A', null);
  if (open > 0.05) { c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(70, 18 + open * 30, 100, 96); c.quadraticCurveTo(60, 20, 0, 12); c.closePath(); fs('#1A1A1A', null); }
  pop();
  pop();
}

// The corporate spokesperson. Origin = middle of the lectern top; draws body above it.
export function suit(x, y, s, o = {}) {
  const { talk = 0, sweat = 0, bow = 0, mood = 'calm', apron = false, look = 0, arm = 0 } = o;
  push(x, y, s);
  push(0, 0, 1, bow * 0.18); c.translate(0, bow * 40);
  // body
  c.beginPath(); c.moveTo(-150, 40); c.lineTo(-138, -170); c.quadraticCurveTo(-120, -235, -60, -245); c.lineTo(60, -245); c.quadraticCurveTo(120, -235, 138, -170); c.lineTo(150, 40); c.closePath(); fs(P.navy, P.ink, 7);
  poly([[-48, -245], [48, -245], [0, -120]]); fs('#fff', P.ink, 5);
  if (apron) { rr(-95, -190, 190, 240, 20); fs('#E9E3D6', P.ink, 6); txt('KISS THE', 0, -120, { size: 28, fam: FONT.sign, fill: P.red }); txt('DATA', 0, -82, { size: 34, fam: FONT.sign, fill: P.red }); }
  poly([[-12, -238], [12, -238], [18, -150], [0, -125], [-18, -150]]); fs(P.red, P.ink, 4);
  c.beginPath(); c.moveTo(-48, -245); c.lineTo(-20, -170); c.lineTo(-62, -200); c.closePath(); fs('#2C3A72', P.ink, 4);
  c.beginPath(); c.moveTo(48, -245); c.lineTo(20, -170); c.lineTo(62, -200); c.closePath(); fs('#2C3A72', P.ink, 4);
  // head
  rr(-26, -270, 52, 40, 8); fs(P.skin, P.ink, 5);
  ell(0, -350, 88, 98); fs('#F2C29B', P.ink, 7);
  circ(-88, -345, 18); fs('#F2C29B', P.ink, 5); circ(88, -345, 18); fs('#F2C29B', P.ink, 5);
  // slick hair
  c.beginPath(); c.moveTo(-90, -360); c.quadraticCurveTo(-92, -450, 0, -452); c.quadraticCurveTo(92, -450, 90, -365); c.quadraticCurveTo(60, -420, -10, -410); c.quadraticCurveTo(-60, -405, -90, -360); c.closePath(); fs('#3A3A44', P.ink, 6);
  seg(-20, -440, 30, -415, 'rgba(255,255,255,0.35)', 5);
  // glasses + eyes
  for (const sx of [-1, 1]) { rr(sx * 38 - 26, -372, 52, 38, 10); fs('rgba(255,255,255,0.6)', P.ink, 5); circ(sx * 38 + look * 8, -353, 7); fs(P.ink, null); }
  seg(-12, -356, 12, -356, P.ink, 5);
  const bro = mood === 'worried' ? 0.3 : mood === 'serious' ? -0.25 : 0;
  for (const sx of [-1, 1]) { push(sx * 38, -388, 1, -sx * bro); rr(-24, -5, 48, 10, 5); fs('#3A3A44', null); pop(); }
  // mouth
  if (talk > 0.05) { ell(0, -290, 22, 6 + talk * 16); fs('#6B1B22', P.ink, 5); }
  else if (mood === 'serious') seg(-24, -292, 24, -292, P.ink, 7);
  else { c.beginPath(); c.arc(0, -306, 26, Math.PI * 0.25, Math.PI * 0.75); fs(null, P.ink, 6); }
  if (sweat > 0) for (let i = 0; i < 2; i++) { const ph = ((sweat * 1.7 + i * 0.5) % 1); const sx2 = i ? -70 : 72, sy = -420 + ph * 80; c.save(); c.globalAlpha *= 1 - ph; c.beginPath(); c.moveTo(sx2, sy - 20); c.quadraticCurveTo(sx2 + 15, sy + 5, sx2, sy + 10); c.quadraticCurveTo(sx2 - 15, sy + 5, sx2, sy - 20); fs('#8ED6FF', P.ink, 4); c.restore(); }
  if (arm) { limb([[110, -200], [175, -150 - arm * 60], [200, -230 - arm * 120]], 34, P.navy); circ(200, -230 - arm * 120, 24); fs('#F2C29B', P.ink, 6); }
  pop();
  pop();
}

export function lectern(x, y, s = 1, label = 'SPOKESPERSON') {
  push(x, y, s);
  seg(-40, -10, -70, -110, '#333', 7); seg(40, -10, 70, -110, '#333', 7);
  ell(-72, -118, 14, 22, -0.3); fs('#222', null); ell(72, -118, 14, 22, 0.3); fs('#222', null);
  poly([[-200, 0], [200, 0], [170, 420], [-170, 420]]); fs('#2A3F7A', P.ink, 8);
  rr(-210, -18, 420, 32, 10); fs('#38529A', P.ink, 7);
  rr(-140, 70, 280, 70, 12); fs('#fff', P.ink, 5);
  txt(label, 0, 106, { size: 32, fam: FONT.uik, fill: P.navy, maxW: 250 });
  circ(0, 240, 52); fs('#38529A', '#9FB4E8', 6); txt('🔒', 0, 240, { size: 50 });
  pop();
}

export function laptop(x, y, s = 1, screen = null, glow = '#5CFF8F') {
  push(x, y, s);
  poly([[-150, 0], [150, 0], [180, 26], [-180, 26]]); fs('#A9B0BD', P.ink, 6);
  rr(-140, -200, 280, 196, 14); fs('#2A2D35', P.ink, 6);
  rr(-124, -186, 248, 168, 6); fs('#0D1B14', null);
  if (screen) { c.save(); rr(-124, -186, 248, 168, 6); c.clip(); screen(); c.restore(); }
  else { c.fillStyle = glow; for (let i = 0; i < 6; i++) c.fillRect(-108, -170 + i * 24, 60 + rnd(i * 9.1) * 150, 10); }
  circ(0, -100, 14); fs('rgba(255,255,255,0.15)', null);
  pop();
}

export function trolley(x, y, s = 1, items = []) {
  push(x, y, s);
  for (const wx of [-120, 110]) { circ(wx, -22, 22); fs('#333', P.ink, 5); circ(wx, -22, 8); fs('#aaa', null); }
  seg(-140, -50, 140, -50, '#8C94A3', 12);
  // items sit inside basket (behind front grid)
  for (const it of items) it();
  poly([[-170, -270], [180, -270], [150, -70], [-140, -70]]);
  c.fillStyle = 'rgba(190,200,215,0.25)'; c.fill(); c.lineWidth = 9; c.strokeStyle = '#8C94A3'; c.lineJoin = 'round'; c.stroke();
  c.lineWidth = 4; c.beginPath();
  for (let i = 1; i < 8; i++) { const tt = i / 8; c.moveTo(lerp(-170, 180, tt), -270); c.lineTo(lerp(-140, 150, tt), -70); }
  for (let i = 1; i < 4; i++) { const tt = i / 4; c.moveTo(lerp(-170, -140, tt), lerp(-270, -70, tt)); c.lineTo(lerp(180, 150, tt), lerp(-270, -70, tt)); }
  c.stroke();
  seg(-170, -270, -230, -300, '#8C94A3', 12); rr(-262, -318, 60, 30, 12); fs(P.red, P.ink, 5);
  pop();
}

export function house(x, y, s = 1, o = {}) {
  const { door = 0, wall = '#E9C79A', roof = '#B8432F', person = null } = o;
  push(x, y, s);
  rr(-300, -330, 600, 330, 8); fs(wall, P.ink, 7);
  c.save(); rr(-300, -330, 600, 330, 8); c.clip(); c.strokeStyle = 'rgba(150,80,40,0.18)'; c.lineWidth = 3;
  for (let yy = -320; yy < 0; yy += 26) { c.beginPath(); c.moveTo(-300, yy); c.lineTo(300, yy); c.stroke(); } c.restore();
  poly([[-350, -320], [0, -540], [350, -320]]); fs(roof, P.ink, 8);
  c.save(); poly([[-350, -320], [0, -540], [350, -320]]); c.clip(); c.strokeStyle = 'rgba(0,0,0,0.15)'; c.lineWidth = 4; for (let yy = -520; yy < -320; yy += 30) { c.beginPath(); c.moveTo(-400, yy); c.lineTo(400, yy); c.stroke(); } c.restore();
  for (const wx of [-200, 200]) { rr(wx - 75, -250, 150, 120, 8); fs('#9FDDF7', P.ink, 6); seg(wx, -250, wx, -130, P.ink, 5); seg(wx - 75, -190, wx + 75, -190, P.ink, 5); }
  rr(-70, -250, 140, 250, 8); fs('#3B2A20', P.ink, 6);
  if (person) person();
  if (door > 0) { // door swung open (draw as narrow panel)
    poly([[70, -250], [70 + 40 * door, -262], [70 + 40 * door, 10], [70, 0]]); fs('#7A4E2E', P.ink, 5);
  } else { rr(-70, -250, 140, 250, 8); fs('#7A4E2E', P.ink, 6); circ(45, -120, 9); fs(P.gold, P.ink, 3); }
  pop();
}

export function van(x, y, s = 1, o = {}) {
  const { doors = 0, wheel = 0, col = P.red, label = 'POST' } = o;
  push(x, y, s);
  rr(-330, -330, 470, 290, 26); fs(col, P.ink, 8);
  c.beginPath(); c.moveTo(140, -300); c.lineTo(250, -300); c.quadraticCurveTo(320, -290, 340, -170); c.lineTo(340, -40); c.lineTo(140, -40); c.closePath(); fs(col, P.ink, 8);
  c.beginPath(); c.moveTo(160, -280); c.lineTo(240, -280); c.quadraticCurveTo(290, -270, 305, -180); c.lineTo(160, -180); c.closePath(); fs('#A8E4FA', P.ink, 6);
  rr(-300, -150, 420, 24, 8); fs('#fff', null);
  txt(label, -95, -235, { size: 86, fam: FONT.sign, fill: '#fff' });
  rr(310, -110, 40, 30, 8); fs(P.gold, P.ink, 5);
  for (const wx of [-210, 230]) { push(wx, -40, 1, wheel); circ(0, 0, 58); fs('#222', P.ink, 6); circ(0, 0, 24); fs('#bbb', P.ink, 4); seg(-20, 0, 20, 0, '#666', 5); pop(); }
  if (doors > 0) { poly([[-330, -320], [-330 - 120 * doors, -340], [-330 - 120 * doors, -30], [-330, -50]]); fs('#C92A35', P.ink, 6); }
  pop();
}

export function passport(x, y, s = 1, o = {}) {
  const { shades = false, mouth = 'smile', wave = 0, legs = true, hat = false } = o;
  push(x, y, s);
  if (legs) { limb([[-30, 140], [-40, 230]], 18, P.navy); limb([[30, 140], [44, 230]], 18, P.navy); }
  limb([[-100, 20], [-170, -30 - wave * 60]], 18, P.navy); limb([[100, 20], [170, -40 + wave * 40]], 18, P.navy);
  circ(-170, -30 - wave * 60, 18); fs('#fff', P.ink, 5); circ(170, -40 + wave * 40, 18); fs('#fff', P.ink, 5);
  rr(-110, -150, 220, 300, 18); fs('#1F2D6B', P.ink, 8);
  rr(-96, -136, 192, 272, 12); fs(null, P.gold, 3);
  txt('PASSPORT', 0, 110, { size: 32, fam: FONT.sign, fill: P.gold });
  circ(0, 52, 26); fs(null, P.gold, 4); txt('★', 0, 54, { size: 30, fam: FONT.uik, fill: P.gold });
  // face
  if (shades) { rr(-72, -70, 62, 36, 12); fs('#111', P.ink, 4); rr(10, -70, 62, 36, 12); fs('#111', P.ink, 4); seg(-10, -56, 10, -56, '#111', 6); }
  else { ell(-38, -52, 18, 22); fs('#fff', P.ink, 4); ell(38, -52, 18, 22); fs('#fff', P.ink, 4); circ(-36, -48, 8); fs(P.ink, null); circ(40, -48, 8); fs(P.ink, null); }
  if (mouth === 'smile') { c.beginPath(); c.arc(0, -16, 26, 0.2, Math.PI - 0.2); fs(null, '#fff', 6); }
  else { ell(0, -6, 18, 14); fs('#6B1B22', '#fff', 4); }
  if (hat) { ell(0, -150, 150, 30); fs('#F2D16B', P.ink, 6); c.beginPath(); c.arc(0, -158, 70, Math.PI, 0); fs('#F2D16B', P.ink, 6); rr(-70, -175, 140, 16, 4); fs(P.red, null); }
  pop();
}

export function palm(x, y, s = 1, sway = 0) {
  push(x, y, s);
  c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(30, -250, 10 + sway * 20, -480); c.lineTo(40 + sway * 20, -480); c.quadraticCurveTo(60, -250, 25, 0); c.closePath(); fs('#A0703C', P.ink, 6);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55 + sway * 0.1;
    push(25 + sway * 20, -480, 1, a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(110, -50, 220, 30); c.quadraticCurveTo(110, -5, 0, 0); fs(P.grass, P.ink, 5); pop();
  }
  circ(10 + sway * 20, -470, 16); fs('#6B4A2A', P.ink, 4); circ(44 + sway * 20, -466, 16); fs('#6B4A2A', P.ink, 4);
  pop();
}
export function gumTree(x, y, s = 1) {
  push(x, y, s);
  c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-10, -200, -60, -380); c.lineTo(-30, -390); c.quadraticCurveTo(10, -260, 20, -300); c.quadraticCurveTo(40, -380, 70, -420); c.lineTo(90, -405); c.quadraticCurveTo(40, -300, 30, 0); c.closePath(); fs('#EDE6D6', P.ink, 6);
  for (const [bx, by, r] of [[-80, -420, 90], [60, -460, 100], [-10, -520, 90], [130, -400, 70], [-150, -380, 60]]) { circ(bx, by, r); fs('#7BA05B', P.ink, 6); }
  for (const [bx, by, r] of [[-60, -440, 40], [70, -480, 45], [0, -540, 35]]) { circ(bx, by, r); fs('#93B872', null); }
  pop();
}
export function hillsHoist(x, y, s = 1, rot = 0) {
  push(x, y, s);
  seg(0, 0, 0, -320, '#8D96A3', 12);
  c.save(); c.translate(0, -320); c.scale(1, 0.28);
  for (let i = 0; i < 4; i++) { const a = rot + (i * Math.PI) / 2; seg(0, 0, Math.cos(a) * 220, Math.sin(a) * 220, '#8D96A3', 10); }
  for (const r of [80, 140, 200]) { circ(0, 0, r); fs(null, '#C8CED8', 4); }
  c.restore();
  // a couple of towels
  for (let i = 0; i < 3; i++) { const a = rot + i * 2.1; const tx = Math.cos(a) * 160, ty = -320 + Math.sin(a) * 160 * 0.28; if (Math.sin(a) > -0.2) { rr(tx - 30, ty, 60, 80, 6); fs([P.red, P.gold, P.ocean][i], P.ink, 4); } }
  pop();
}
export function kangaroo(x, y, s = 1, o = {}) { emo('🦘', x, y, 200 * s, 0, o.a === undefined ? 1 : o.a); }
export function kangarooSign(x, y, s = 1, rot = 0) {
  push(x, y, s, rot);
  rr(-10, 0, 20, 260, 6); fs('#8D96A3', P.ink, 5);
  push(0, -10, 1, Math.PI / 4); rr(-110, -110, 220, 220, 22); fs(P.gold, P.ink, 9); rr(-96, -96, 192, 192, 16); fs(null, P.ink, 5); pop();
  emo('🦘', 0, -10, 140);
  pop();
}
export function tpRoll(x, y, s = 1, o = {}) {
  const { face = 'scared', unroll = 0, shake = 0 } = o;
  push(x + shake, y, s);
  if (unroll > 0) { c.beginPath(); c.moveTo(80, 120); c.quadraticCurveTo(150, 200, 120 + unroll * 60, 120 + unroll * 400); c.lineTo(10 + unroll * 60, 120 + unroll * 400); c.quadraticCurveTo(60, 200, -20, 150); c.closePath(); fs('#fff', P.ink, 5); }
  rr(-110, -150, 220, 300, 30); fs('#fff', P.ink, 7);
  ell(0, -150, 110, 34); fs('#F2F2F2', P.ink, 7); ell(0, -150, 36, 12); fs('#C9A26B', P.ink, 5);
  for (let i = 0; i < 4; i++) seg(-100, -60 + i * 50, 100, -60 + i * 50, 'rgba(0,0,0,0.07)', 3);
  if (face === 'scared') {
    ell(-38, -30, 22, 28); fs('#fff', P.ink, 5); ell(38, -30, 22, 28); fs('#fff', P.ink, 5); circ(-36, -24, 7); fs(P.ink, null); circ(40, -24, 7); fs(P.ink, null);
    c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-36 + i * 9, 40 + (i % 2 ? -8 : 8)); fs(null, P.ink, 5);
  } else { circ(-36, -24, 8); fs(P.ink, null); circ(40, -24, 8); fs(P.ink, null); c.beginPath(); c.arc(0, 20, 28, 0.2, Math.PI - 0.2); fs(null, P.ink, 6); }
  pop();
}
export function sun(x, y, r, t) {
  c.save(); c.globalAlpha *= 0.35; starburst(x, y, r * 1.55, r * 1.2, 14, P.gold, t * 0.3, 0); c.restore();
  circ(x, y, r); fs('#FFE15A', P.ink, 7);
}
export function cloud(x, y, s = 1) {
  push(x, y, s); c.beginPath(); c.arc(-60, 0, 50, Math.PI * 0.5, Math.PI * 1.5); c.arc(0, -40, 65, Math.PI, 0); c.arc(70, 0, 50, Math.PI * 1.5, Math.PI * 0.5); c.closePath(); fs('#fff', P.ink, 6); pop();
}
export function waves(y, t, col = '#0A8FD1', col2 = '#36B3EC', amp = 16) {
  c.fillStyle = col; c.beginPath(); c.moveTo(-60, H + 60);
  for (let x = -60; x <= W + 60; x += 20) c.lineTo(x, y + Math.sin(x * 0.02 + t * 3) * amp);
  c.lineTo(W + 60, H + 60); c.closePath(); c.fill();
  c.strokeStyle = col2; c.lineWidth = 8; c.beginPath();
  for (let x = -60; x <= W + 60; x += 20) c.lineTo(x, y + 30 + Math.sin(x * 0.025 - t * 2.4) * amp * 0.7);
  c.stroke();
}

// ---------- maps ----------
const AUS = [[113.7, -22.0], [114.2, -26.3], [114.9, -29.0], [115.7, -31.9], [115.0, -33.6], [115.1, -34.4], [117.9, -35.1], [121.9, -33.9], [124.0, -32.9], [126.0, -32.3], [129.0, -31.7], [131.2, -31.5], [134.2, -32.9], [135.9, -34.8], [137.7, -32.8], [137.9, -34.0], [137.0, -35.3], [138.5, -34.9], [138.1, -35.7], [139.6, -36.2], [140.8, -38.0], [143.5, -38.8], [144.9, -38.1], [146.3, -39.1], [147.6, -38.0], [149.9, -37.5], [150.2, -35.7], [151.2, -33.9], [152.5, -32.4], [153.6, -28.6], [153.1, -27.3], [153.0, -25.2], [151.3, -23.9], [149.2, -21.1], [146.8, -19.3], [145.8, -16.9], [145.3, -14.9], [143.5, -14.0], [142.5, -10.7], [141.6, -12.6], [141.5, -15.5], [140.8, -17.5], [139.3, -17.4], [137.7, -16.2], [135.6, -14.8], [136.8, -12.2], [135.8, -12.0], [132.6, -11.3], [131.0, -12.4], [130.0, -13.4], [129.4, -14.9], [128.1, -15.0], [126.8, -13.9], [125.0, -14.6], [124.0, -16.4], [122.2, -17.9], [121.0, -19.5], [118.6, -20.3], [116.7, -20.6], [114.6, -21.8]];
const TAS = [[144.6, -40.7], [148.3, -40.9], [148.3, -42.2], [147.3, -43.5], [146.0, -43.6], [145.2, -42.2]];
const ASIA = [
  [[95.3, 5.6], [98.0, 4.0], [100.3, 2.0], [103.8, -1.0], [106.0, -3.0], [105.8, -5.8], [104.5, -5.9], [102.3, -4.0], [100.5, -1.5], [98.7, 1.7], [96.0, 4.0]],
  [[105.2, -6.8], [106.8, -6.0], [108.5, -6.6], [110.5, -6.9], [112.6, -6.9], [114.5, -7.7], [114.4, -8.7], [111.0, -8.2], [108.0, -7.8], [106.0, -7.3]],
  [[109.0, 1.5], [109.6, -1.0], [110.3, -2.9], [114.5, -3.8], [116.5, -2.0], [117.6, 0.8], [118.9, 4.5], [117.0, 7.0], [115.0, 5.0], [113.0, 3.2], [111.0, 1.8]],
  [[131.0, -1.2], [134.0, -0.8], [138.0, -1.6], [141.0, -2.6], [144.5, -3.8], [147.5, -6.0], [150.5, -10.6], [147.5, -10.0], [146.0, -8.0], [143.5, -9.0], [141.0, -9.2], [138.5, -8.4], [137.5, -5.2], [135.0, -4.5], [133.0, -4.0], [132.0, -2.8]],
  [[99.9, 6.4], [100.3, 6.5], [101.5, 5.5], [102.5, 4.5], [103.5, 2.5], [104.2, 1.4], [103.5, 1.3], [102.0, 2.2], [101.0, 3.0], [100.4, 4.5]],
  [[119.5, 0.8], [120.8, 1.3], [124.8, 1.5], [121.5, -0.9], [123.3, -1.0], [122.0, -4.7], [121.2, -2.5], [120.4, -5.5], [119.4, -3.5], [119.7, -0.8]],
  [[115.9, -8.8], [119.0, -8.6], [122.5, -8.3], [124.8, -8.9], [125.0, -9.8], [123.5, -10.3], [120.0, -9.4], [116.5, -9.0]],
];
export function proj(lon, lat, m) { return [m.x + (lon - m.lon) * m.k, m.y - (lat - m.lat) * m.k]; }
export function ausMap(m, o = {}) {
  const { fill = P.green, stroke = P.ink, lw = 8, asia = false, asiaFill = '#7FA987', shadow = true } = o;
  const drawPoly = (pts, f, l) => { c.beginPath(); pts.forEach(([lo, la], i) => { const [x, y] = proj(lo, la, m); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); fs(f, stroke, l); };
  if (asia) for (const p of ASIA) drawPoly(p, asiaFill, lw * 0.6);
  if (shadow) { c.save(); c.translate(10, 14); c.globalAlpha *= 0.25; drawPoly(AUS, '#000', 0); drawPoly(TAS, '#000', 0); c.restore(); }
  drawPoly(AUS, fill, lw); drawPoly(TAS, fill, lw);
}
export const CITIES = { Perth: [115.86, -31.95], Darwin: [130.84, -12.46], Brisbane: [153.03, -27.47], Sydney: [151.21, -33.87], Melbourne: [144.96, -37.81], Adelaide: [138.6, -34.93], Hobart: [147.33, -42.88], Cairns: [145.77, -16.92], Alice: [133.88, -23.7], Broome: [122.24, -17.96], Canberra: [149.13, -35.28], Townsville: [146.8, -19.26], Kalgoorlie: [121.47, -30.75], Newman: [119.73, -23.36], 'Wagga': [147.37, -35.12], 'Coober Pedy': [134.75, -29.01] };
export function pin(x, y, s = 1, col = P.red) {
  push(x, y, s); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-30, -40, -40, -60, -40, -80); c.arc(0, -80, 40, Math.PI, 0); c.bezierCurveTo(40, -60, 30, -40, 0, 0); c.closePath(); fs(col, P.ink, 6); circ(0, -80, 15); fs('#fff', P.ink, 4); pop();
}

// sprite cache (for crowds of clones)
const SPR = {};
export function sprite(key, w, h, draw) {
  if (!SPR[key]) {
    const cv = makeCanvas(w, h); const old = c; c = cv.getContext('2d'); draw(); c = old; SPR[key] = cv;
  }
  return SPR[key];
}
export function drawSprite(sp, x, y, s = 1, rot = 0, a = 1, ax = 0.5, ay = 1) {
  if (a <= 0 || s <= 0) return;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.globalAlpha *= a; c.drawImage(sp, -sp.width * ax * s, -sp.height * ay * s, sp.width * s, sp.height * s); c.restore();
}
export function cloneSprite(variant = 0) {
  return sprite('clone' + variant, 220, 330, () => {
    const hats = [P.gold, P.green, '#FF7AA8', P.ocean, '#F28C28', '#9B5DE5'];
    const singlets = [P.blue, P.red, '#2E9E4F', '#222', '#F28C28', P.purple];
    aussie(110, 322, 0.42, { mood: variant % 3 === 0 ? 'happy' : variant % 3 === 1 ? 'shock' : 'sing', mouth: variant % 3 === 2 ? 0.6 : 0, hat: hats[variant % 6], singlet: singlets[(variant * 5) % 6], armL: variant % 2 ? [2.6, 0.3] : [0.4, 0.2], armR: [2.5, 0.5] });
  });
}
