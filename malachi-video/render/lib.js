'use strict';
// ---------------------------------------------------------------------------
// Shared helpers and cartoon drawing primitives. Everything draws on the global
// context `c` in local coordinates; callers position things with withT().
// ---------------------------------------------------------------------------
const W = 1920, H = 1080, CX = 960, GROUND = 735;
const cv = document.getElementById('cv');
const c = cv.getContext('2d');
const OUT = '#2a2346';
const FL = '"Fredoka"', FT = '"Luckiest Guy"';
const TAU = Math.PI * 2;

// ---------- math ----------
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a), 0, 1);
const easeIO = t => { t = clamp(t, 0, 1); return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
const easeOut = t => { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
const easeIn = t => { t = clamp(t, 0, 1); return t * t * t; };
const back = t => { t = clamp(t, 0, 1); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const elastic = t => { t = clamp(t, 0, 1); if (t === 0 || t === 1) return t; return Math.pow(2, -9 * t) * Math.sin((t * 9 - 0.75) * TAU / 3) + 1; };
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// pop-in scale: 0 before d, overshoots to ~1.1, settles at 1
const pop = (lt, d = 0, dur = 0.45) => back((lt - d) / dur);
// in/out window: 0..1 fading in at a, out at b
const win = (lt, a, b, f = 0.25) => Math.min(inv(a, a + f, lt), 1 - inv(b - f, b, lt));

// ---------- colour ----------
function hexRGB(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function rgbCss(a, al = 1) { return `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${al})`; }
function mixRGB(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function mixHex(a, b, t) { return rgbCss(mixRGB(hexRGB(a), hexRGB(b), t)); }
function shade(hex, amt) { const a = hexRGB(hex); return rgbCss(amt < 0 ? mixRGB(a, [0, 0, 0], -amt) : mixRGB(a, [255, 255, 255], amt)); }

const SKIN = ['#f6d1ad', '#e2a877', '#b9774a', '#8a5432'];
const SHIRT = ['#ff5964', '#3ab0ff', '#ffc93c', '#7bd389', '#b68cff', '#ff8c42', '#ff7eb6', '#2ec4b6'];
const HAIR = ['#3b2a20', '#6b3e1f', '#1e1a1a', '#c98a3a', '#2b1d14'];
const RAINBOW = ['#ff5964', '#ff9f43', '#ffd23f', '#7bd389', '#3ab0ff', '#8e5cf7'];

// ---------- transforms ----------
function withT(x, y, s, rot, fn, alpha) {
  if (s <= 0.001) return;
  c.save(); c.translate(x, y);
  if (rot) c.rotate(rot);
  if (s !== 1) c.scale(s, s);
  if (alpha !== undefined) c.globalAlpha *= clamp(alpha, 0, 1);
  fn(); c.restore();
}
function sf(fill, lw = 6, stroke = OUT) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function circ(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
function ell(x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); }
function groundShadow(w, y = 0, a = 0.2) { c.fillStyle = `rgba(42,35,70,${a})`; ell(0, y, w, w * 0.15); c.fill(); }

// ---------- text ----------
function font(size, f = FT, weight = '') { c.font = `${weight} ${size}px ${f}`; }
function otext(str, x, y, size, fill, o = {}) {
  const f = o.font || FT, weight = o.weight || (f === FL ? '700' : '');
  font(size, f, weight);
  c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle';
  c.lineJoin = 'round'; c.miterLimit = 2;
  const lw = o.lw !== undefined ? o.lw : size * 0.16;
  if (o.shadow !== false && lw > 0) {
    c.lineWidth = lw; c.strokeStyle = 'rgba(42,35,70,.35)';
    c.strokeText(str, x, y + size * 0.07);
  }
  if (lw > 0) { c.lineWidth = lw; c.strokeStyle = o.stroke || OUT; c.strokeText(str, x, y); }
  c.fillStyle = fill; c.fillText(str, x, y);
}
function textW(str, size, f = FT, weight = '') { font(size, f, weight || (f === FL ? '700' : '')); return c.measureText(str).width; }

// pill label: rounded rect with text
function pill(str, x, y, size, bg, fg = '#fff', o = {}) {
  const f = o.font || FL;
  const w = textW(str, size, f) + size * 1.2, h = size * 1.55;
  rr(x - w / 2, y - h / 2, w, h, h / 2); sf(bg, o.lw ?? 5);
  otext(str, x, y + size * 0.04, size, fg, { font: f, lw: 0, shadow: false });
  return w;
}
// ribbon banner with folded ends
function ribbon(str, x, y, size, bg, fg = '#fff') {
  const tw = textW(str, size, FT), w = tw + size * 1.4, h = size * 1.5;
  const tail = size * 0.9;
  for (const sd of [-1, 1]) {
    c.beginPath();
    const ex = x + sd * (w / 2 + tail * 0.6), ix = x + sd * (w / 2 - tail * 0.5);
    c.moveTo(ix, y - h / 2 + 14); c.lineTo(ex, y - h / 2 + 14); c.lineTo(ex - sd * tail * 0.45, y + 14); c.lineTo(ex, y + h / 2 + 14); c.lineTo(ix, y + h / 2 + 14); c.closePath();
    sf(shade(bg, -0.25), 5);
  }
  rr(x - w / 2, y - h / 2, w, h, 12); sf(bg, 6);
  otext(str, x, y + size * 0.06, size, fg, { lw: size * 0.12, shadow: false });
}

// ---------- shapes ----------
function heartPath(s) {
  c.beginPath();
  c.moveTo(0, s * 0.95);
  c.bezierCurveTo(-s * 1.7, -s * 0.05, -s * 0.95, -s * 1.35, 0, -s * 0.5);
  c.bezierCurveTo(s * 0.95, -s * 1.35, s * 1.7, -s * 0.05, 0, s * 0.95);
  c.closePath();
}
function heart(s, fill = '#ff4d6d', lw = 6, shine = true) {
  heartPath(s); sf(fill, lw);
  if (shine) { c.fillStyle = 'rgba(255,255,255,.55)'; ell(-s * 0.55, -s * 0.45, s * 0.22, s * 0.13, -0.7); c.fill(); }
}
function starPath(r1, r2, n = 5, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n;
    i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
}
function star(r, fill = '#ffd23f', lw = 5) { starPath(r, r * 0.48); sf(fill, lw); }
function sparkle(r, fill = '#fff') {
  c.beginPath();
  c.moveTo(0, -r); c.quadraticCurveTo(0, 0, r, 0); c.quadraticCurveTo(0, 0, 0, r);
  c.quadraticCurveTo(0, 0, -r, 0); c.quadraticCurveTo(0, 0, 0, -r); c.closePath();
  c.fillStyle = fill; c.fill();
}
// spiky shout bubble
function burst(r, fill = '#fff', n = 14, lw = 7) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const rr2 = i % 2 ? r * 0.78 : r * (1.05 + 0.08 * rnd(i + n)), a = i * Math.PI / n;
    const x = Math.cos(a) * rr2 * 1.35, y = Math.sin(a) * rr2 * 0.85;
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath(); sf(fill, lw);
}
// union of circles with an outline only on the outside
function blob(circles, fill, lw = 6) {
  c.lineWidth = lw * 2; c.strokeStyle = OUT;
  for (const [x, y, r] of circles) { circ(x, y, r); c.stroke(); }
  c.fillStyle = fill;
  for (const [x, y, r] of circles) { circ(x, y, r); c.fill(); }
}
function cloud(s = 1, fill = '#ffffff', lw = 5) {
  withT(0, 0, s, 0, () => blob([[-70, 10, 45], [-25, -20, 60], [35, -12, 52], [80, 14, 40], [0, 22, 50]], fill, lw));
}
function check(s = 1, col = '#fff', lw = 22) {
  c.beginPath(); c.moveTo(-40 * s, 0); c.lineTo(-12 * s, 28 * s); c.lineTo(42 * s, -30 * s);
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = lw * s + 10; c.strokeStyle = OUT; c.stroke();
  c.lineWidth = lw * s; c.strokeStyle = col; c.stroke();
}
function cross(s = 1, col = '#ff4d4d', lw = 24) {
  c.lineCap = 'round';
  for (const pass of [[lw * s + 10, OUT], [lw * s, col]]) {
    c.lineWidth = pass[0]; c.strokeStyle = pass[1];
    c.beginPath(); c.moveTo(-40 * s, -40 * s); c.lineTo(40 * s, 40 * s); c.moveTo(40 * s, -40 * s); c.lineTo(-40 * s, 40 * s); c.stroke();
  }
}
function checkBadge(r, bg = '#2ecc71') { circ(0, 0, r); sf(bg, 6); check(r / 60, '#fff', 20); }
// thick curved arrow along a quadratic curve
function curvedArrow(x0, y0, cx, cy, x1, y1, col = '#ffd23f', w = 26, prog = 1) {
  if (prog <= 0.01) return;
  const pts = [];
  const N = 30;
  for (let i = 0; i <= N * prog; i++) {
    const t = i / N, u = 1 - t;
    pts.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]);
  }
  if (pts.length < 2) return;
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [lw, col2] of [[w + 12, OUT], [w, col]]) {
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.lineWidth = lw; c.strokeStyle = col2; c.stroke();
  }
  const [ax, ay] = pts[pts.length - 1], [bx, by] = pts[pts.length - 2];
  const a = Math.atan2(ay - by, ax - bx);
  withT(ax, ay, 1, a, () => {
    c.beginPath(); c.moveTo(w * 1.5, 0); c.lineTo(-w * 0.6, -w * 1.25); c.lineTo(-w * 0.6, w * 1.25); c.closePath(); sf(col, 6);
  });
}

// ---------- people ----------
// origin at the feet; ~290px tall at s=1
function person(x, y, o = {}) {
  const s = o.s || 1;
  c.save(); c.translate(x, y); c.scale(o.flip ? -s : s, s);
  const skin = o.skin || SKIN[1], robe = o.robe || '#3a7bd5';
  const jump = o.jump || 0;
  c.fillStyle = 'rgba(42,35,70,.2)'; ell(0, 0, 70 * (1 - jump / 400), 12); c.fill();
  c.translate(0, -jump);
  if (o.lean) c.rotate(o.lean);
  for (const fx of [-24, 24]) { ell(fx, -8, 24, 12); sf('#6b4a2f', 5); }
  const hy = -232;
  // long hair / headwrap tails sit behind the body
  if (o.hairStyle === 'long') { rr(-56, hy - 40, 112, 120, 40); sf(o.hair || HAIR[0], 6); }
  if (o.hairStyle === 'wrap') { c.beginPath(); c.moveTo(-50, hy - 10); c.lineTo(-62, hy + 95); c.lineTo(62, hy + 95); c.lineTo(50, hy - 10); c.closePath(); sf(o.wrap || '#f4e3c1', 6); }
  // robe
  c.beginPath(); c.moveTo(-46, -176); c.quadraticCurveTo(0, -190, 46, -176); c.lineTo(66, -16); c.quadraticCurveTo(0, -6, -66, -16); c.closePath(); sf(robe, 6);
  if (o.camel) { // shaggy hem + belt for John
    c.beginPath(); c.moveTo(-66, -16);
    for (let i = 0; i <= 12; i++) c.lineTo(-66 + i * 11, -16 + (i % 2 ? 14 : 0));
    c.lineTo(66, -16); sf(robe, 5);
    rr(-56, -112, 112, 18, 6); sf('#6b3e1f', 5);
  }
  if (o.sash) { c.beginPath(); c.moveTo(-50, -118); c.lineTo(50, -118); c.lineTo(54, -96); c.lineTo(-54, -96); c.closePath(); sf(o.sash, 5); }
  if (o.vneck !== false && !o.camel) { c.beginPath(); c.moveTo(-14, -180); c.lineTo(0, -150); c.lineTo(14, -180); sf(null, 5); }
  // arms (angle from hanging-down, radians; ~2.8 = straight up)
  const hands = {};
  for (const side of [-1, 1]) {
    const a = side < 0 ? (o.armL ?? 0.3) : (o.armR ?? 0.3);
    const L = 86, sx = side * 40, sy = -164;
    const ex = sx + side * Math.sin(a) * L, ey = sy + Math.cos(a) * L;
    c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey);
    c.strokeStyle = OUT; c.lineWidth = 36; c.stroke();
    c.strokeStyle = o.sleeve || robe; c.lineWidth = 24; c.stroke();
    circ(ex, ey, 15); sf(skin, 5);
    hands[side] = [ex, ey];
    const hold = side < 0 ? o.holdL : o.holdR;
    if (hold) { c.save(); c.translate(ex, ey); hold(); c.restore(); }
  }
  // head
  circ(0, hy, 54); sf(skin, 6);
  ell(-52, hy + 6, 10, 14); sf(skin, 5); ell(52, hy + 6, 10, 14); sf(skin, 5);
  circ(0, hy, 51); c.fillStyle = skin; c.fill(); // hide ear seams
  hairFront(o, hy);
  if (o.beard) {
    c.beginPath(); c.moveTo(-50, hy + 2); c.quadraticCurveTo(-52, hy + 74, 0, hy + 84); c.quadraticCurveTo(52, hy + 74, 50, hy + 2);
    c.lineTo(38, hy + 10); c.quadraticCurveTo(0, hy + 44, -38, hy + 10); c.closePath(); sf(o.beard, 6);
  }
  face(o, hy);
  c.restore();
  return hands;
}
function hairFront(o, hy) {
  const col = o.hair || HAIR[0];
  switch (o.hairStyle) {
    case 'bald': break;
    case 'curly':
      blob(Array.from({ length: 9 }, (_, i) => { const a = Math.PI + i * Math.PI / 8; return [Math.cos(a) * 50, hy + Math.sin(a) * 46 - 4, 20]; }), col, 5);
      break;
    case 'wild': {
      c.beginPath();
      for (let i = 0; i <= 14; i++) { const a = Math.PI * 0.95 + i * Math.PI * 1.1 / 14, r = i % 2 ? 58 : 76; const px = Math.cos(a) * r, py = hy + Math.sin(a) * r * 0.9; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.quadraticCurveTo(30, hy - 26, -54, hy + 8); c.closePath(); sf(col, 6);
      break;
    }
    case 'wrap':
      c.beginPath(); c.arc(0, hy - 4, 60, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(0, hy - 30, -60, hy - 6); c.closePath(); sf(o.wrap || '#f4e3c1', 6);
      c.beginPath(); c.moveTo(-58, hy - 20); c.quadraticCurveTo(0, hy - 44, 58, hy - 20); c.lineWidth = 12; c.strokeStyle = o.band || '#d94f4f'; c.stroke();
      break;
    case 'bun':
      circ(0, hy - 62, 24); sf(col, 5);
    // fallthrough
    default:
      c.beginPath(); c.arc(0, hy - 2, 56, Math.PI, 0); c.bezierCurveTo(34, hy - 26, -20, hy - 34, -56, hy - 2); c.closePath(); sf(col, 6);
  }
}
function face(o, hy) {
  const lx = o.look || 0;
  if (o.eyes === 'closed') {
    for (const ex of [-19, 19]) { c.beginPath(); c.arc(ex + lx, hy - 2, 8, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 5; c.strokeStyle = OUT; c.stroke(); }
  } else {
    for (const ex of [-19, 19]) {
      ell(ex + lx, hy - 4, 7, 9.5); c.fillStyle = OUT; c.fill();
      circ(ex + lx + 2.5, hy - 7.5, 2.6); c.fillStyle = '#fff'; c.fill();
    }
  }
  c.fillStyle = 'rgba(255,110,130,.35)';
  circ(-32 + lx, hy + 13, 10); c.fill(); circ(32 + lx, hy + 13, 10); c.fill();
  const m = o.mouth || 'smile';
  c.lineWidth = 5; c.strokeStyle = OUT; c.lineCap = 'round';
  if (m === 'sad') { c.beginPath(); c.arc(lx, hy + 34, 13, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); }
  else if (m === 'flat') { c.beginPath(); c.moveTo(lx - 10, hy + 22); c.lineTo(lx + 10, hy + 22); c.stroke(); }
  else if (m === 'open') { ell(lx, hy + 22, 13, 15); sf('#8a2a3e', 5); ell(lx, hy + 30, 7, 4); c.fillStyle = '#ff8fa3'; c.fill(); }
  else if (m === 'o') { ell(lx, hy + 22, 8, 10); sf('#8a2a3e', 4); }
  else { c.beginPath(); c.arc(lx, hy + 8, 18, 0.18 * Math.PI, 0.82 * Math.PI); c.stroke(); }
}
// preset characters
const MALACHI = { skin: SKIN[2], robe: '#3a7bd5', sash: '#ffc93c', hairStyle: 'wrap', wrap: '#f4e3c1', band: '#d94f4f', beard: '#9b8b7a' };
const JOHN = { skin: SKIN[2], robe: '#b9834a', sleeve: '#a8733f', camel: true, hairStyle: 'wild', hair: '#3b2a20', beard: '#3b2a20' };
function kid(i) {
  const styles = ['short', 'curly', 'long', 'bun', 'short', 'curly'];
  return { s: 0.72, skin: SKIN[i % 4], robe: SHIRT[(i * 3) % SHIRT.length], hairStyle: styles[i % styles.length], hair: HAIR[(i + 1) % HAIR.length] };
}

// ---------- props ----------
function scrollProp(w, h, lines = 4, title) {
  rr(-w / 2, -h / 2, w, h, 8); sf('#fff1cc', 6);
  if (title) otext(title, 0, -h / 2 + h * 0.2, h * 0.14, '#b5651d', { lw: 0, shadow: false });
  c.fillStyle = 'rgba(120,90,60,.35)';
  for (let i = 0; i < lines; i++) { const ly = -h / 2 + h * (title ? 0.38 : 0.22) + i * h * 0.14; rr(-w * 0.36, ly, w * (i === lines - 1 ? 0.45 : 0.72), h * 0.045, 4); c.fill(); }
  for (const sy of [-1, 1]) { rr(-w / 2 - 14, sy * h / 2 - 14, w + 28, 28, 14); sf('#d9a66b', 6); }
}
function envelope(w = 160, h = 110) {
  rr(-w / 2, -h / 2, w, h, 10); sf('#fffaf0', 6);
  c.beginPath(); c.moveTo(-w / 2 + 4, -h / 2 + 6); c.lineTo(0, h * 0.1); c.lineTo(w / 2 - 4, -h / 2 + 6); sf(null, 5);
  withT(0, h * 0.08, 1, 0, () => heart(16, '#ff4d6d', 4, false));
}
function bookCover(w, h, col, title, sub) {
  rr(-w / 2 + 10, -h / 2 + 8, w, h, 16); sf('#fff6e0', 6);         // page block
  rr(-w / 2, -h / 2, w, h, 16); sf(col, 6);
  rr(-w / 2, -h / 2, w * 0.14, h, 16); sf(shade(col, -0.25), 6);    // spine
  rr(-w * 0.28, -h * 0.36, w * 0.66, h * 0.72, 10); c.lineWidth = 4; c.strokeStyle = 'rgba(255,215,90,.8)'; c.stroke();
  if (title) otext(title, w * 0.05, -h * 0.12, Math.min(w * 0.17, 60), '#ffd23f', { lw: 7 });
  if (sub) otext(sub, w * 0.05, h * 0.14, Math.min(w * 0.09, 32), '#fff', { font: FL, lw: 5 });
}
function openBook(w, h, glow = 0) {
  if (glow > 0) {
    const g = c.createRadialGradient(0, -h * 0.4, 0, 0, -h * 0.4, w * 0.8);
    g.addColorStop(0, `rgba(255,240,170,${0.8 * glow})`); g.addColorStop(1, 'rgba(255,240,170,0)');
    c.fillStyle = g; c.fillRect(-w, -h * 1.8, w * 2, h * 2.6);
  }
  c.beginPath(); c.moveTo(-w / 2 - 14, h / 2 + 10); c.lineTo(w / 2 + 14, h / 2 + 10); c.lineTo(w / 2 + 14, -h / 2 + 30); c.lineTo(-w / 2 - 14, -h / 2 + 30); c.closePath(); sf('#a0412d', 6);
  for (const sd of [-1, 1]) {
    c.beginPath(); c.moveTo(0, -h / 2 + 18); c.quadraticCurveTo(sd * w * 0.25, -h / 2 - 8, sd * w / 2, -h / 2 + 6);
    c.lineTo(sd * w / 2, h / 2); c.quadraticCurveTo(sd * w * 0.25, h / 2 - 16, 0, h / 2 + 4); c.closePath(); sf('#fffaf0', 6);
    c.fillStyle = 'rgba(120,90,60,.28)';
    for (let i = 0; i < 4; i++) { rr(sd > 0 ? w * 0.08 : -w * 0.42, -h / 2 + 30 + i * h * 0.17, w * 0.34, 6, 3); c.fill(); }
  }
}
function giftBox(w, h, lidUp = 0, col = '#ff5964') {
  rr(-w / 2, -h, w, h, 10); sf(col, 6);
  rr(-w * 0.09, -h, w * 0.18, h, 0); sf('#ffd23f', 5);
  withT(0, -h - lidUp, 1, -lidUp * 0.004, () => {
    rr(-w * 0.56, -h * 0.24, w * 1.12, h * 0.24, 10); sf(shade(col, 0.12), 6);
    rr(-w * 0.09, -h * 0.24, w * 0.18, h * 0.24, 0); sf('#ffd23f', 5);
    for (const sd of [-1, 1]) { ell(sd * w * 0.16, -h * 0.34, w * 0.16, h * 0.13, sd * 0.5); sf('#ffd23f', 5); }
    circ(0, -h * 0.28, w * 0.06); sf('#ffb400', 5);
  });
}
function sheep(o = {}) {
  const sick = o.sick, wool = sick ? '#d4dcc3' : '#ffffff', faceC = sick ? '#7d8a6a' : '#3b3550';
  c.save(); if (o.flip) c.scale(-1, 1);
  c.fillStyle = 'rgba(42,35,70,.2)'; ell(0, 0, 130, 16); c.fill();
  for (const lx of [-62, -28, 30, 64]) { rr(lx - 10, -70, 20, 70, 8); sf(faceC, 5); }
  const bob = o.bob || 0; c.translate(0, -bob);
  const circles = [];
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; circles.push([Math.cos(a) * 98, -125 + Math.sin(a) * 52, 40 + (i % 2) * 6]); }
  circles.push([0, -125, 80]);
  blob(circles, wool, 6);
  // head
  withT(118, -150, 1, sick ? 0.35 : -0.1, () => {
    ell(-34, -24, 26, 12, -0.5); sf(faceC, 5); ell(34, -24, 26, 12, 0.5); sf(faceC, 5);
    ell(0, 0, 42, 52); sf(faceC, 6);
    blob([[-16, -46, 18], [6, -52, 20], [24, -42, 16]], wool, 5);
    for (const ex of [-15, 15]) {
      circ(ex, -6, 11); sf('#fff', 4); circ(ex + 2, -4, 5.5); c.fillStyle = OUT; c.fill();
      if (sick) { c.beginPath(); c.arc(ex, -6, 12, Math.PI, 0); c.closePath(); sf(faceC, 4); }
    }
    c.lineWidth = 4; c.strokeStyle = '#fff';
    if (sick) { c.beginPath(); c.arc(0, 30, 10, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); }
    else { c.beginPath(); c.arc(0, 18, 12, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
    if (sick) { // thermometer
      withT(14, 30, 1, 0.5, () => { rr(0, -5, 56, 10, 5); sf('#fff', 4); circ(56, 0, 8); sf('#ff4d4d', 4); });
    }
  });
  if (sick) { withT(-40, -170, 1, -0.3, () => { rr(-36, -11, 72, 22, 6); sf('#fff', 4); rr(-11, -11, 22, 22, 0); c.fillStyle = '#ffd0d0'; c.fill(); }); }
  c.restore();
}
function rosette(r = 40) {
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 10, 0); c.lineTo(sd * 30, r * 1.7); c.lineTo(sd * 14, r * 1.45); c.lineTo(0, r * 1.75); c.closePath(); sf('#3ab0ff', 4); }
  blob(Array.from({ length: 10 }, (_, i) => [Math.cos(i * TAU / 10) * r * 0.8, Math.sin(i * TAU / 10) * r * 0.8, r * 0.3]), '#ffd23f', 4);
  circ(0, 0, r * 0.6); sf('#ffb400', 4);
  withT(0, 0, 1, 0, () => star(r * 0.38, '#fff', 3));
}
function coinSack(s = 1) {
  withT(0, 0, s, 0, () => {
    c.beginPath(); c.moveTo(-90, 0); c.quadraticCurveTo(-120, -110, -40, -150); c.lineTo(40, -150); c.quadraticCurveTo(120, -110, 90, 0); c.closePath(); sf('#c08a4f', 6);
    c.beginPath(); c.moveTo(-40, -150); c.lineTo(-60, -190); c.lineTo(0, -170); c.lineTo(60, -190); c.lineTo(40, -150); c.closePath(); sf('#c08a4f', 6);
    rr(-46, -160, 92, 16, 8); sf('#7a4f2a', 5);
    circ(0, -70, 32); sf('#ffd23f', 5); otext('$', 0, -68, 40, '#c98a00', { font: FL, lw: 0, shadow: false });
  });
}
function coin(r = 22) { circ(0, 0, r); sf('#ffd23f', 4); circ(0, 0, r * 0.62); c.lineWidth = 3; c.strokeStyle = '#c98a00'; c.stroke(); }
function basket(w = 220, h = 110) {
  c.beginPath(); c.moveTo(-w / 2, -h); c.lineTo(w / 2, -h); c.lineTo(w * 0.4, 0); c.lineTo(-w * 0.4, 0); c.closePath(); sf('#d9a066', 6);
  c.strokeStyle = 'rgba(120,70,30,.5)'; c.lineWidth = 4;
  for (let i = 1; i < 4; i++) { const yy = -h + i * h / 4, k = lerp(0.5, 0.4, i / 4); c.beginPath(); c.moveTo(-w * k, yy); c.lineTo(w * k, yy); c.stroke(); }
  rr(-w / 2 - 10, -h - 14, w + 20, 22, 11); sf('#b97d44', 5);
}
function manger(s = 1, glow = 1) {
  withT(0, 0, s, 0, () => {
    if (glow > 0) { const g = c.createRadialGradient(0, -110, 0, 0, -110, 220); g.addColorStop(0, `rgba(255,236,150,${0.85 * glow})`); g.addColorStop(1, 'rgba(255,236,150,0)'); c.fillStyle = g; c.fillRect(-260, -340, 520, 440); }
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 110, 0); c.lineTo(sd * 40, -90); c.lineWidth = 20; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 12; c.strokeStyle = '#8a5a32'; c.stroke(); }
    c.beginPath(); c.moveTo(-130, -120); c.lineTo(130, -120); c.lineTo(95, -50); c.lineTo(-95, -50); c.closePath(); sf('#a8703e', 6);
    c.strokeStyle = 'rgba(70,40,20,.45)'; c.lineWidth = 4; c.beginPath(); c.moveTo(-112, -86); c.lineTo(112, -86); c.stroke();
    // hay
    c.strokeStyle = '#f2c94c'; c.lineWidth = 6;
    for (let i = 0; i < 16; i++) { const hx = -120 + i * 16; c.beginPath(); c.moveTo(hx, -118); c.lineTo(hx + (rnd(i) - 0.5) * 30, -142 - rnd(i + 3) * 14); c.stroke(); }
    // baby
    ell(10, -150, 70, 34); sf('#fff6e0', 6);
    circ(-56, -158, 30); sf(SKIN[0], 6);
    c.lineWidth = 4; c.strokeStyle = OUT;
    for (const ex of [-66, -48]) { c.beginPath(); c.arc(ex, -160, 5, Math.PI * 0.1, Math.PI * 0.9); c.stroke(); }
  });
}
function townSilhouette(y, col = '#2b2160', winCol = '#ffd27a') {
  c.fillStyle = col;
  const houses = [[300, 120, 160], [450, 90, 120], [560, 150, 190, 1], [720, 110, 140], [850, 80, 110], [1080, 130, 150], [1230, 100, 200, 1], [1390, 140, 130], [1540, 90, 160], [1660, 120, 120]];
  for (const [hx, w, h, dome] of houses) {
    c.fillRect(hx - w / 2, y - h, w, h + 400);
    if (dome) { c.beginPath(); c.arc(hx, y - h, w * 0.32, Math.PI, 0); c.fill(); }
  }
  c.fillStyle = winCol;
  houses.forEach(([hx, w, h], i) => { if (i % 2 === 0) { rr(hx - 12, y - h * 0.6, 24, 30, 8); c.fill(); } });
}
function signpost(text, dir = 1, col = '#ffd23f') {
  rr(-12, -260, 24, 260, 6); sf('#8a5a32', 6);
  const w = textW(text, 40) + 90;
  withT(0, -210, 1, 0, () => {
    c.beginPath();
    if (dir > 0) { c.moveTo(-40, -40); c.lineTo(w - 90, -40); c.lineTo(w - 50, 0); c.lineTo(w - 90, 40); c.lineTo(-40, 40); }
    else { c.moveTo(40, -40); c.lineTo(-w + 90, -40); c.lineTo(-w + 50, 0); c.lineTo(-w + 90, 40); c.lineTo(40, 40); }
    c.closePath(); sf(col, 6);
    otext(text, dir > 0 ? (w - 90) / 2 - 20 : -(w - 90) / 2 + 20, 4, 40, '#fff', { lw: 7, shadow: false });
  });
}
function globe(r, rot) {
  circ(0, 0, r); sf('#3ab0ff', 7);
  c.save(); circ(0, 0, r - 3); c.clip();
  const lands = [[0.2, 0.5, 0.5], [0.6, 0.2, 0.45], [1.1, 0.6, 0.35], [1.4, -0.2, 0.5], [2.2, 0.3, 0.55], [2.7, -0.5, 0.4], [3.3, 0.4, 0.5], [3.9, -0.3, 0.45], [4.6, 0.6, 0.4], [5.2, 0.1, 0.55], [5.8, -0.6, 0.35]];
  for (const [lon, lat, sz] of lands) {
    for (let k = 0; k < 3; k++) {
      const L = lon + k * 0.18 - rot, la = lat + (k - 1) * 0.15;
      const cz = Math.cos(L) * Math.cos(la);
      if (cz <= 0) continue;
      const px = Math.sin(L) * Math.cos(la) * r, py = -Math.sin(la) * r;
      ell(px, py, sz * r * 0.42 * Math.max(cz, 0.25), sz * r * 0.36); c.fillStyle = '#7bd389'; c.fill();
    }
  }
  const g = c.createRadialGradient(-r * 0.4, -r * 0.4, 0, -r * 0.2, -r * 0.2, r * 1.3);
  g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,20,80,.35)');
  c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
  c.restore();
  circ(0, 0, r); sf(null, 7);
}
function speech(w, h, tailX, tailY, fill = '#fff', lw = 6) {
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, Math.min(h / 2, 40));
  c.moveTo(-w * 0.12, h / 2 - 2); c.lineTo(tailX, tailY); c.lineTo(w * 0.08, h / 2 - 2);
  c.fillStyle = fill; c.fill();
  c.lineWidth = lw; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
  // hide the seam between bubble and tail
  c.fillStyle = fill; c.fillRect(-w * 0.12 + 4, h / 2 - 8, w * 0.2 - 8, 10);
}
function rays(r, n, col, rot, width = 0.5) {
  c.fillStyle = col;
  for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a, a + TAU / n * width); c.closePath(); c.fill(); }
}
function glowDisc(r, col, a = 0.8) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, rgbCss(hexRGB(col), a)); g.addColorStop(1, rgbCss(hexRGB(col), 0));
  c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
}
function clapHand(flip) {
  c.save(); if (flip) c.scale(-1, 1);
  c.beginPath(); c.moveTo(-50, 60); c.lineTo(-50, -40); c.quadraticCurveTo(-50, -90, -10, -90); c.quadraticCurveTo(30, -90, 40, -50); c.lineTo(40, 60); c.closePath(); sf('#f6d1ad', 6);
  c.beginPath(); c.moveTo(40, -10); c.quadraticCurveTo(80, -40, 78, -6); c.quadraticCurveTo(70, 20, 40, 30); sf('#f6d1ad', 6);
  rr(-58, 52, 106, 40, 10); sf('#3ab0ff', 6);
  c.restore();
}
function musicNote(s, col) {
  withT(0, 0, s, 0, () => {
    ell(0, 0, 22, 16, -0.4); sf(col, 5);
    c.beginPath(); c.moveTo(19, -6); c.lineTo(19, -80); c.quadraticCurveTo(40, -70, 48, -48); c.lineWidth = 8; c.strokeStyle = OUT; c.stroke();
  });
}
