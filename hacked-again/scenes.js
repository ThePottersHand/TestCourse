// Scene timeline for "Australia's Latest Export". render(ctx, t) draws the frame at time t (seconds).
import { DATA } from './data.js';
import {
  W, H, c, setCtx, P, FONT, F, clamp, lerp, prog, TAU, ease, popIn, fadeIn, rnd, wob, beat, beatIdx, envAt, singing,
  LS, LE, WS, push, pop, alpha, rr, circ, ell, poly, fs, seg, limb, fillAll, vgrad, txt, measure, shout, emo, sunburst, dots,
  starburst, confetti, speedLines, stamp, bubble, idCard, doc, folder, dataFountain, aussie, POSE, ibis, suit, lectern, laptop,
  trolley, house, van, passport, palm, gumTree, hillsHoist, kangarooSign, tpRoll, sun, cloud, waves, proj, ausMap, CITIES, pin,
  sprite, drawSprite, cloneSprite,
} from './lib.js';

export const DURATION = DATA.duration;
const SHAKES = [];
const shake = (t0, amt = 1) => SHAKES.push([t0, amt]);

// ---------------- shared bits ----------------
const bob = (t, a = 12) => -beat(t, 9) * a;
const walkLegs = (t, sp = 9, a = 0.28) => ({ legL: 0.05 + Math.sin(t * sp) * a, legR: 0.05 - Math.sin(t * sp) * a });
function burstBg(t, c1, c2, cx = W / 2, cy = 820, n = 22, sp = 0.22) { sunburst(cx, cy, n, t * sp, c1, c2); }
function ground(y, col, line = P.ink) { c.fillStyle = col; c.fillRect(-60, y, W + 120, H - y + 60); seg(-60, y, W + 60, y, line, 7); }
function skyBg(top = '#5EC8F2', bot = '#C9F0FF', y1 = H) { vgrad(top, bot, -60, y1); }
function rainData(t, seed, n = 18, sp = 380, s = 0.7) {
  for (let i = 0; i < n; i++) {
    const x = rnd(seed + i) * W, y = ((t * sp * (0.7 + rnd(seed + i * 3) * 0.6) + rnd(seed + i * 7) * (H + 300)) % (H + 300)) - 150;
    const r = Math.sin(t * 2 + i) * 0.6; if (i % 3 === 0) idCard(x, y, s, r); else if (i % 3 === 1) doc(x, y, s * 0.8, r, 'DOB'); else folder(x, y, s * 0.7, r, 'YOU');
  }
}
function cake(x, y, s = 1, t = 0) {
  push(x, y, s);
  rr(-190, -120, 380, 160, 26); fs('#FF9EC4', P.ink, 8);
  rr(-140, -250, 280, 140, 24); fs('#FFD6E7', P.ink, 8);
  c.beginPath(); c.moveTo(-140, -230); for (let i = 0; i <= 7; i++) { const x0 = -140 + i * 40; c.quadraticCurveTo(x0 + 20, -170 + (i % 2) * 20, x0 + 40, -230); } c.lineTo(140, -250); c.lineTo(-140, -250); c.closePath(); fs('#fff', null);
  for (let i = 0; i < 5; i++) { const cx = -100 + i * 50; rr(cx - 9, -340, 18, 90, 6); fs(i % 2 ? P.ocean : P.gold, P.ink, 5); const fl = 1 + Math.sin(t * 20 + i) * 0.15; ell(cx, -362, 12 * fl, 22 * fl); fs('#FFB020', P.ink, 4); }
  for (let i = 0; i < 9; i++) { circ(-160 + i * 40, -40, 8); fs([P.red, P.gold, P.green, P.ocean][i % 4], null); }
  pop();
}
function envelope(x, y, s = 1, rot = 0, label = 'BREACH NOTICE', col = '#fff') {
  push(x, y, s, rot); rr(-110, -70, 220, 140, 10); fs(col, P.ink, 6);
  c.beginPath(); c.moveTo(-110, -70); c.lineTo(0, 10); c.lineTo(110, -70); fs(null, P.ink, 5);
  txt(label, 0, 42, { size: 22, fam: FONT.sign, fill: P.red, maxW: 200 }); circ(80, -42, 14); fs(P.green, P.ink, 3);
  pop();
}
function ghost(x, y, s = 1, t = 0) {
  push(x, y + Math.sin(t * 3) * 20, s);
  c.beginPath(); c.moveTo(-110, 120); c.lineTo(-110, -40); c.arc(0, -40, 110, Math.PI, 0); c.lineTo(110, 120);
  for (let i = 0; i < 5; i++) { const x0 = 110 - i * 44; c.quadraticCurveTo(x0 - 22, 120 + (i % 2 ? -30 : 30) + Math.sin(t * 8 + i) * 8, x0 - 44, 120); }
  c.closePath(); fs('#F4F7FF', P.ink, 8);
  ell(-40, -50, 22, 32); fs(P.ink, null); ell(40, -50, 22, 32); fs(P.ink, null); ell(0, 20, 26, 34); fs(P.ink, null);
  txt('01101', 0, 90, { size: 26, fam: FONT.uik, fill: '#9AA4C8' });
  pop();
}
function cursor(x, y, s = 1, click = 0) {
  push(x, y, s * (1 - click * 0.15));
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 76); c.lineTo(18, 60); c.lineTo(32, 92); c.lineTo(46, 86); c.lineTo(32, 56); c.lineTo(56, 56); c.closePath(); fs('#fff', P.ink, 6);
  if (click > 0) { c.save(); c.globalAlpha *= click; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 - 0.9 + i * 0.36; seg(Math.cos(a) * 30, Math.sin(a) * 30, Math.cos(a) * 62, Math.sin(a) * 62, P.ink, 6); } c.restore(); }
  pop();
}
function ship(x, y, s = 1, t = 0) {
  push(x, y + Math.sin(t * 2) * 6, s);
  c.beginPath(); c.moveTo(-420, -60); c.lineTo(420, -60); c.lineTo(350, 70); c.lineTo(-380, 70); c.closePath(); fs('#C0392B', P.ink, 8);
  c.fillStyle = '#1F2D6B'; c.fillRect(-400, -60, 810, 40);
  const cols = [P.ocean, P.gold, P.green, '#F28C28', P.purple, P.red];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { rr(-300 + i * 100, -150 - j * 90, 96, 88, 4); fs(cols[(i + j * 2) % 6], P.ink, 5); }
  rr(250, -260, 120, 200, 8); fs('#fff', P.ink, 6); for (let i = 0; i < 3; i++) { rr(270 + i * 30, -235, 20, 20, 3); fs('#9FDDF7', P.ink, 3); }
  pop();
}
function crane(x, y, s, hookY, t) {
  push(x, y, s);
  c.strokeStyle = '#F2B705'; c.lineWidth = 16; c.lineJoin = 'round';
  poly([[-30, 0], [30, 0], [30, -900], [-30, -900]]); fs('#F2B705', P.ink, 7);
  for (let i = 0; i < 9; i++) seg(-30, -i * 100, 30, -i * 100 - 100, P.ink, 4);
  rr(-700, -960, 900, 60, 8); fs('#F2B705', P.ink, 7);
  seg(-520, -900, -520, hookY, '#333', 6);
  c.beginPath(); c.arc(-520, hookY + 24, 24, -Math.PI * 0.1, Math.PI * 1.1); fs(null, '#333', 10);
  pop();
}
function windmill(x, y, s, t) {
  push(x, y, s);
  seg(-60, 0, 0, -420, '#8D96A3', 10); seg(60, 0, 0, -420, '#8D96A3', 10); seg(-40, -140, 40, -140, '#8D96A3', 8); seg(-25, -280, 25, -280, '#8D96A3', 8);
  push(0, -440, 1, t * 4);
  for (let i = 0; i < 12; i++) { push(0, 0, 1, (i * TAU) / 12); poly([[0, -10], [130, -26], [130, 26], [0, 10]]); fs('#C8CED8', P.ink, 4); pop(); }
  circ(0, 0, 18); fs('#666', P.ink, 4); pop();
  poly([[10, -450], [150, -470], [150, -410]]); fs('#C8CED8', P.ink, 4);
  pop();
}
function mower(x, y, s, t) {
  push(x, y, s);
  seg(-40, -70, -200, -330, '#555', 12); seg(-200, -330, -250, -330, '#222', 16);
  rr(-120, -110, 240, 90, 30); fs(P.red, P.ink, 7); rr(-60, -150, 120, 50, 14); fs('#333', P.ink, 6);
  for (const wx of [-90, 90]) { circ(wx, -18, 26); fs('#222', P.ink, 5); }
  for (let i = 0; i < 10; i++) { const a = (t * 3 + i * 0.37) % 1; c.save(); c.globalAlpha *= 1 - a; c.fillStyle = P.dgrass; c.fillRect(120 + a * 200 + rnd(i) * 30, -40 - a * 120 + rnd(i * 3) * 40, 12, 22); c.restore(); }
  pop();
}
function thermometer(x, y, s, temp, label) {
  push(x, y, s);
  rr(-30, -260, 60, 260, 30); fs('#fff', P.ink, 6); circ(0, 10, 45); fs(P.red, P.ink, 6);
  rr(-14, -240 + 240 * (1 - temp), 28, 240 * temp + 10, 14); fs(P.red, null);
  shout(label, 0, -310, 80, { fill: P.red });
  pop();
}
function harbour(t, yWater = 1350) {
  // bridge
  c.fillStyle = '#0E1430';
  push(0, yWater);
  c.beginPath(); c.moveTo(-60, -120); c.lineTo(700, -120); c.lineTo(700, -100); c.lineTo(-60, -100); c.fill();
  c.lineWidth = 14; c.strokeStyle = '#0E1430'; c.beginPath(); c.moveTo(40, -110); c.quadraticCurveTo(370, -560, 700, -110); c.stroke();
  c.beginPath(); c.moveTo(90, -110); c.quadraticCurveTo(370, -470, 650, -110); c.stroke();
  for (let i = 0; i <= 14; i++) { const u = i / 14, x = lerp(40, 700, u), yA = -110 - 4 * 0.5 * (1 - u) * u * 450 * 0.98; seg(x, yA, x, -110, '#0E1430', 5); }
  rr(10, -220, 70, 120, 4); c.fill(); rr(660, -220, 70, 120, 4); c.fill();
  // opera house sails
  c.fillStyle = '#EEF2FF';
  const sail = (x, w, h, lean) => { c.beginPath(); c.moveTo(x, -60); c.quadraticCurveTo(x + lean, -60 - h, x + w, -60 - h * 0.92); c.quadraticCurveTo(x + w * 0.7, -60 - h * 0.4, x + w * 1.05, -60); c.closePath(); c.fill(); c.strokeStyle = '#9AA6D8'; c.lineWidth = 4; c.stroke(); };
  c.fillStyle = '#2A2F55'; c.fillRect(760, -70, 300, 70); c.fillStyle = '#EEF2FF';
  sail(780, 90, 150, 10); sail(850, 110, 200, 20); sail(940, 100, 170, 15); sail(1010, 70, 110, 10);
  pop();
  c.fillStyle = '#0B1E4A'; c.fillRect(-60, yWater, W + 120, H - yWater + 60);
  c.save(); c.globalAlpha *= 0.4; for (let i = 0; i < 18; i++) { const y = yWater + 20 + i * 30; c.fillStyle = i % 2 ? '#FFD166' : '#6EE7B7'; c.fillRect(100 + Math.sin(t * 2 + i) * 60 + (i * 137) % 700, y, 120 + (i * 53) % 180, 5); } c.restore();
}
function firework(x, y, t, t0, col, n = 26, R = 260) {
  const lt = t - t0; if (lt < 0 || lt > 1.8) return;
  if (lt < 0.35) { const yy = lerp(1400, y, ease.out(lt / 0.35)); circ(x, yy, 8); fs(col, null); return; }
  const k = ease.out(clamp((lt - 0.35) / 0.8)), a = clamp(1 - (lt - 0.35) / 1.45);
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const an = (i * TAU) / n, r = R * k; c.beginPath(); c.moveTo(x + Math.cos(an) * r * 0.6, y + Math.sin(an) * r * 0.6 + lt * 40); c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r + lt * 60); c.stroke(); circ(x + Math.cos(an) * r, y + Math.sin(an) * r + lt * 60, 7); c.fillStyle = '#fff'; c.fill(); }
  c.restore();
}
function cardUI(x, y, w, h, o = {}) { // app-style card
  const { head = null, headCol = P.blue, r = 36 } = o;
  rr(x + 10, y + 16, w, h, r); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fill();
  rr(x, y, w, h, r); fs('#fff', P.ink, 7);
  if (head) { c.save(); rr(x, y, w, h, r); c.clip(); c.fillStyle = headCol; c.fillRect(x, y, w, 120); c.restore(); rr(x, y, w, h, r); fs(null, P.ink, 7); seg(x, y + 120, x + w, y + 120, P.ink, 5); txt(head, x + w / 2, y + 62, { size: 54, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 10, maxW: w - 60 }); }
}
function tick(x, y, s = 1, on = 1, col = P.green) {
  push(x, y, s); circ(0, 0, 26); fs(on > 0 ? col : '#E5E8EF', P.ink, 5);
  if (on > 0) { push(0, 0, popIn(on, 0, 0.3)); c.beginPath(); c.moveTo(-12, 0); c.lineTo(-3, 10); c.lineTo(14, -10); fs(null, '#fff', 7); pop(); }
  pop();
}

// ---------------- scenes ----------------
const SCENES = [];
function scene(s, e, f, o = {}) { SCENES.push({ s, e, f, ...o }); }

// ===== INTRO: the press conference =====
const tMod = 13.9, tClick = 17.85;
scene(0, 19.2, (t) => {
  vgrad('#24468A', '#0E1C3D');
  c.save(); c.globalAlpha *= 0.09; for (let r = 0; r < 18; r++) for (let k = 0; k < 4; k++) txt('🔒 SAFE & SECURE', 120 + k * 320 + (r % 2) * 160, 120 + r * 76, { size: 26, fam: FONT.uik, fill: '#fff' }); c.restore();
  // filing cabinet leaking (background gag)
  push(930, 1190); rr(-90, -420, 180, 420, 10); fs('#9AA3B5', P.ink, 6); for (let i = 0; i < 3; i++) { rr(-76, -400 + i * 136, 152, 116, 8); fs('#B7C0D2', P.ink, 5); rr(-24, -350 + i * 136, 48, 14, 7); fs('#555', null); } pop();
  for (let i = 0; i < 6; i++) { const a = (t * 0.25 + i / 6) % 1; doc(930 + Math.sin(a * 9 + i) * 70, 830 - a * 700, 0.45, Math.sin(a * 7 + i), 'DATA'); }
  // sneaky hacker bin chicken in the background
  if (t > 8.6 && t < 13.6) { const u = prog(8.6, 13.6, t); ibis(lerp(1250, -200, u), 1060, 0.55, { hood: true, walk: t * 10, flip: true }); folder(lerp(1250, -200, u) - 70, 870, 0.55, 0.2, 'DATA'); }
  // slide screen
  push(540, 520 + bob(t, 0));
  rr(-440, -260, 880, 500, 20); fs('#F4F6FB', P.ink, 8);
  c.save(); rr(-440, -260, 880, 500, 20); c.clip(); c.fillStyle = '#2A4D9B'; c.fillRect(-440, -260, 880, 64); c.restore(); rr(-440, -260, 880, 500, 20); fs(null, P.ink, 8);
  txt('●  ●  ●     MEDIA_STATEMENT_FINAL_v3.pptx', -400, -228, { size: 24, fam: FONT.uib, fill: '#fff', align: 'left' });
  if (t < 3.9) {
    const k = popIn(t, 0.1);
    txt('YOUR PRIVACY IS', 0, -120, { size: 64, fam: FONT.uik, fill: P.navy, sc: k });
    txt('OUR #1 PRIORITY*', 0, -40, { size: 64, fam: FONT.uik, fill: P.blue, sc: k });
    emo('🤝', 0, 90, 140, 0, k);
    txt('*after profits, bonuses and long lunches', 0, 205, { size: 26, fam: FONT.ui, fill: '#777', a: fadeIn(t, 1.6) });
  } else if (t < 7.7) {
    const k = popIn(t, 3.95);
    txt('WE HAVE ENGAGED', 0, -130, { size: 58, fam: FONT.uik, fill: P.navy, sc: k });
    txt('LEADING EXTERNAL', 0, -60, { size: 58, fam: FONT.uik, fill: P.blue, sc: k });
    txt('EXPERTS™', 0, 10, { size: 58, fam: FONT.uik, fill: P.blue, sc: k });
    emo('🔍', -120, 130, 110, 0, k); emo('📋', 0, 130, 110, 0, k); emo('🧐', 120, 130, 110, 0, k);
  } else {
    const k = popIn(t, 7.8);
    push(0, 20, k); rr(-360, -170, 720, 330, 14); fs('#fff', P.ink, 5); c.fillStyle = '#E8ECF5'; c.fillRect(-357, -167, 714, 50);
    txt('apology_TEMPLATE_v47.docx', -330, -142, { size: 26, fam: FONT.uib, fill: P.navy, align: 'left' });
    txt('We sincerely apologise for', -320, -60, { size: 36, fam: FONT.ui, fill: P.ink, align: 'left' });
    txt('any inconvenience. [INSERT', -320, -10, { size: 36, fam: FONT.ui, fill: P.ink, align: 'left' });
    txt('COMPANY NAME] values you.', -320, 40, { size: 36, fam: FONT.ui, fill: P.ink, align: 'left' });
    txt('Last used: 3 weeks ago', -320, 110, { size: 26, fam: FONT.ui, fill: P.red, align: 'left', a: fadeIn(t, 9.6) });
    pop();
  }
  pop();
  // experts (bin chickens in hi-vis) join at "external experts"
  for (const [side, t0] of [[-1, 4.3], [1, 4.6]]) {
    if (t < t0) continue;
    const u = ease.out(clamp((t - t0) / 0.7)); const x = side < 0 ? lerp(-250, 150, u) : lerp(1330, 930, u);
    ibis(x, 1350, 1.0, { vest: true, glasses: true, flip: side > 0, walk: u < 1 ? t * 12 : 0, open: t > 9 && t < 12 ? Math.abs(Math.sin(t * 9)) * 0.4 : 0 });
    push(x + side * 40, 1170, 0.75, side * -0.15); rr(-60, -70, 120, 150, 10); fs('#C49A6C', P.ink, 5); rr(-48, -50, 96, 118, 6); fs('#fff', null); for (let i = 0; i < 4; i++) seg(-36, -30 + i * 24, 36, -30 + i * 24, '#99A', 4); pop();
    push(x + side * -20, 860, 1); rr(-110, -42, 220, 84, 12); fs(P.gold, P.ink, 5); txt('EXTERNAL', 0, -14, { size: 30, fam: FONT.uik, fill: P.ink }); txt('EXPERT', 0, 20, { size: 30, fam: FONT.uik, fill: P.ink }); pop();
  }
  // spokesperson
  const bowAmt = t > 8.0 && t < 12.4 ? Math.sin(prog(8.0, 12.4, t) * Math.PI) : 0;
  suit(540, 1240, 1.15, { talk: singing(t), sweat: t * 0.7, mood: t > 7.7 ? 'worried' : 'calm', bow: bowAmt * 0.8 });
  lectern(540, 1240, 1.15);
  // press camera flashes
  for (let i = 0; i < 14; i++) { const ft = rnd(i * 3.1) * 13.5; const d = t - ft; if (d > 0 && d < 0.18) { const x = rnd(i * 5.7) * W, y = 1500 + rnd(i * 2.2) * 300; c.save(); c.globalAlpha *= 1 - d / 0.18; const g = c.createRadialGradient(x, y, 0, x, y, 260); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - 260, y - 260, 520, 520); c.restore(); } }
  // hook title
  push(540, 190 + Math.sin(t * 2) * 4); rr(-430, -55, 860, 110, 55); fs(P.green, P.ink, 7); txt("🇦🇺 AUSTRALIA'S LATEST EXPORT 🇦🇺", 0, 4, { size: 50, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 9, maxW: 800 }); pop();
  // rewards pop-up
  if (t > tMod) {
    c.save(); c.globalAlpha *= clamp((t - tMod) * 3) * 0.6; fillAll('#000'); c.restore();
    const k = popIn(t, tMod, 0.5); const done = t > tClick + 0.2;
    push(540, 800, k);
    cardUI(-420, -400, 840, 800, { head: done ? '✅ WELCOME ABOARD!' : '🎉 REWARDS 🎉', headCol: done ? P.green : P.purple });
    if (!done) {
      txt('Would you like to join', 0, -190, { size: 50, fam: FONT.uik, fill: P.ink });
      txt('our rewards program?', 0, -130, { size: 50, fam: FONT.uik, fill: P.ink });
      txt('Earn 1 point every time', 0, -40, { size: 38, fam: FONT.ui, fill: '#555' });
      txt('we lose your data! 🤩', 0, 6, { size: 38, fam: FONT.ui, fill: '#555' });
      const pressed = t > tClick && t < tClick + 0.2 ? 0.93 : 1;
      push(0, 150, pressed); rr(-300, -60, 600, 120, 60); fs(P.green, P.ink, 7); txt('YES PLEASE!', 0, 4, { size: 56, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 9 }); pop();
      txt('Remind me after the next breach', 0, 290, { size: 30, fam: FONT.ui, fill: '#888' }); seg(-240, 310, 240, 310, '#bbb', 3);
    } else {
      emo('🤝', 0, -170, 150, 0, popIn(t, tClick + 0.2));
      txt('Your details have been', 0, -20, { size: 44, fam: FONT.uib, fill: P.ink });
      txt('shared with our', 0, 36, { size: 44, fam: FONT.uib, fill: P.ink });
      txt('1,284 trusted partners!', 0, 110, { size: 54, fam: FONT.uik, fill: P.red, sc: popIn(t, tClick + 0.45) });
      txt('(and a few untrusted ones)', 0, 200, { size: 32, fam: FONT.ui, fill: '#777', a: fadeIn(t, 18.4) });
    }
    pop();
    if (t > 15.9 && t < tClick + 0.5) {
      const u = ease.inOut(prog(15.9, tClick - 0.1, t));
      cursor(lerp(930, 560, u), lerp(1600, 955, u), 1.2, t > tClick ? clamp(1 - (t - tClick) * 3) : 0);
    }
    confetti(t, tClick + 0.2, 11, 70, { y: 700 });
  }
}, { punch: false });

// ===== TITLE SLAM =====
scene(19.2, 20.35, (t, lt) => {
  burstBg(t, P.green, P.dgreen, W / 2, 800, 24, 0.6);
  dots('#000', 0.08);
  const words = [["AUSTRALIA'S", 19.2, 560, 118, P.gold], ['LATEST', 19.64, 730, 150, '#fff'], ['EXPORT', 20.08, 930, 190, P.gold]];
  for (const [w, t0, y, sz, col] of words) { const k = t < t0 ? 0 : lerp(2.4, 1, ease.out(clamp((t - t0) / 0.12))); shout(w, 540, y, sz, { fill: col, sc: k, a: k > 0 ? 1 : 0, rot: -0.05 }); }
  emo('🦘', lerp(-150, 1250, lt / 1.15), 1350 - Math.abs(Math.sin(lt * 7)) * 220, 230);
  confetti(t, 20.08, 3, 80, { y: 930 });
}, { pulse: true });
shake(19.2, 0.6); shake(19.64, 0.6); shake(20.08, 1);

// ===== VERSE 1 =====
// Aisle: chook and multigrain
scene(20.35, LS('verse1', 2), (t, lt) => {
  const f = 420, vx = 540, vy = 640;
  const pr = (X, Y, z) => [vx + (X / z) * f, vy + (Y / z) * f];
  fillAll('#F3F5EF');
  const q = (pts) => poly(pts.map((p) => pr(...p)));
  q([[-1.5, 2.2, 0.4], [1.5, 2.2, 0.4], [1.5, 2.2, 6], [-1.5, 2.2, 6]]); fs('#DCE3D8', null);
  for (let i = 0; i < 12; i++) { const z = 0.6 + ((i * 0.5 - lt * 1.2) % 6 + 6) % 6; const [x1, y1] = pr(-1.5, 2.2, z), [x2] = pr(1.5, 2.2, z); seg(x1, y1, x2, y1, 'rgba(0,0,0,0.08)', 3); }
  q([[-1.5, -2.2, 6], [1.5, -2.2, 6], [1.5, 2.2, 6], [-1.5, 2.2, 6]]); fs('#CFE8D2', null);
  for (const side of [-1, 1]) {
    q([[side * 1.5, -2.2, 0.4], [side * 1.5, -2.2, 6], [side * 1.5, 2.2, 6], [side * 1.5, 2.2, 0.4]]); fs('#E9ECE4', null);
    for (let row = 0; row < 5; row++) {
      const Y0 = -1.7 + row * 0.75, Y1 = Y0 + 0.55;
      for (let j = 0; j < 16; j++) {
        const z0 = 0.5 + ((j * 0.38 - lt * 1.2) % 6 + 6) % 6, z1 = z0 + 0.3; if (z1 > 6) continue;
        const col = ['#E63946', '#FFCD00', '#2A9D8F', '#F4A261', '#457B9D', '#E76F51', '#8AC926', '#FF70A6'][(j * 3 + row * 5 + (side > 0 ? 2 : 0)) % 8];
        q([[side * 1.5, Y0 + 0.05 * (j % 3), z0], [side * 1.5, Y0 + 0.05 * (j % 3), z1], [side * 1.5, Y1, z1], [side * 1.5, Y1, z0]]); fs(col, P.ink, 2);
      }
      q([[side * 1.5, Y1, 0.4], [side * 1.5, Y1, 6], [side * 1.48, Y1 + 0.06, 6], [side * 1.48, Y1 + 0.06, 0.4]]); fs('#B8C0B0', null);
    }
  }
  // signs
  push(540, 300 + Math.sin(t * 2) * 6, 1, Math.sin(t * 1.5) * 0.03); seg(-200, -120, -200, -40, '#888', 5); seg(200, -120, 200, -40, '#888', 5);
  rr(-330, -40, 660, 120, 18); fs(P.green, P.ink, 7); txt('SUPERMARKET', 0, 22, { size: 72, fam: FONT.sign, fill: '#fff' }); pop();
  push(540, 470); rr(-250, -36, 500, 72, 12); fs('#fff', P.ink, 5); txt('AISLE 7 · CHOOKS & BREAD', 0, 2, { size: 30, fam: FONT.uik, fill: P.green }); pop();
  push(150, 820, 1, -0.12); rr(-100, -60, 200, 120, 12); fs(P.red, P.ink, 5); txt('🎄 XMAS', 0, -18, { size: 34, fam: FONT.pop, fill: '#fff' }); txt('SPECIALS', 0, 24, { size: 32, fam: FONT.pop, fill: P.gold }); pop();
  // shopper + trolley
  const tChook = WS('verse1', 0, -1), tBread = WS('verse1', 1, -1);
  const x = lerp(230, 380, ease.out(clamp(lt / 1.4))), yb = 1330 + bob(t, 8);
  aussie(x, yb, 0.86, { mood: 'happy', mouth: singing(t), armL: [0.4, 0.3], armR: [1.35, 0.15], ...walkLegs(t), look: [1, 0] });
  trolley(x + 400, 1330, 0.95, [
    () => { if (t > tChook) { const k = popIn(t, tChook); emo('🍗', -60, -200 - (1 - k) * 260, 150 * k, -0.3); } },
    () => { if (t > tBread) { const k = popIn(t, tBread); emo('🍞', 70, -210 - (1 - k) * 260, 140 * k, 0.2); } },
  ]);
  for (const [t0, label, col] of [[tChook, '+1 HOT CHOOK 🔥', P.red], [tBread, '+1 MULTIGRAIN', P.green]]) { const d = t - t0; if (d > 0 && d < 1.4) txt(label, x + 400, 900 - d * 80, { size: 54, fam: FONT.pop, fill: col, stroke: '#fff', sw: 12, a: clamp((1.4 - d) * 3), sc: popIn(t, t0) }); }
});

// Checkout: data gushes out
scene(LS('verse1', 2), LS('verse1', 4), (t, lt) => {
  vgrad('#BFE6C9', '#EAF7EC');
  c.fillStyle = 'rgba(0,132,61,0.15)'; for (let i = 0; i < 7; i++) c.fillRect(i * 170 - 20, 0, 80, H);
  ground(1340, '#D5DCD2');
  push(930, 640, 1, 0.04); rr(-110, -40, 220, 80, 12); fs(P.gold, P.ink, 5); txt('CHECKOUT 3', 0, 3, { size: 34, fam: FONT.sign, fill: P.ink }); pop();
  // self-serve kiosk
  const flash = Math.floor(t * 4) % 2;
  push(700, 1340);
  rr(-200, -680, 400, 680, 30); fs('#3E4A5C', P.ink, 8);
  rr(-170, -650, 340, 260, 16); fs(flash ? '#FFE3E3' : '#fff', P.ink, 6);
  txt('UNEXPECTED', 0, -590, { size: 40, fam: FONT.uik, fill: P.red }); txt('ITEM IN', 0, -540, { size: 40, fam: FONT.uik, fill: P.red }); txt('BAGGING AREA', 0, -490, { size: 40, fam: FONT.uik, fill: P.red });
  txt('Please wait for assistance…', 0, -430, { size: 22, fam: FONT.ui, fill: '#666' });
  seg(0, -680, 0, -760, '#777', 8); ell(0, -780, 34, 28); fs(flash ? '#FF3B3B' : '#8A1C1C', P.ink, 5);
  rr(-190, -360, 380, 90, 12); fs('#2A3342', P.ink, 6); rr(-120, -345, 240, 60, 8); fs('#6FE3FF', null);
  rr(-60, -250, 120, 40, 8); fs('#111', null);
  pop();
  dataFountain(t, LS('verse1', 2) + 0.15, 5, 70, 700, 1040, { ang: -Math.PI / 2 - 0.25, spread: 0.75, sp: 1500, g: 1300, rate: 22, s: 0.9 });
  // shopper scanning the chook
  aussie(260, 1500, 0.8, { mood: t > LS('verse1', 3) ? 'shock' : 'annoyed', mouth: singing(t), armR: [1.4, -0.2], armL: [0.3, 0.2], holdR: (hx, hy) => emo('🍗', hx + 10, hy - 30, 110), look: [1, -0.5] });
  if (Math.floor(t * 3) % 2 && t < LS('verse1', 3)) txt('BEEP!', 470, 1010, { size: 50, fam: FONT.pop, fill: P.red, stroke: '#fff', sw: 10, rot: -0.2 });
  // counter
  const n = Math.floor(13500000 * ease.out(prog(LS('verse1', 2) + 0.2, LE('verse1', 3), t)));
  push(540, 420 + bob(t, 6)); rr(-430, -90, 860, 180, 26); fs(P.ink, '#fff', 6);
  txt('CUSTOMERS AFFECTED', 0, -46, { size: 34, fam: FONT.uik, fill: P.gold });
  txt(n.toLocaleString('en-AU'), 0, 26, { size: 86, fam: FONT.pop, fill: '#fff' }); pop();
  if (t > LS('verse1', 3) + 0.5) stamp('HALF THE COUNTRY', 540, 600, t, LS('verse1', 3) + 0.5, { size: 54, bg: '#fff', rot: 0.08 });
}, { shakes: [] });
shake(LS('verse1', 3) + 0.5, 0.7);

// Points for the Christmas ham
function ham(x, y, s, t) {
  push(x, y, s, -0.25 + Math.sin(t * 2) * 0.05);
  rr(150, -34, 150, 68, 34); fs('#FFF7E8', P.ink, 6); circ(300, -34, 30); fs('#FFF7E8', P.ink, 6); circ(300, 34, 30); fs('#FFF7E8', P.ink, 6);
  c.beginPath(); c.moveTo(150, -60); for (let i = 0; i < 6; i++) c.lineTo(130 + (i % 2) * 30, -60 + i * 24); c.lineTo(150, 60); fs('#fff', P.ink, 4);
  ell(-20, 0, 200, 150); fs('#E8735A', P.ink, 8);
  c.save(); ell(-20, 0, 200, 150); c.clip(); ell(-30, -20, 180, 120); c.fillStyle = '#F29A6B'; c.fill();
  c.strokeStyle = 'rgba(140,50,30,0.55)'; c.lineWidth = 5; for (let i = -6; i < 8; i++) { seg(-220 + i * 50, -160, -20 + i * 50, 160, 'rgba(140,50,30,0.45)', 5); seg(-20 + i * 50, -160, -220 + i * 50, 160, 'rgba(140,50,30,0.45)', 5); }
  for (let i = -4; i < 5; i++) for (let j = -3; j < 4; j++) { circ(-20 + i * 50, j * 50 + (i % 2) * 25, 6); c.fillStyle = '#5A2A16'; c.fill(); }
  c.restore(); ell(-20, 0, 200, 150); fs(null, P.ink, 8);
  push(-110, -120, 1, -0.3); rr(-40, -16, 80, 32, 10); fs(P.red, P.ink, 4); emo('🎄', 0, -40, 60); pop();
  pop();
}
scene(LS('verse1', 4), LS('verse1', 6), (t, lt) => {
  burstBg(t, '#D62839', '#BA1F33', W / 2, 700, 20, 0.15);
  for (let i = 0; i < 14; i++) { const x = (i * 83 + t * 30) % (W + 100) - 50, y = (i * 211 + t * 120) % H; emo(i % 2 ? '✨' : '⭐', x, y, 40, 0, 0.7); }
  // tinsel
  c.beginPath(); for (let x = -60; x <= W + 60; x += 30) c.lineTo(x, 110 + Math.sin(x * 0.02) * 30); c.strokeStyle = P.gold; c.lineWidth = 22; c.stroke();
  const tPoints = LS('verse1', 4), tHam = WS('verse1', 5, -1);
  // loyalty card
  push(540, 420 + bob(t, 6), popIn(t, tPoints + 0.05), Math.sin(t * 2) * 0.05);
  rr(-300, -180, 600, 360, 30); fs('#FF8A1F', P.ink, 8); rr(-250, -100, 90, 70, 12); fs(P.gold, P.ink, 4);
  txt('★ REWARDS', 60, -110, { size: 60, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 10 });
  txt('MEMBER SINCE 2009', 0, 90, { size: 30, fam: FONT.uik, fill: P.ink }); txt('•••• •••• •••• 4242', 0, 140, { size: 32, fam: FONT.uib, fill: P.ink });
  pop();
  // progress bar to the ham
  const pts = Math.floor(lerp(1203, 1999, ease.out(prog(tPoints + 0.2, tHam, t))));
  const glitch = t > LE('verse1', 5) - 0.1;
  push(540, 760);
  rr(-440, -70, 880, 140, 70); fs('#fff', P.ink, 7);
  rr(-425, -55, 850 * (glitch ? 0.02 : pts / 2000), 110, 55); fs(glitch ? P.red : P.green, null);
  txt(glitch ? 'ERROR: POINTS NOT FOUND' : `${pts.toLocaleString('en-AU')} / 2,000 PTS`, 0, 4, { size: 52, fam: FONT.pop, fill: glitch ? P.red : P.ink, stroke: '#fff', sw: 10 });
  pop();
  ham(600, 1080 + Math.sin(t * 3) * 10, 0.8 * popIn(t, tHam - 0.6), t);
  if (t > tHam) { for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + t; emo('✨', 600 + Math.cos(a) * 280, 1080 + Math.sin(a) * 200, 50); } txt('SO CLOSE!', 820, 880, { size: 60, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 12, rot: 0.2, sc: popIn(t, tHam) }); }
  aussie(200, 1560, 0.62, { mood: glitch ? 'shock' : 'happy', mouth: singing(t), armL: [2.5, 0.4], armR: [2.5, 0.4], look: [1, -1] });
});

// The stranger on the internet
scene(LS('verse1', 6), LS('pre', 0), (t, lt) => {
  fillAll('#0A0F1E');
  c.save(); c.font = F(30, FONT.uik); c.textAlign = 'center';
  for (let i = 0; i < 22; i++) { const x = 25 + i * 50; for (let j = 0; j < 14; j++) { const y = ((t * (160 + (i * 37) % 120) + j * 150 + i * 70) % (H + 150)) - 50; c.fillStyle = `rgba(80,255,140,${0.06 + 0.12 * ((j + i) % 3) / 2})`; c.fillText(rnd(i * 13 + j + Math.floor(t * 4)) > 0.5 ? '1' : '0', x, y); } }
  c.restore();
  const t0 = LS('verse1', 6), tWho = WS('verse1', 7, -2);
  // dossier
  push(540, 580, popIn(t, t0 + 0.05));
  cardUI(-440, -320, 880, 640, { head: '🔍 WHO_IS_THIS.EXE', headCol: '#1E8F4E' });
  push(-260, 60); rr(-130, -150, 260, 300, 18); fs('#9FD3F0', P.ink, 6); c.save(); rr(-130, -150, 260, 300, 18); c.clip(); aussie(0, 420, 0.62, { mood: 'happy' }); c.restore(); pop();
  const fields = ['NAME', 'BIRTHDAY', 'HOME ADDRESS', 'FOOTY TEAM', 'BANK PIN'];
  fields.forEach((fl, i) => { const ft = t0 + 0.35 + i * 0.4; txt(fl, -90, -110 + i * 66, { size: 40, fam: FONT.uik, fill: P.ink, align: 'left' }); tick(330, -112 + i * 66, 0.9, t > ft ? t - ft : 0); });
  pop();
  if (t > tWho) stamp('100% MATCH', 540, 760, t, tWho, { size: 80, rot: -0.12, bg: 'rgba(255,255,255,0.9)' });
  // hacker
  const cackle = t > tWho ? Math.abs(Math.sin(t * 14)) : Math.abs(Math.sin(t * 5)) * 0.2;
  ibis(330, 1340 + Math.sin(t * 20) * (t > tWho ? 4 : 0), 0.95, { hood: true, open: cackle, peck: 0.15 });
  laptop(720, 1300, 1.25, null);
  c.save(); c.globalAlpha *= 0.25 + 0.1 * Math.sin(t * 9); const g = c.createRadialGradient(720, 1100, 0, 720, 1100, 400); g.addColorStop(0, '#5CFF8F'); g.addColorStop(1, 'rgba(92,255,143,0)'); c.fillStyle = g; c.fillRect(300, 700, 840, 800); c.restore();
  if (t > tWho) txt('HEH HEH HEH', 330, 930, { size: 48, fam: FONT.pop, fill: '#5CFF8F', stroke: P.ink, sw: 10, rot: -0.1, sc: popIn(t, tWho) });
  // reaction bubble
  if (t > WS('verse1', 7, 0)) { const k = popIn(t, WS('verse1', 7, 0)); push(880, 1160, k); circ(0, 0, 150); fs(P.gold, P.ink, 8); c.save(); circ(0, 0, 142); c.clip(); aussie(0, 360, 0.75, { mood: 'shock', ...POSE.headclutch }); c.restore(); pop(); }
});

// ===== PRE-CHORUS =====
scene(LS('pre', 0), LS('pre', 2), (t, lt) => {
  vgrad('#E9EEF7', '#C7D2E6');
  c.save(); c.globalAlpha *= 0.06; for (let r = 0; r < 20; r++) for (let k = 0; k < 4; k++) txt('TRUST', 130 + k * 280 + (r % 2) * 140, 80 + r * 95, { size: 40, fam: FONT.uik, fill: P.navy }); c.restore();
  const t0 = LS('pre', 0), tE = WS('pre', 1, 0), tS = WS('pre', 1, 1);
  push(540, 600, popIn(t, t0), -0.03);
  rr(-380, -330, 760, 660, 12); fs('#fff', P.ink, 7);
  txt('MEDIA RELEASE', 0, -260, { size: 54, fam: FONT.uik, fill: P.navy });
  seg(-320, -215, 320, -215, P.navy, 5);
  txt('We take your privacy', 0, -150, { size: 44, fam: FONT.uib, fill: P.ink });
  c.fillStyle = '#C9D0DC'; for (let i = 0; i < 8; i++) c.fillRect(-310, -80 + i * 46, i === 7 ? 300 : 620, 18);
  pop();
  if (t > tE) stamp('EXTREMELY', 540, 640, t, tE, { size: 104, rot: -0.14, col: P.red, bg: 'rgba(255,255,255,0.85)' });
  if (t > tS) stamp('SERIOUSLY', 540, 830, t, tS, { size: 112, rot: 0.08, col: P.red, bg: 'rgba(255,255,255,0.85)' });
  // the spokesperson at a desk, very serious
  suit(540, 1420, 1.0, { talk: singing(t) * 0.3, mood: 'serious', look: Math.sin(t * 1.5) });
  rr(-60, 1300, W + 120, 400, 0); fs('#7A4E2E', P.ink, 8); c.fillStyle = '#6A4227'; c.fillRect(-60, 1340, W + 120, 30);
  emo('☕', 200, 1260, 110); push(860, 1290); rr(-110, -24, 220, 48, 8); fs(P.gold, P.ink, 5); txt('VERY SERIOUS', 0, 2, { size: 26, fam: FONT.uik, fill: P.ink }); pop();
});
shake(WS('pre', 1, 0), 0.9); shake(WS('pre', 1, 1), 1.1);

// Free data sizzle
scene(LS('pre', 2), 42.9, (t, lt) => {
  skyBg('#4FC3F7', '#BDEBFF', 1250);
  cloud(200, 260 + Math.sin(t) * 6, 0.9); cloud(860, 380, 0.7);
  ground(1250, P.grass);
  for (let i = 0; i < 30; i++) seg((i * 97) % W, 1300 + (i * 53) % 250, (i * 97) % W + 10, 1280 + (i * 53) % 250, P.dgrass, 5);
  // gazebo
  seg(140, 1250, 140, 640, '#aaa', 12); seg(940, 1250, 940, 640, '#aaa', 12);
  c.beginPath(); c.moveTo(90, 640); c.lineTo(540, 430); c.lineTo(990, 640); c.closePath(); fs(P.red, P.ink, 8);
  c.save(); c.beginPath(); c.moveTo(90, 640); c.lineTo(540, 430); c.lineTo(990, 640); c.closePath(); c.clip(); c.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(540, 430); c.lineTo(90 + i * 100, 640); c.lineTo(140 + i * 100, 640); c.closePath(); c.fill(); } c.restore();
  c.beginPath(); c.moveTo(90, 640); c.lineTo(540, 430); c.lineTo(990, 640); c.closePath(); fs(null, P.ink, 8);
  push(540, 700 + Math.sin(t * 3) * 4); rr(-420, -60, 840, 120, 18); fs(P.gold, P.ink, 7); txt('FREE DATA SIZZLE 🌭', 0, 4, { size: 66, fam: FONT.pop, fill: P.red, stroke: P.ink, sw: 4, maxW: 790 }); pop();
  // CEO at the barbie
  suit(540, 1060, 0.78, { talk: singing(t) * 0.5, mood: 'calm', apron: true, arm: 0.5 + Math.sin(t * 6) * 0.5 });
  rr(250, 1010, 580, 70, 10); fs('#333', P.ink, 7); seg(300, 1080, 300, 1250, '#333', 12); seg(780, 1080, 780, 1250, '#333', 12);
  for (let i = 0; i < 6; i++) { rr(290 + i * 85, 990, 70, 26, 13); fs('#A0522D', P.ink, 4); }
  for (let i = 0; i < 5; i++) { const a = (t * 0.6 + i / 5) % 1; c.save(); c.globalAlpha *= 0.5 * (1 - a); circ(330 + i * 110 + Math.sin(a * 6 + i) * 30, 980 - a * 400, 30 + a * 40); fs('#ddd', null); c.restore(); }
  // queue of bin chickens collecting data snags
  for (let i = 0; i < 7; i++) {
    const x = 1250 - ((t - LS('pre', 2)) * 300 + i * 260) % 1700; if (x < -250 || x > 1300) continue;
    const got = x < 560;
    ibis(x, 1420 + (i % 2) * 40, 0.72, { hood: i % 3 !== 1, flip: true, walk: t * 11 + i });
    if (got) { push(x - 140, 1150 + (i % 2) * 40, 0.75, -0.3); rr(-70, -22, 140, 44, 20); fs('#F5D7A1', P.ink, 4); idCard(0, -6, 0.55, 0); c.beginPath(); c.moveTo(-50, -14); for (let k = 0; k < 6; k++) c.lineTo(-50 + k * 20, -24 + (k % 2) * 10); fs(null, P.red, 6); pop(); }
  }
  push(170, 1110, 1, -0.06); rr(-120, -90, 240, 180, 10); fs('#2B2B2B', '#8B5A2B', 12); txt('SNAGS $0', 0, -40, { size: 30, fam: FONT.hand, fill: '#fff' }); txt('DATA $0', 0, 0, { size: 30, fam: FONT.hand, fill: '#fff' }); txt('everything', 0, 36, { size: 22, fam: FONT.hand, fill: P.gold }); txt('must go!', 0, 64, { size: 22, fam: FONT.hand, fill: P.gold }); pop();
  const tFree = WS('pre', 3, -1);
  if (t > tFree) { push(800, 420, popIn(t, tFree), 0.15); starburst(0, 0, 200, 150, 16, P.gold, t * 0.5); txt('FREE!', 0, 6, { size: 110, fam: FONT.pop, fill: P.red, stroke: P.ink, sw: 14 }); pop(); }
});
shake(WS('pre', 3, -1), 0.6);

// ===== CHORUS (shared) =====
function chorusMain(sec, xmas) {
  return (t, lt) => {
    burstBg(t, xmas ? '#C8102E' : P.green, xmas ? '#0B7A3B' : P.gold, W / 2, 900, 22, 0.25);
    dots('#000', 0.07);
    if (xmas) { c.beginPath(); for (let x = -60; x <= W + 60; x += 30) c.lineTo(x, 70 + Math.sin(x * 0.03) * 26); c.strokeStyle = '#2B2B2B'; c.lineWidth = 5; c.stroke(); for (let i = 0; i < 20; i++) { const x = i * 58 + 10; circ(x, 82 + Math.sin(x * 0.03) * 26, 14); fs([P.red, P.gold, '#3DDC84', P.ocean][(i + Math.floor(t * 4)) % 4], P.ink, 3); } }
    rainData(t, xmas ? 50 : 30, 12, 420, 0.55);
    const w = [['HACKED', WS(sec, 0, 2), 330, 150, P.gold], ['AGAIN,', WS(sec, 0, 3), 490, 150, '#fff'], ['MATE!', WS(sec, 0, 4), 650, 170, P.gold]];
    const again2 = WS(sec, 1, 3);
    for (const [s, t0, y, sz, col] of w) { if (t < t0) continue; const k = lerp(2.2, 1, ease.out(clamp((t - t0) / 0.13))) * (1 + beat(t) * 0.05); shout(s, 540, y, sz, { fill: col, sc: k, rot: Math.sin(t * 3 + y) * 0.04 }); }
    // bin chickens popping up either side
    for (const [side, ph] of [[-1, 0], [1, 1.7]]) { const u = popIn(t, LS(sec, 0) + 0.3 + ph * 0.2, 0.5); const yy = lerp(1700, 1340, u) + bob(t, 14); ibis(side < 0 ? 130 : 950, yy, 0.8, { hood: true, flip: side > 0, open: Math.abs(Math.sin(t * 8 + ph)) * 0.6, santa: xmas }); }
    const despair = t > again2;
    aussie(540, 1330 + bob(t, 16), 0.92, { mood: despair ? 'shock' : 'sing', mouth: singing(t), ...(despair ? POSE.headclutch : { armL: [2.2 + Math.sin(t * 9) * 0.2, 0.4], armR: [2.2 - Math.sin(t * 9) * 0.2, 0.4] }), santa: xmas, squash: 1 - beat(t) * 0.05 });
    if (t > again2) stamp('AGAIN!', 830, 930, t, again2, { size: 90, rot: 0.22, bg: '#fff' });
  };
}
scene(42.9, LS('chorus1', 2), chorusMain('chorus1', false), { pulse: true });
shake(WS('chorus1', 1, 3), 1);

// Clones: a million brand-new friends
scene(LS('chorus1', 2), LS('chorus1', 4), (t, lt) => {
  burstBg(t, P.ocean, '#0B7CC0', W / 2, 820, 20, 0.2);
  const t0 = LS('chorus1', 2), tf = WS('chorus1', 3, -1);
  const zoom = lerp(1.25, 0.42, ease.inOut(prog(t0 + 0.4, tf + 0.3, t)));
  const n = Math.floor(Math.pow(prog(t0 + 0.2, tf + 0.2, t), 1.6) * 520);
  const cells = []; for (let gx = -14; gx <= 14; gx++) for (let gy = -12; gy <= 12; gy++) cells.push([gx, gy, Math.hypot(gx, gy * 1.2) + rnd(gx * 31 + gy) * 0.5]);
  cells.sort((a, b) => a[2] - b[2]);
  push(540, 900, zoom);
  for (let i = cells.length - 1; i >= 0; i--) {
    const [gx, gy] = cells[i]; if (i === 0) continue; if (i > n) continue;
    const appear = t0 + 0.2 + Math.pow(i / 520, 1 / 1.6) * (tf - t0);
    const k = popIn(t, appear, 0.25);
    drawSprite(cloneSprite(i % 6), gx * 150 + (gy % 2) * 75, gy * 190 + 120 + bob(t + i * 0.05, 10), 0.75 * k);
  }
  pop();
  aussie(540, 900 + 120 * zoom + bob(t, 12), 0.62 * zoom * 1.3, { mood: 'sing', mouth: singing(t), ...POSE.cheer });
  push(540, 300 + bob(t, 6)); rr(-360, -70, 720, 140, 70); fs('#fff', P.ink, 8);
  txt(`👥 FRIENDS: ${Math.floor(lerp(1, 1000000, Math.pow(prog(t0, tf + 0.2, t), 3))).toLocaleString('en-AU')}`, 0, 6, { size: 58, fam: FONT.pop, fill: P.ocean, maxW: 660 }); pop();
  for (let i = 0; i < 4; i++) { const nt = t0 + 0.5 + i * 0.7; const d = t - nt; if (d < 0 || d > 0.68) continue; push(540, 460 + (d < 0.15 ? (1 - d / 0.15) * -60 : 0)); alpha(clamp(d / 0.1) * clamp((0.68 - d) / 0.12)); rr(-390, -45, 780, 90, 20); fs('rgba(255,255,255,0.95)', P.ink, 5); txt(['Bin Chicken 2847 accepted your request', 'xX_h4ck3r_Xx wants to be friends', 'A guy in a hoodie followed you', 'Unknown (Singapore) poked you'][i], 0, 2, { size: 32, fam: FONT.uib, fill: P.ink, maxW: 740 }); pop(); }
}, { pulse: true });

// DOB + address leaked
function leakedScene(sec) {
  return (t, lt) => {
    fillAll('#16B8A6'); dots('#fff', 0.15, 50, 7, t * 30, t * 30);
    const tB = WS(sec, 4, -1), tA = WS(sec, 5, -1), t0 = LS(sec, 4), t1 = LS(sec, 5);
    push(540, 280); rr(-300, -50, 600, 100, 50); fs(P.ink, null); txt('CONFIDENTIAL FILE', 0, 4, { size: 48, fam: FONT.pop, fill: P.gold }); pop();
    push(320, 760, popIn(t, t0), wob(t, 0.5, 0.05)); cake(0, 0, 0.95, t); pop();
    push(320, 870, popIn(t, t0 + 0.15)); rr(-210, -36, 420, 72, 14); fs('#fff', P.ink, 5); txt('DATE OF BIRTH', 0, 2, { size: 40, fam: FONT.uik, fill: P.ink }); pop();
    if (t > tB) stamp('LEAKED', 790, 720, t, tB, { size: 90, rot: 0.18, bg: '#fff' });
    push(740, 1290, popIn(t, t1)); house(0, 0, 0.62); pin(0, -360 - Math.abs(Math.sin(t * 6)) * 40, 1.1); pop();
    push(740, 1330, popIn(t, t1 + 0.15)); rr(-210, -36, 420, 72, 14); fs('#fff', P.ink, 5); txt('HOME ADDRESS', 0, 2, { size: 40, fam: FONT.uik, fill: P.ink }); pop();
    if (t > tA) stamp('LEAKED', 300, 1150, t, tA, { size: 90, rot: -0.18, bg: '#fff' });
    ibis(-30 + popIn(t, t0 + 0.6) * 130, 1020, 0.6, { hood: true, peck: -0.1 }); emo('🔭', 120, 820, 90, -0.4, popIn(t, t0 + 0.8));
  };
}
scene(LS('chorus1', 4), LS('chorus1', 6), leakedScene('chorus1'), { pulse: true });
shake(WS('chorus1', 4, -1), 0.8); shake(WS('chorus1', 5, -1), 0.8);

// Export (in a box) + selling for much less
function priceTag(x, y, s, rot, label, col = P.gold) {
  push(x, y, s, rot); seg(0, -140, 0, -80, '#555', 4);
  c.beginPath(); c.moveTo(-120, -80); c.lineTo(80, -80); c.lineTo(140, 0); c.lineTo(80, 80); c.lineTo(-120, 80); c.closePath(); fs(col, P.ink, 7); circ(90, 0, 12); fs('#fff', P.ink, 4);
  txt(label, -20, 6, { size: 70, fam: FONT.pop, fill: P.red, stroke: P.ink, sw: 3, maxW: 190 }); pop();
}
scene(LS('chorus1', 6), 59.6, (t, lt) => {
  skyBg('#6FD0F6', '#DDF6FF', 1150);
  cloud(180, 300, 0.8); cloud(900, 220, 0.6);
  ship(1500 - ease.inOut(prog(57.3, 59.6, t)) * 420, 1150, 0.9, t);
  waves(1150, t, '#0A8FD1', '#58C2F0', 14);
  rr(-60, 1260, 760, 700, 0); fs('#9C7A54', P.ink, 7); for (let i = 0; i < 8; i++) seg(i * 100, 1260, i * 100, H, '#7D5F40', 4);
  const t0 = LS('chorus1', 6), tExp = WS('chorus1', 6, -1), tLess = WS('chorus1', 7, -1);
  const lift = ease.inOut(prog(57.9, 59.4, t));
  const hookY = t < 57.6 ? -400 : lerp(-400, 980, ease.out(prog(57.6, 57.9, t))) - lift * 1700;
  const drop = ease.out(clamp((t - t0) / 0.35));
  const bx = 360, by = lerp(-500, 1300, drop) - lift * 1700;
  // box with our Aussie inside
  push(bx, by);
  aussie(0, -40 + Math.max(0, 1 - drop) * 0, 0.66, { mood: t > tLess ? 'annoyed' : 'shock', mouth: singing(t), armL: [2.4, 0.3], armR: [2.4, 0.3] });
  rr(-230, -320, 460, 320, 10); fs('#C8955A', P.ink, 8);
  poly([[-230, -320], [-280, -380], [-30, -380], [0, -320]]); fs('#B5824A', P.ink, 6); poly([[230, -320], [280, -380], [30, -380], [0, -320]]); fs('#B5824A', P.ink, 6);
  seg(-230, -300, 230, -300, '#A87843', 5);
  txt('PRODUCT OF', 0, -250, { size: 34, fam: FONT.sign, fill: P.ink }); txt('AUSTRALIA 🇦🇺', 0, -205, { size: 40, fam: FONT.sign, fill: P.ink });
  txt('↑ THIS WAY UP ↑', 0, -40, { size: 28, fam: FONT.uik, fill: P.ink });
  if (t > tExp) stamp('EXPORT', 0, -130, t, tExp, { size: 74, rot: -0.12, col: P.red });
  pop();
  if (t < 57.9) { if (t > 57.6) crane(1100, 1300, 1, hookY - 1300 + 380, t); }
  else { crane(1100, 1300 - lift * 0, 1, by - 1300 - 360 - 30 + 380, t); }
  // price tag
  if (t > LS('chorus1', 7) - 0.1) {
    const seq = [[LS('chorus1', 7), '$99.99'], [LS('chorus1', 7) + 0.45, '$9.99'], [LS('chorus1', 7) + 0.9, '$0.99'], [tLess, '2¢']];
    let lab = seq[0][1], last = seq[0][0]; for (const [st, l] of seq) if (t >= st) { lab = l; last = st; }
    priceTag(bx + 330, by - 200, 1.0 * (1 + Math.exp(-(t - last) * 10) * 0.25), Math.sin(t * 4) * 0.15, lab);
    if (t > tLess) { push(800, 560, popIn(t, tLess), -0.12); starburst(0, 0, 230, 170, 18, P.red, t * 0.4); txt('MUCH', 0, -40, { size: 80, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 12 }); txt('LESS!', 0, 50, { size: 90, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 12 }); pop(); }
  }
  if (t > 58.4) txt('BWAAAMP!', 900, 900, { size: 70, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 12, rot: -0.1, sc: popIn(t, 58.4) });
}, { pulse: true });
shake(WS('chorus1', 6, -1), 0.7); shake(WS('chorus1', 7, -1), 0.8);

// ===== VERSE 2: the post =====
function street(t, y = 1330) {
  skyBg('#73D0F5', '#D9F4FF', y);
  for (let i = 0; i < 4; i++) { push(100 + i * 300, y - 40, 0.42); house(0, 0, 1, { wall: ['#E9C79A', '#F2E1C2', '#D9B48F', '#EFD5B0'][i], roof: ['#B8432F', '#5D6D7E', '#A04030', '#7B8D5E'][i] }); pop(); }
  gumTree(980, y - 30, 0.5);
  c.fillStyle = '#9AA0A8'; c.fillRect(-60, y - 40, W + 120, 40); seg(-60, y - 40, W + 60, y - 40, P.ink, 6);
  c.fillStyle = '#4A4E57'; c.fillRect(-60, y, W + 120, H - y + 60);
  for (let i = 0; i < 8; i++) { c.fillStyle = '#fff'; c.fillRect(((i * 180 - t * 0) % (W + 180)) - 60, y + 230, 100, 16); }
}
scene(59.6, LS('verse2', 2), (t, lt) => {
  street(t);
  const tTr = WS('verse2', 0, -1), tEx = WS('verse2', 1, -1);
  const x = lerp(-500, 560, ease.out(prog(59.6, 60.9, t)));
  if (t > tTr) for (let i = 0; i < 6; i++) { const a = ((t - tTr) * 0.9 + i / 6) % 1; c.save(); c.globalAlpha *= 0.7 * (1 - a); circ(x + 290 + a * 120, 1180 - a * 300, 30 + a * 60); fs('#888', null); c.restore(); }
  van(x, 1420 + (t < 60.9 ? Math.sin(t * 30) * 3 : 0), 1.0, { doors: t > tEx ? ease.back(clamp((t - tEx) / 0.3)) : 0, wheel: x / 60 });
  if (t > tTr) bubble('UH OH', x + 300, 900, { size: 50, tx: x + 280, ty: 1080, sc: popIn(t, tTr) });
  if (t > tEx) dataFountain(t, tEx + 0.05, 21, 40, x - 360, 1250, { ang: -Math.PI * 0.8, spread: 0.5, sp: 1300, g: 1200, rate: 20 });
  if (t > tEx + 0.3) stamp('PRIVATE FILES', 540, 520, t, tEx + 0.3, { size: 70, bg: '#fff', rot: -0.08 });
});
shake(WS('verse2', 1, -1), 0.7);

scene(LS('verse2', 2), LS('verse2', 4), (t, lt) => {
  fillAll('#2B59C3'); speedLines(t, '#fff', 0.35, 30);
  const tNob = LS('verse2', 3);
  // speedo
  push(540, 560, popIn(t, LS('verse2', 2)));
  c.beginPath(); c.arc(0, 0, 300, Math.PI, TAU); c.closePath(); fs('#fff', P.ink, 8);
  for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; seg(Math.cos(a) * 250, Math.sin(a) * 250, Math.cos(a) * 285, Math.sin(a) * 285, i > 7 ? P.red : P.ink, 7); }
  c.save(); c.beginPath(); c.arc(0, 0, 240, Math.PI * 1.75, TAU); c.lineTo(0, 0); c.closePath(); c.fillStyle = 'rgba(230,57,70,0.3)'; c.fill(); c.restore();
  const na = Math.PI + Math.min(1.02, ease.out(prog(LS('verse2', 2), LS('verse2', 2) + 0.8, t))) * Math.PI + Math.sin(t * 40) * 0.03;
  seg(0, 0, Math.cos(na) * 230, Math.sin(na) * 230, P.red, 12); circ(0, 0, 26); fs(P.ink, null);
  txt('DATA EXIT SPEED', 0, -110, { size: 34, fam: FONT.uik, fill: P.ink }); txt('LUDICROUS', 200, -270, { size: 30, fam: FONT.pop, fill: P.red, rot: 0.5 });
  pop();
  // bin chicken legging it with files
  for (let i = 0; i < 3; i++) { const x = ((t - LS('verse2', 2)) * 1400 + i * 600) % 1900 - 400; ibis(x, 1250 - i * 0, 0.8, { hood: true, walk: t * 30 + i, peck: -0.1 }); for (let k = 0; k < 3; k++) folder(x - 80, 1000 - k * 70, 0.7, -0.1, 'DATA'); }
  if (t < tNob) { push(540, 1000); rr(-200, -50, 400, 100, 50); fs(P.gold, P.ink, 6); txt('⏱ 0.0003 SEC', 0, 4, { size: 50, fam: FONT.pop, fill: P.ink }); pop(); }
  if (t > tNob) {
    fillAll('rgba(43,89,195,0.5)');
    push(540, 640, popIn(t, tNob)); rr(-470, -130, 940, 260, 40); fs('#fff', P.ink, 8); txt('¯\\_(ツ)_/¯', 0, 10, { size: 130, fam: FONT.uik, fill: P.ink }); pop();
    for (const side of [-1, 1]) ibis(540 + side * 300, 1300, 0.8, { vest: true, glasses: true, flip: side > 0, wing: 0.9 });
    txt('??', 540, 1010, { size: 110, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 14, sc: popIn(t, tNob + 0.2) });
  }
});

// The door: "Sorry we missed you"
scene(LS('verse2', 4), LS('verse2', 6), (t, lt) => {
  skyBg('#7DD3F7', '#DDF5FF', 1240);
  sun(900, 200, 80, t);
  ground(1240, P.grass);
  c.fillStyle = '#C9B79C'; poly([[480, 1240], [600, 1240], [700, 1700], [380, 1700]]); c.fill();
  const tDoor = WS('verse2', 5, -1), t0 = LS('verse2', 4);
  push(540, 1240, 1);
  house(0, 0, 1.0, { door: 1, person: () => aussie(0, -2, 0.33, { mood: t > tDoor - 0.3 ? 'annoyed' : 'happy', mouth: singing(t), ...POSE.cross, look: [1, 0] }) });
  pop();
  // van zooms past
  const vx = lerp(-700, 1900, prog(t0 + 0.2, t0 + 1.4, t));
  if (t > t0 + 0.1 && t < t0 + 1.6) { van(vx, 1640, 0.6, { wheel: vx / 30 }); speedLines(t, '#fff', 0.5, 8); }
  // card flutters down
  const ct = t0 + 0.7; if (t > ct) { const u = clamp((t - ct) / 1.0); push(600 + Math.sin(u * 9) * 60, lerp(1300, 1560, u), 0.6, Math.sin(u * 7) * 0.5); rr(-90, -60, 180, 120, 8); fs('#FFE08A', P.ink, 5); txt('SORRY!', 0, 0, { size: 34, fam: FONT.pop, fill: P.red }); pop(); }
  // close-up of the card
  const cu = t0 + 1.25;
  if (t > cu) {
    push(540, 470, popIn(t, cu), -0.06);
    rr(-420, -220, 840, 440, 24); fs('#FFE08A', P.ink, 8);
    txt('SORRY WE MISSED YOU!', 0, -140, { size: 56, fam: FONT.pop, fill: P.red, maxW: 760 });
    txt('We tried to deliver your parcel', 0, -60, { size: 34, fam: FONT.uib, fill: P.ink });
    txt('but nobody was home.', 0, -16, { size: 34, fam: FONT.uib, fill: P.ink });
    rr(-330, 50, 50, 50, 8); fs('#fff', P.ink, 5); txt('✓', -305, 78, { size: 46, fam: FONT.uik, fill: P.green });
    txt('Didn’t even knock', -260, 76, { size: 36, fam: FONT.hand, fill: P.ink, align: 'left' });
    txt('— Your Postie', 200, 160, { size: 34, fam: FONT.hand, fill: P.ink });
    pop();
  }
  if (t > tDoor) bubble("I'M LITERALLY\nSTANDING HERE!", 760, 860, { size: 50, tx: 590, ty: 1040, sc: popIn(t, tDoor) });
});

// Express to Singapore
scene(LS('verse2', 6), 73.66, (t, lt) => {
  fillAll('#0A7CC4');
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 5; for (let i = 0; i < 26; i++) { c.beginPath(); const y = i * 80 + 20; for (let x = -40; x < W + 40; x += 40) c.lineTo(x, y + Math.sin(x * 0.03 + t * 2 + i) * 10); c.stroke(); } c.restore();
  const m = { x: 540, y: 820, lon: 125, lat: -12, k: 15 };
  ausMap(m, { asia: true });
  const [sx, sy] = proj(151.21, -33.87, m), [gx, gy] = proj(103.82, 1.35, m);
  const cx = 640, cy = 330;
  const t0 = LS('verse2', 6) + 0.6, tSg = WS('verse2', 7, -1);
  const u = ease.inOut(prog(t0, tSg, t));
  const bz = (k) => [(1 - k) * (1 - k) * sx + 2 * (1 - k) * k * cx + k * k * gx, (1 - k) * (1 - k) * sy + 2 * (1 - k) * k * cy + k * k * gy];
  c.save(); c.setLineDash([22, 18]); c.lineDashOffset = -t * 80; c.beginPath(); for (let k = 0; k <= u; k += 0.02) { const [x, y] = bz(k); c.lineTo(x, y); } c.strokeStyle = P.gold; c.lineWidth = 10; c.stroke(); c.restore();
  pin(sx, sy, 0.6, P.gold);
  // your actual parcel: a snail
  emo('🐌', sx - 60, sy + 90, 90); push(sx - 60, sy + 170); rr(-170, -30, 340, 60, 14); fs('#fff', P.ink, 4); txt('YOUR ACTUAL PARCEL: 3-5 WEEKS', 0, 2, { size: 22, fam: FONT.uik, fill: P.ink, maxW: 320 }); pop();
  if (t < tSg + 0.05) { const [px, py] = bz(u); const [qx, qy] = bz(Math.min(1, u + 0.02)); const ang = Math.atan2(qy - py, qx - px); for (let i = 0; i < 5; i++) emo('🔥', px - Math.cos(ang) * (60 + i * 30), py - Math.sin(ang) * (60 + i * 30), 60 - i * 8, 0, 1 - i * 0.18); push(px, py, 1, ang * 0.2); rr(-70, -60, 140, 120, 10); fs('#C8955A', P.ink, 6); c.save(); rr(-70, -60, 140, 120, 10); c.clip(); aussie(0, 230, 0.32, { mood: 'shock' }); c.restore(); pop(); txt('EXPRESS ⚡', px, py - 110, { size: 46, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 10 }); }
  else { const k = popIn(t, tSg); pin(gx, gy, 0.9 * k, P.red); starburst(gx, gy - 60, 90 * k, 60 * k, 12, P.gold, t, 5); txt('SINGAPORE', gx + 30, gy + 60, { size: 54, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 10, sc: k }); push(540, 1230, k); rr(-360, -60, 720, 120, 60); fs(P.green, P.ink, 7); txt('DELIVERED ✓ 0.2 SECONDS', 0, 4, { size: 50, fam: FONT.pop, fill: '#fff', maxW: 660 }); pop(); }
});

// ===== VERSE 3: travel =====
scene(73.66, LS('verse3', 2), (t, lt) => {
  skyBg('#FFB86B', '#FFE3B8', 1300);
  ground(1300, '#B9BEC7');
  // shopfront
  rr(60, 300, 960, 1000, 10); fs('#1BA3A0', P.ink, 8);
  rr(110, 340, 860, 150, 16); fs('#fff', P.ink, 6); txt('TRAVEL AGENT ✈️', 540, 418, { size: 72, fam: FONT.sign, fill: '#E8590C', maxW: 800 });
  rr(110, 540, 520, 560, 10); fs('#C9F1FF', P.ink, 7);
  const posters = [['BALI', '🌴', '$499*', 160, 580], ['PARIS', '🗼', '$999*', 390, 580], ['FIJI', '🏝️', '$599*', 160, 830], ['JAPAN', '🗻', '$899*', 390, 830]];
  for (const [nm, e, pr, x, y] of posters) { rr(x, y, 210, 230, 8); fs('#fff', P.ink, 5); emo(e, x + 105, y + 100, 90); txt(nm, x + 105, y + 30, { size: 30, fam: FONT.pop, fill: P.ocean }); txt(pr, x + 105, y + 190, { size: 34, fam: FONT.pop, fill: P.red }); }
  rr(690, 640, 260, 460, 10); fs('#7A4E2E', P.ink, 7);
  const tInc = WS('verse3', 0, -1), tAbr = LS('verse3', 1);
  // alarm
  if (t > tInc - 0.3) { const fl = Math.floor(t * 6) % 2; ell(820, 590, 50, 40); fs(fl ? P.red : '#7A1010', P.ink, 6); if (fl) { c.save(); c.globalAlpha *= 0.3; circ(820, 590, 160); fs(P.red, null); c.restore(); } stamp('INCIDENT', 540, 1180, t, tInc, { size: 76, rot: -0.1, bg: '#fff' }); }
  // passport escapes on a plane
  if (t > tAbr) {
    const u = prog(tAbr, LE('verse3', 1) + 0.4, t);
    const px = lerp(820, 1250, ease.in(u)), py = lerp(900, -100, ease.in(u));
    emo('✈️', px, py, 260, -0.35); passport(px - 20, py - 120, 0.4, { shades: true, wave: Math.sin(t * 10) });
    if (u < 0.5) bubble('SEE YA!', px - 260, py - 260, { size: 50, tx: px - 80, ty: py - 160, sc: popIn(t, tAbr) });
  } else passport(820, 1000 + Math.abs(Math.sin(t * 8)) * -20, 0.55, { mouth: 'o' });
});

scene(LS('verse3', 2), LS('verse3', 4), (t, lt) => {
  vgrad('#FF9A62', '#FFE1A8', -60, 950);
  sun(540, 700, 160, t);
  waves(880, t, '#14B8C8', '#7FE3EC', 12);
  c.fillStyle = '#F6D88F'; c.beginPath(); c.moveTo(-60, 1100); c.quadraticCurveTo(540, 1000, W + 60, 1080); c.lineTo(W + 60, H + 60); c.lineTo(-60, H + 60); c.closePath(); c.fill(); seg(-60, 1100, W + 60, 1080, P.ink, 0);
  palm(140, 1200, 1.1, Math.sin(t * 1.5)); palm(960, 1150, 0.8, Math.sin(t * 1.3 + 1));
  // sun lounger
  push(560, 1330); poly([[-260, 0], [140, 0], [260, -150], [220, -170], [120, -30], [-260, -30]]); fs('#fff', P.ink, 6);
  for (let i = 0; i < 4; i++) { c.save(); poly([[-260, 0], [140, 0], [260, -150], [220, -170], [120, -30], [-260, -30]]); c.clip(); c.fillStyle = P.ocean; c.fillRect(-250 + i * 120, -200, 50, 220); c.restore(); }
  seg(-220, 0, -220, 60, P.ink, 8); seg(120, 0, 120, 60, P.ink, 8); pop();
  passport(600, 1180, 0.62, { shades: true, hat: true, legs: false, wave: 0.3 });
  emo('🍹', 720, 1110, 100, 0.2);
  const tAff = LS('verse3', 3);
  push(260, 520, popIn(t, LS('verse3', 2) + 0.2), -0.12); rr(-200, -80, 400, 160, 20); fs('#fff', P.ink, 6); txt('5★ RESORT', 0, -30, { size: 44, fam: FONT.pop, fill: P.ocean }); txt('$14,999 / night', 0, 30, { size: 40, fam: FONT.pop, fill: P.red }); pop();
  if (t > tAff) {
    const k = popIn(t, tAff);
    push(800, 520, k); circ(0, 0, 180); fs('#FFE08A', P.ink, 8); c.save(); circ(0, 0, 172); c.clip(); fillAll('#FFE08A'); aussie(0, 420, 0.7, { mood: 'sad', mouth: singing(t), armL: [0.6, -0.8], armR: [0.9, -1.2], holdR: (hx, hy) => emo('👛', hx, hy - 20, 80) }); c.restore(); pop();
    for (let i = 0; i < 3; i++) { const a = (t * 0.8 + i / 3) % 1; emo('🦋', 840 + Math.sin(a * 8 + i) * 60, 560 - a * 300, 50, 0, 1 - a); }
    txt('$3.50', 800, 760, { size: 56, fam: FONT.pop, fill: P.red, stroke: '#fff', sw: 10, sc: k });
  }
});

// Split screen: passport touring vs mowing the lawn
scene(LS('verse3', 4), LS('verse3', 6), (t, lt) => {
  const bi = Math.max(0, beatIdx(t)); const spots = [['🗼', '#FFB3C7'], ['🗽', '#B5E8FF'], ['🏯', '#FFD8A8'], ['🗿', '#C9F2C7'], ['🏝️', '#9FE7F5'], ['🎡', '#E2C6FF']];
  const [em, bg] = spots[Math.floor(bi / 2) % spots.length];
  c.save(); poly([[-60, -60], [W + 60, -60], [W + 60, 800], [-60, 900]]); c.clip();
  fillAll(bg); dots('#fff', 0.35, 44, 8);
  emo(em, 380, 470, 200, wob(t, 1, 0.05)); passport(720, 500, 0.62, { shades: true, wave: Math.sin(t * 9) });
  emo('📸', 860, 330, 90, 0.2);
  push(540, 150); rr(-260, -46, 520, 92, 46); fs('#fff', P.ink, 6); txt('MY PASSPORT 😎', 0, 4, { size: 46, fam: FONT.pop, fill: P.ocean }); pop();
  c.restore();
  c.save(); poly([[-60, 800 + 10], [W + 60, 800 - 100 + 10], [W + 60, H + 60], [-60, H + 60]]); c.clip();
  skyBg('#8FDBFF', '#E1F7FF', 1200);
  sun(900, 900, 70, t);
  hillsHoist(170, 1210, 0.75, t * 0.6);
  for (let i = 0; i < 12; i++) { rr(-60 + i * 100, 1060, 18, 150, 4); fs('#E8D6B0', P.ink, 3); } c.fillStyle = '#E8D6B0'; c.fillRect(-60, 1100, W + 120, 14);
  ground(1210, P.grass); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#6CCB55' : '#55B443'; c.fillRect(-60, 1210 + i * 60, W + 120, 60); }
  const mx = 360 + Math.sin(t * 1.6) * 140;
  mower(mx + 290, 1350, 0.8, t);
  aussie(mx, 1350, 0.6, { mood: 'annoyed', mouth: singing(t), armL: [0.5, 0.2], armR: [1.35, 0.2], ...walkLegs(t, 10, 0.2), sweat: t * 1.3 });
  thermometer(960, 1120, 0.45, 0.85, '41°C');
  push(540, 935); rr(-200, -40, 400, 80, 40); fs(P.ink, null); txt('MEANWHILE… ME', 0, 3, { size: 40, fam: FONT.pop, fill: P.gold }); pop();
  c.restore();
  seg(-60, 900 + 10, W + 60, 800 - 100 + 10, P.ink, 16); seg(-60, 900 + 10, W + 60, 800 - 100 + 10, P.gold, 8);
});

// Postcard
scene(LS('verse3', 6), 87.88, (t, lt) => {
  fillAll('#F7EEDD'); dots('#E0CDA8', 0.6, 40, 5);
  const t0 = LS('verse3', 6), tFlip = WS('verse3', 7, 0);
  const fly = ease.out(clamp((t - t0) / 0.5));
  const flipU = prog(tFlip - 0.1, tFlip + 0.25, t), sx = Math.abs(Math.cos(flipU * Math.PI)), back = flipU > 0.5;
  push(lerp(1400, 540, fly), lerp(-300, 640, fly), 1, lerp(1.2, -0.06, fly)); c.scale(sx, 1);
  rr(-440, -290, 880, 580, 14); fs('#FFFDF7', P.ink, 8);
  if (!back) {
    c.save(); rr(-420, -270, 840, 540, 8); c.clip(); vgrad('#FF7E5F', '#FEB47B', 350, 930); c.restore();
    circ(0, 60, 150); fs('#FFE66D', null); c.save(); rr(-420, -270, 840, 540, 8); c.clip(); c.fillStyle = '#2EC4B6'; c.fillRect(-420, 120, 840, 160); c.restore();
    txt('GREETINGS', 0, -170, { size: 70, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 12 }); txt('FROM ANYWHERE', 0, -80, { size: 70, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 12 }); txt('BUT HERE', 0, 10, { size: 70, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 12 });
    palm(-300, 280, 0.45, 0);
  } else {
    seg(40, -240, 40, 240, '#ccc', 4); for (let i = 0; i < 4; i++) seg(80, -20 + i * 60, 400, -20 + i * 60, '#ccc', 3);
    rr(290, -250, 110, 130, 6); fs('#FFD8A8', P.ink, 4); passport(345, -185, 0.28, { shades: true, legs: false });
    circ(250, -180, 60); fs(null, 'rgba(200,40,40,0.6)', 5); txt('PAR AVION', 250, -180, { size: 20, fam: FONT.uik, fill: 'rgba(200,40,40,0.8)', rot: -0.3 });
    const lines = ['Having a ball!', 'Wish you were', 'here 😎', '', 'Love, your', 'passport xx'];
    lines.forEach((l, i) => txt(l, -390, -200 + i * 72, { size: 50, fam: FONT.hand, fill: '#2245A8', align: 'left' }));
    txt('To: You (at home)', 230, 10, { size: 32, fam: FONT.hand, fill: P.ink }); txt('mowing the lawn', 230, 70, { size: 32, fam: FONT.hand, fill: P.ink });
  }
  pop();
  aussie(540, 1560, 0.7, { mood: 'sad', mouth: singing(t), armL: [1.6, 1.0], armR: [1.6, 1.0], tear: back ? (t - tFlip) * 0.8 : 0, look: [0, -1] });
});

// ===== CHORUS 2 =====
scene(87.88, LS('chorus2', 2), chorusMain('chorus2', false), { pulse: true });
shake(WS('chorus2', 1, 3), 1);

// Hacked through a friend
scene(LS('chorus2', 2), LS('chorus2', 4), (t, lt) => {
  fillAll('#16213E'); c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 2; for (let i = 0; i < 30; i++) { seg(i * 40, 0, i * 40, H, 'rgba(255,255,255,0.05)', 2); seg(0, i * 70, W, i * 70, 'rgba(255,255,255,0.05)', 2); }
  const t0 = LS('chorus2', 2), tF = LS('chorus2', 3), tFr = WS('chorus2', 3, -1);
  // "never shopped there"
  push(540, 340, popIn(t, t0)); rr(-330, -90, 660, 180, 24); fs('#fff', P.ink, 7); emo('🏪', -220, 0, 110); txt('NEVER', 40, -30, { size: 52, fam: FONT.pop, fill: P.ink }); txt('SHOPPED HERE', 40, 34, { size: 52, fam: FONT.pop, fill: P.ink }); pop();
  if (t > t0 + 0.8) { push(540, 340, popIn(t, t0 + 0.8)); seg(-300, -80, 300, 80, P.red, 20); seg(-300, 80, 300, -80, P.red, 20); pop(); }
  // network of mates
  const ctr = [540, 1060];
  const mates = [['GAZZA', 220, 760], ['SHAZZA', 860, 760], ['DAVO', 140, 1180], ['KYLIE', 940, 1180], ['MICK', 300, 1460], ['BEC', 780, 1460]];
  const hackAt = tF + 0.1, spread = tFr;
  mates.forEach(([nm, x, y], i) => {
    const k = popIn(t, t0 + 0.2 + i * 0.12);
    const infected = (i === 0 && t > hackAt) || (t > spread + i * 0.08);
    c.save(); c.globalAlpha *= k; seg(ctr[0], ctr[1] - 120, x, y - 120, infected ? P.red : '#6C7AA8', 8); c.restore();
    if (i === 0 && t > hackAt) { const u = clamp((t - hackAt) / (spread - hackAt)); circ(lerp(x, ctr[0], u), lerp(y - 120, ctr[1] - 120, u), 18); fs(P.red, '#fff', 4); }
    drawSprite(cloneSprite(i + 1), x, y, 0.95 * k);
    push(x, y + 30, k); rr(-80, -24, 160, 48, 24); fs(infected ? P.red : '#fff', P.ink, 4); txt(nm, 0, 2, { size: 30, fam: FONT.pop, fill: infected ? '#fff' : P.ink }); pop();
  });
  if (t > tF - 0.2) { ibis(lerp(-200, 60, ease.out(prog(tF - 0.2, tF + 0.2, t))), 760, 0.55, { hood: true, open: Math.abs(Math.sin(t * 10)) * 0.5 }); }
  const me = t > spread + 0.1;
  circ(ctr[0], ctr[1] - 130, 170); fs(me ? 'rgba(230,57,70,0.35)' : 'rgba(255,205,0,0.25)', null);
  aussie(ctr[0], ctr[1] + 30, 0.55, { mood: me ? 'shock' : 'sing', mouth: singing(t), ...(me ? POSE.headclutch : POSE.idle) });
  if (me) stamp('HACKED VIA GAZZA', 540, 620, t, spread + 0.1, { size: 60, bg: '#fff', rot: -0.06 });
});

scene(LS('chorus2', 4), LS('chorus2', 6), leakedScene('chorus2'), { pulse: true });
shake(WS('chorus2', 4, -1), 0.8); shake(WS('chorus2', 5, -1), 0.8);

// Export by container, then a very bad auction
scene(LS('chorus2', 6), LS('chorus2', 7), (t, lt) => {
  skyBg('#6FD0F6', '#DDF6FF', 1250);
  waves(1250, t);
  ship(560, 1300, 1.05, t);
  const t0 = LS('chorus2', 6), tE = WS('chorus2', 6, -1);
  const u = ease.inOut(prog(t0, t0 + 1.4, t));
  const cx = lerp(150, 520, u), cy = lerp(1150, 900, Math.sin(u * Math.PI) * 0.6 + u * 0.4) + (u >= 1 ? 0 : 0);
  crane(1060, 1250, 1, cy - 1250 - 340 + 960 - 80, t);
  push(cx, cy); rr(-260, -150, 520, 300, 6); fs('#F28C28', P.ink, 8); for (let i = 1; i < 10; i++) seg(-260 + i * 52, -140, -260 + i * 52, 140, 'rgba(0,0,0,0.25)', 5);
  circ(-120, 0, 110); fs(P.skin, P.ink, 6); push(-120, 210, 0.55); aussie(0, 0, 1, { mood: 'shock', hatOff: false, ...POSE.idle }); pop();
  txt('EXPORT', 110, -40, { size: 70, fam: FONT.sign, fill: '#fff', stroke: P.ink, sw: 8 }); txt('QUALITY: MEH', 110, 50, { size: 36, fam: FONT.uik, fill: '#fff' });
  pop();
  if (t > tE) stamp('PRODUCT OF AUSTRALIA', 540, 450, t, tE, { size: 56, bg: '#fff', rot: -0.07 });
}, { pulse: true });
shake(WS('chorus2', 6, -1), 0.6);
scene(LS('chorus2', 7), 101.9, (t, lt) => {
  fillAll('#8E2C48'); c.fillStyle = '#7A2440'; for (let i = 0; i < 12; i++) c.fillRect(i * 100, 0, 50, H);
  c.beginPath(); c.moveTo(-60, -60); for (let x = -60; x <= W + 60; x += 90) c.quadraticCurveTo(x + 45, 140, x + 90, -60); c.closePath(); fs('#B8323F', P.ink, 6);
  const t0 = LS('chorus2', 7), tL = WS('chorus2', 7, -1);
  // podium + auctioneer
  rr(620, 1000, 360, 460, 14); fs('#7A4E2E', P.ink, 8); txt('AUCTION', 800, 1090, { size: 50, fam: FONT.sign, fill: P.gold });
  ibis(860, 1000, 0.9, { tie: true, flip: true, open: Math.abs(Math.sin(t * 12)) * 0.7, glasses: true });
  const bang = t > tL ? Math.max(0, 1 - (t - tL) * 4) : 0;
  push(640, 880, 1, -0.8 + bang * 0.9 + (t < tL ? Math.sin(t * 6) * 0.2 : 0)); seg(0, 0, 0, -150, '#6B3E1F', 16); rr(-60, -190, 120, 60, 12); fs('#8B5A2B', P.ink, 6); pop();
  // lot on display
  push(320, 1250); rr(-200, -40, 400, 80, 10); fs('#5C3A21', P.ink, 6); aussie(0, -40, 0.6, { mood: t > tL ? 'annoyed' : 'sing', mouth: singing(t), ...POSE.shrug }); pop();
  push(320, 1320); rr(-230, -36, 460, 72, 12); fs('#fff', P.ink, 5); txt('LOT 1: ONE AUSSIE (USED)', 0, 2, { size: 30, fam: FONT.uik, fill: P.ink, maxW: 430 }); pop();
  const bids = [[t0, 'GOING FOR $5…'], [t0 + 0.5, '$2…'], [t0 + 0.95, '50¢…']]; let b = bids[0][1]; for (const [bt, l] of bids) if (t >= bt) b = l;
  if (t < tL) bubble(b, 700, 560, { size: 66, tx: 820, ty: 700 });
  else { push(540, 520, popIn(t, tL), -0.1); starburst(0, 0, 300, 220, 18, P.gold, t * 0.4); txt('SOLD!', 0, -40, { size: 120, fam: FONT.pop, fill: P.red, stroke: P.ink, sw: 14 }); txt('FOR 2¢', 0, 80, { size: 80, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 12 }); pop(); }
});
shake(WS('chorus2', 7, -1), 1);

// ===== VERSE 4 =====
scene(101.9, LS('verse4', 2), (t, lt) => {
  fillAll('#D7141A'); c.save(); c.globalAlpha *= 0.12; for (let i = -10; i < 20; i++) { c.beginPath(); c.moveTo(i * 120, 0); c.lineTo(i * 120 + 60, 0); c.lineTo(i * 120 + 60 + 600, H); c.lineTo(i * 120 + 600, H); c.closePath(); c.fillStyle = '#fff'; c.fill(); } c.restore();
  const tD1 = WS('verse4', 0, 2), tD2 = WS('verse4', 0, 3), tH = LS('verse4', 1);
  for (let i = 0; i < 8; i++) { const y = ((t * 500 + i * 300) % (H + 200)) - 100; priceTag(100 + (i * 157) % 900, y, 0.45, Math.sin(t + i) * 0.4, ['$2', '$1.50', '99¢', '$3'][i % 4], '#fff'); }
  const hop = beat(t, 6);
  push(540, 760 + hop * 80);
  poly([[-150, -420], [150, -420], [150, -120], [300, -120], [0, 200], [-300, -120], [-150, -120]]); fs(P.gold, P.ink, 12);
  pop();
  for (const [tt, y, rot] of [[tD1, 360, -0.08], [tD2, 1080, 0.06]]) {
    if (t < tt) continue; const k = lerp(2.2, 1, ease.out(clamp((t - tt) / 0.12)));
    push(540, y, k, rot); rr(-380, -110, 760, 220, 30); fs('#fff', P.ink, 10); txt('DOWN, DOWN', 0, 8, { size: 130, fam: FONT.pop, fill: P.red, maxW: 700 }); pop();
  }
  if (t > tH) { for (const [x, ph] of [[220, 0], [540, 0.15], [860, 0.3]]) { const u = popIn(t, tH + ph, 0.4); ibis(x, lerp(1950, 1560, u), 0.75, { hood: true, headphones: true, flip: x > 540 }); if (u > 0.9) txt('!', x + (x > 540 ? -80 : 80), 1100, { size: 110, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 12, sc: popIn(t, tH + ph + 0.3) }); } }
}, { pulse: true });
shake(WS('verse4', 0, 2), 0.8); shake(WS('verse4', 0, 3), 0.8);

scene(LS('verse4', 2), LS('verse4', 4), (t, lt) => {
  fillAll('#0D1424');
  c.save(); c.font = F(28, FONT.uik); for (let i = 0; i < 22; i++) for (let j = 0; j < 12; j++) { const y = ((t * 300 + j * 170 + i * 61) % (H + 100)) - 50; c.fillStyle = 'rgba(120,255,160,0.10)'; c.fillText(rnd(i * 7 + j) > 0.5 ? '1' : '0', i * 50, y); } c.restore();
  const t0 = LS('verse4', 2), tG = LS('verse4', 3);
  const gl = t < t0 + 0.25 ? 1 : 0;
  push(540 + (gl ? (rnd(t * 99) - 0.5) * 40 : 0), 360); rr(-470, -110, 940, 220, 30); fs('#fff', P.ink, 10);
  if (gl) { c.save(); c.globalAlpha *= 0.7; txt('DOWNLOAD, DOWNLOAD', 8, 8, { size: 96, fam: FONT.pop, fill: '#00E5FF', maxW: 860 }); c.restore(); }
  txt('DOWNLOAD, DOWNLOAD', 0, 8, { size: 96, fam: FONT.pop, fill: P.red, maxW: 860 }); pop();
  const p = ease.inOut(prog(t0 + 0.2, tG + 0.4, t));
  push(540, 600); rr(-450, -60, 900, 120, 60); fs('#222', '#fff', 6); rr(-440, -50, 880 * p, 100, 50); fs('#3DDC84', null);
  txt(`⬇ ${Math.floor(p * 100)}%  CUSTOMER_DATA.ZIP`, 0, 4, { size: 44, fam: FONT.uik, fill: '#fff', maxW: 840 }); pop();
  // grab it all
  const items = ['💳', '📁', '🖥️', '📇', '🔑', '💾', '📱', '🧾'];
  push(540, 1500, 1.25);
  trolley(0, 0, 1, [() => { const n = Math.floor(prog(tG - 0.2, tG + 1.4, t) * 18); for (let i = 0; i < n; i++) emo(items[i % 8], -120 + (i % 5) * 60, -200 - Math.floor(i / 5) * 60, 80, (rnd(i) - 0.5)); }]);
  pop();
  if (t > tG - 0.2) for (let i = 0; i < 10; i++) { const a = ((t - tG) * 1.5 + i / 10) % 1; const side = i % 2 ? 1 : -1; emo(items[i % 8], 540 + side * (600 - a * 560), 900 + a * 200 - Math.sin(a * Math.PI) * 200, 90, a * 6); }
  for (const side of [-1, 1]) ibis(540 + side * 400, 1600, 0.75, { hood: true, flip: side > 0, peck: Math.abs(Math.sin(t * 7)) * 0.5, walk: t * 8 });
  if (t > tG + 0.5) txt('GRAB IT ALL!', 540, 820, { size: 80, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 14, rot: -0.05, sc: popIn(t, tG + 0.5) });
});

// Energy company scare + scratchie
scene(LS('verse4', 4), LS('verse4', 6), (t, lt) => {
  vgrad('#3B1E6E', '#F27D52', -60, 1300);
  for (let i = 0; i < 4; i++) { push(140 + i * 270, 1300, 0.35); house(0, 0, 1, { wall: '#2E2547', roof: '#1D1733' }); pop(); const lit = Math.floor(t * 8 + i) % 3 ? 1 : 0; c.fillStyle = lit ? '#FFE08A' : '#333'; c.fillRect(140 + i * 270 - 95, 1210, 50, 40); c.fillRect(140 + i * 270 + 45, 1210, 50, 40); }
  ground(1300, '#2A2440');
  // power pole + wires
  rr(500, 300, 40, 1000, 6); fs('#6B4A2A', P.ink, 6); rr(380, 360, 280, 30, 6); fs('#6B4A2A', P.ink, 5);
  for (const wy of [370, 380]) { c.beginPath(); c.moveTo(-60, wy + 80); c.quadraticCurveTo(250, wy + 140, 400, wy); c.moveTo(640, wy); c.quadraticCurveTo(850, wy + 140, W + 60, wy + 80); c.strokeStyle = '#111'; c.lineWidth = 5; c.stroke(); }
  const t0 = LS('verse4', 4), tSc = WS('verse4', 4, -1), tL = LS('verse4', 5);
  if (Math.floor(t * 10) % 3 === 0) emo('⚡', 400 + rnd(Math.floor(t * 10)) * 300, 340 + rnd(Math.floor(t * 10) + 5) * 120, 90);
  if (t > tSc - 0.4 && t < tL + 0.3) { c.save(); c.globalAlpha *= 1 - clamp((t - tL) / 0.3); ghost(540, 760, popIn(t, tSc - 0.4) * 1.3, t); txt('CYBER', 260, 520, { size: 80, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 12, rot: -0.2, sc: popIn(t, tSc) }); txt('SCARE!', 830, 540, { size: 80, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 12, rot: 0.2, sc: popIn(t, tSc + 0.1) }); c.restore(); }
  push(540, 250); rr(-210, -40, 420, 80, 40); fs(P.ink, null); txt('⚡ ENERGY CO.', 0, 3, { size: 44, fam: FONT.pop, fill: P.gold }); pop();
  if (t > tL) {
    const scratched = prog(tL + 0.1, tL + 0.9, t);
    aussie(230, 1700, 0.6, { mood: 'happy', mouth: singing(t), armR: [2.3, 0.5], armL: [0.3, 0.3], look: [1, -1] });
    push(600, 900, popIn(t, tL) * 1.25, -0.06); rr(-260, -170, 520, 340, 20); fs('#FFCD00', P.ink, 8); txt('SCRATCHIE', 0, -120, { size: 50, fam: FONT.pop, fill: P.red });
    rr(-210, -70, 420, 200, 14); fs('#fff', P.ink, 5); txt('🍀 LUCKY?', 0, 30, { size: 64, fam: FONT.pop, fill: P.green });
    c.save(); c.beginPath(); c.rect(-210 + 420 * scratched, -70, 420 * (1 - scratched), 200); c.clip(); rr(-210, -70, 420, 200, 14); fs('#B8BEC8', P.ink, 5); c.restore();
    pop();
  }
});

// Every kilowatt
scene(LS('verse4', 6), 118.0, (t, lt) => {
  fillAll('#FDE9C9'); c.fillStyle = '#F4D9AE'; for (let i = 0; i < 12; i++) c.fillRect(i * 100, 0, 46, H);
  ground(1400, '#B9845A');
  const t0 = LS('verse4', 6), tB = WS('verse4', 7, -1);
  // window with the scorching sun
  rr(80, 520, 330, 380, 10); fs('#FFB36B', P.ink, 8); c.save(); rr(80, 520, 330, 380, 10); c.clip(); sun(245, 660, 90, t); c.restore(); seg(245, 520, 245, 900, P.ink, 6); seg(80, 710, 410, 710, P.ink, 6);
  thermometer(240, 1290, 0.5, 0.95, '45°C');
  // aircon
  rr(560, 330, 470, 160, 30); fs('#fff', P.ink, 8); seg(600, 450, 990, 450, '#ccc', 8); txt('MAX ❄️', 795, 385, { size: 40, fam: FONT.uik, fill: P.ocean });
  for (let i = 0; i < 5; i++) { const a = (t * 1.5 + i / 5) % 1; c.save(); c.globalAlpha *= 1 - a; c.beginPath(); c.moveTo(620 + i * 85, 500 + a * 300); c.quadraticCurveTo(640 + i * 85 + Math.sin(a * 6) * 30, 560 + a * 300, 620 + i * 85, 620 + a * 300); fs(null, '#7CC8F5', 8); c.restore(); }
  aussie(820, 1400, 0.66, { mood: t > tB ? 'shock' : 'happy', mouth: singing(t), ...(t > tB ? POSE.headclutch : POSE.cheer), blink: t < tB && Math.sin(t * 2) > 0.9 });
  // the bill unrolls
  const u = ease.out(prog(t0 + 0.5, t0 + 2.4, t));
  if (u > 0) {
    const bx = 330, top = 250, len = 1100 * u;
    push(bx, top, 0.85, -0.03); rr(-300, 0, 600, len, 6); fs('#fff', P.ink, 6);
    c.save(); rr(-300, 0, 600, len, 6); c.clip();
    txt('⚡ ENERGY BILL', 0, 60, { size: 50, fam: FONT.uik, fill: P.ink });
    const rows = ['2:14pm  Aircon on', '2:15pm  Kettle', '2:16pm  Opened fridge', '2:17pm  Stared into fridge', '2:19pm  Toastie', '2:31pm  Fridge AGAIN', '3:02am  Fridge (we saw)', '4:00pm  Phone charger', '6:30pm  Cricket on telly'];
    rows.forEach((r, i) => { const y = 140 + i * 82; txt(r, -260, y, { size: 32, fam: FONT.uib, fill: '#333', align: 'left' }); txt('✓', 250, y, { size: 40, fam: FONT.uik, fill: P.green }); seg(-260, y + 36, 260, y + 36, '#eee', 3); });
    txt('TOTAL: $4,872.19', 0, 900, { size: 60, fam: FONT.pop, fill: P.red });
    txt('EVERY. SINGLE. KILOWATT.', 0, 980, { size: 36, fam: FONT.uik, fill: P.ink });
    c.restore(); pop();
  }
  if (t > tB) stamp('WE KNOW 👀', 540, 1120, t, tB, { size: 100, bg: '#fff', rot: 0.1 });
});
shake(WS('verse4', 7, -1), 1);

// ===== INSTRUMENTAL: Breach Bingo =====
const BINGO = [['SUPER-\nMARKET', '🛒'], ['POSTIE', '📦'], ['TRAVEL\nAGENT', '✈️'], ['ENERGY\nCO.', '⚡'], ['FREE SPACE\n(your data)', '🦘'], ['TELCO', '📱'], ['HEALTH\nFUND', '🏥'], ['THE\nBANK', '🏦'], ['DUNNY\nROLLS', '🧻']];
const BINGO_ORDER = [4, 0, 1, 2, 3, 5, 6, 7, 8];
const tBingo0 = 119.0, bingoStep = 0.8827, tBINGO = tBingo0 + 9 * bingoStep + 0.1;
scene(118.0, 129.4, (t, lt) => {
  burstBg(t, P.purple, '#5A3AAE', W / 2, 800, 24, 0.3);
  push(540, 345 + bob(t, 8)); rr(-470, -95, 940, 190, 40); fs(P.gold, P.ink, 8); txt('AUSSIE DATA BREACH', 0, -30, { size: 64, fam: FONT.pop, fill: P.ink, maxW: 880 }); txt('🇦🇺 B I N G O 🇦🇺', 0, 45, { size: 60, fam: FONT.pop, fill: P.red }); pop();
  const bingoShake = t > tBINGO && t < tBINGO + 0.5 ? (rnd(t * 50) - 0.5) * 20 : 0;
  push(540 + bingoShake, 900, popIn(t, 118.1, 0.5));
  rr(-450, -400, 900, 800, 30); fs('#fff', P.ink, 9);
  for (let i = 0; i < 9; i++) {
    const gx = (i % 3) - 1, gy = Math.floor(i / 3) - 1, x = gx * 290, y = gy * 255;
    rr(x - 135, y - 118, 270, 236, 18); fs(i === 4 ? '#FFF3C4' : '#F2F5FA', P.ink, 5);
    const [lab, em] = BINGO[i]; emo(em, x, y - 42, 88);
    lab.split('\n').forEach((l, j, arr) => txt(l, x, y + 52 + (j - (arr.length - 1) / 2) * 34, { size: 30, fam: FONT.uik, fill: P.ink, maxW: 250 }));
    const st = tBingo0 + BINGO_ORDER.indexOf(i) * bingoStep;
    if (t > st) { const k = t - st < 0.1 ? lerp(1.8, 1, (t - st) / 0.1) : 1; c.save(); c.globalAlpha *= 0.38; push(x, y, k, rnd(i) * 2); circ(0, 0, 108); fs(P.red, null); pop(); c.restore(); push(x, y, k); circ(0, 0, 108); fs(null, P.red, 9); pop(); push(x + 95, y - 85, k); circ(0, 0, 34); fs(P.red, P.ink, 4); txt('✓', 0, 4, { size: 44, fam: FONT.uik, fill: '#fff' }); pop(); }
  }
  pop();
  if (t > tBINGO) {
    confetti(t, tBINGO, 77, 140, { y: 900, sp: 1.2 });
    push(540, 900, popIn(t, tBINGO, 0.4) * (1 + beat(t) * 0.08), -0.12); starburst(0, 0, 460, 330, 22, P.gold, t * 0.6, 9); txt('BINGO!!!', 0, 10, { size: 190, fam: FONT.pop, fill: P.red, stroke: P.ink, sw: 20 }); pop();
  }
  // dance party
  const dance = Math.sin(t * Math.PI * 2 / (0.4412 * 2));
  aussie(540, 1700 + bob(t, 20), 0.5, { mood: 'sing', mouth: 0.6 + dance * 0.3, armL: [2.4 + dance * 0.4, 0.5], armR: [2.4 - dance * 0.4, 0.5], legL: 0.1 + dance * 0.15, legR: 0.1 - dance * 0.15, lean: dance * 0.08 });
  for (const [x, f] of [[230, false], [850, true]]) ibis(x, 1700 + bob(t + 0.2, 26), 0.6, { hood: true, flip: f, wing: (dance + 1) * 0.5, open: 0.4 + dance * 0.3, glasses: true });
});
for (let i = 0; i < 9; i++) shake(tBingo0 + i * bingoStep, 0.35);
shake(tBINGO, 1.2);

// ===== VERSE 5 =====
scene(129.4, LS('verse5', 2), (t, lt) => {
  fillAll('#C9B6F2'); dots('#fff', 0.35, 50, 8, t * 20, 0);
  const tSc = WS('verse5', 1, -1);
  push(540, 330); rr(-380, -60, 760, 120, 20); fs('#fff', P.ink, 7); txt('🧻 TOILET PAPER CO.', 0, 4, { size: 58, fam: FONT.pop, fill: P.purple, maxW: 700 }); pop();
  const shiv = t > tSc - 0.5 ? Math.sin(t * 60) * 10 : 0;
  tpRoll(540, 960, 1.6, { face: 'scared', shake: shiv });
  if (t > tSc - 0.6) { const u = prog(tSc - 0.6, tSc + 1.2, t); ghost(lerp(-200, 260, ease.out(u)), 650 + Math.sin(t * 4) * 40, 0.9, t); bubble('BOO! 01001!', 260, 420, { size: 46, tx: 250, ty: 520, sc: popIn(t, tSc - 0.4) }); }
  if (t > tSc) stamp('CYBER SCARE', 540, 1300, t, tSc, { size: 84, bg: '#fff', rot: -0.08 });
});
shake(WS('verse5', 1, -1), 0.8);

scene(LS('verse5', 2), 137.6, (t, lt) => {
  const tBk = LS('verse5', 3);
  if (t < tBk + 0.2) {
    vgrad('#6E6E6E', '#BDBDBD'); c.save(); c.globalAlpha *= 0.08; for (let y = 0; y < H; y += 6) { c.fillStyle = '#000'; c.fillRect(0, y, W, 2); } c.restore();
    txt('▶ PLAY   2020 FLASHBACK', 60, 320, { size: 46, fam: FONT.uik, fill: '#fff', align: 'left' }); txt('MAR 14 2020', 60, 380, { size: 34, fam: FONT.uik, fill: '#fff', align: 'left' });
    ground(1400, '#9E9E9E');
    push(540, 1400);
    const stack = (bx, by, n) => { for (let i = 0; i < n; i++) { const x = bx + ((i % 3) - 1) * 110, y = by - Math.floor(i / 3) * 95 + Math.sin(t * 6 + i) * 2; rr(x - 52, y - 90, 104, 90, 10); fs('#F7F7F7', P.ink, 5); circ(x - 22, y - 45, 18); fs('#fff', P.ink, 3); circ(x + 22, y - 45, 18); fs('#fff', P.ink, 3); c.fillStyle = P.ocean; c.fillRect(x - 50, y - 20, 100, 14); } };
    trolley(120, 0, 1.1, [() => stack(0, -80, 3 * Math.floor(1 + prog(LS('verse5', 2), tBk, t) * 9))]);
    aussie(-280, 0, 0.75, { mood: 'smug', mouth: singing(t), armR: [1.4, 0.1], armL: [0.3, 0.2] });
    pop();
    txt('EXTRA ROLLS', 540, 560, { size: 90, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 14, sc: popIn(t, LS('verse5', 2) + 0.3) });
  } else {
    fillAll('#008080');
    const k = popIn(t, tBk + 0.2);
    push(540, 760, k);
    rr(-430, -300, 860, 600, 8); fs('#C0C0C0', P.ink, 6); c.fillStyle = '#000080'; c.fillRect(-424, -294, 848, 70); txt('System Error', -390, -258, { size: 40, fam: FONT.uib, fill: '#fff', align: 'left' });
    rr(360, -282, 50, 46, 4); fs('#C0C0C0', P.ink, 3); txt('✕', 385, -258, { size: 32, fam: FONT.uik, fill: P.ink });
    emo('🧻', -300, -80, 130); txt('BACKUP NOT FOUND', 70, -110, { size: 54, fam: FONT.uik, fill: P.ink, maxW: 560 }); txt('Error 404: Have you tried', 70, -40, { size: 34, fam: FONT.ui, fill: P.ink }); txt('panic-buying more rolls?', 70, 6, { size: 34, fam: FONT.ui, fill: P.ink });
    for (const [bx, lab] of [[-200, 'Retry'], [200, 'Panic']]) { rr(bx - 150, 120, 300, 100, 6); fs('#C0C0C0', P.ink, 5); txt(lab, bx, 172, { size: 44, fam: FONT.uib, fill: P.ink }); }
    pop();
    tpRoll(540, 1320, 0.7, { face: 'scared', unroll: ease.out(prog(tBk + 0.4, tBk + 1.6, t)) });
  }
});

// Password requirements
const PW = [
  ['A capital', 'verse5', 4, -1, 'Canberra', '🏛️', 'CANBERRA!'],
  ['A symbol', 'verse5', 5, 1, '★', '⭐', 'SOUTHERN CROSS'],
  ['A sign', 'verse5', 5, -1, '⚠', 'SIGN', 'ROAD SIGN'],
  ['Blood type of a kangaroo', 'verse5', 6, -1, 'ROO+', '🦘', 'ROO POSITIVE'],
  ['Postcode of a mine', 'verse5', 7, -1, '6430', '⛏️', '6430 KALGOORLIE'],
];
scene(137.6, 150.7, (t, lt) => {
  fillAll('#E7ECF5'); dots('#B8C4DA', 0.6, 46, 5);
  const times = PW.map(([, s, i, j]) => WS(s, i, j));
  let pw = ''; let n = 0; for (let i = 0; i < PW.length; i++) if (t > times[i]) { pw += PW[i][4]; n = i + 1; }
  const tDone = 148.5, tShare = 149.3;
  push(540, 720, popIn(t, 137.65));
  cardUI(-460, -420, 920, 830, { head: '🔐 CREATE A PASSWORD', headCol: P.blue });
  txt('Password', -400, -260, { size: 34, fam: FONT.uib, fill: '#555', align: 'left' });
  rr(-400, -232, 800, 100, 16); fs('#F7F9FC', n ? P.blue : P.ink, 5);
  const blink = Math.floor(t * 3) % 2 ? '|' : '';
  txt(pw + blink, -370, -180, { size: 48, fam: FONT.uib, fill: P.ink, align: 'left', maxW: 740 });
  // strength meter
  const st = n / 5; const scol = st < 0.4 ? P.red : st < 0.8 ? P.orange : P.green;
  rr(-400, -104, 800, 30, 15); fs('#E1E5EE', null); if (st > 0) { rr(-400, -104, 800 * st, 30, 15); fs(scol, null); }
  txt(['Too weak', 'Weak', 'Getting there', 'Strong', 'Very strong', 'UNHACKABLE 💪'][t > tDone ? 5 : Math.min(4, n)], 400, -40, { size: 30, fam: FONT.uik, fill: t > tDone ? P.green : scol, align: 'right' });
  PW.forEach(([lab, , , , , em], i) => { const y = 40 + i * 76; tick(-360, y, 1, t > times[i] ? t - times[i] : 0); txt(lab, -310, y + 2, { size: 40, fam: FONT.uib, fill: t > times[i] ? P.ink : '#8A93A6', align: 'left', maxW: 640 }); if (t > times[i]) { if (em === 'SIGN') { push(370, y, 0.22 * popIn(t, times[i])); kangarooSign(0, 0, 1); pop(); } else emo(em, 370, y, 56 * popIn(t, times[i])); } });
  pop();
  // illustration of the latest requirement
  const cur = n - 1;
  if (cur >= 0 && t < tShare) {
    const k = popIn(t, times[cur], 0.4); const [, , , , , em, cap] = PW[cur];
    push(250, 1260 + bob(t, 8), k);
    if (em === 'SIGN') kangarooSign(0, 40, 0.45, Math.sin(t * 3) * 0.06);
    else { circ(0, 0, 100); fs('#fff', P.ink, 7); emo(em, 0, 0, 120); if (cur === 3) { emo('🩸', 80, -60, 56); emo('🩹', -70, 60, 50, 0.4); } }
    pop();
    txt(cap, 390, 1262, { size: 58, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 12, align: 'left', maxW: 640, sc: k });
  }
  if (t > tShare) {
    const k = popIn(t, tShare);
    push(540, 1250, k); rr(-470, -110, 940, 220, 30); fs(P.ink, null); txt('✅ Password saved!', 0, -50, { size: 50, fam: FONT.uik, fill: '#3DDC84' }); txt('…and shared with 1,284 partners', 0, 30, { size: 42, fam: FONT.uib, fill: '#fff' }); pop();
  }
}, { punch: false });

// ===== CHORUS 3: hot Aussie Christmas =====
scene(150.7, LS('chorus3', 2), chorusMain('chorus3', true), { pulse: true });
shake(WS('chorus3', 1, 3), 1);

scene(LS('chorus3', 2), LS('chorus3', 4), (t, lt) => {
  skyBg('#5EC8F2', '#D6F3FF', 1280);
  sun(150, 250, 90, t);
  push(830, 1280, 0.85); house(0, 0, 1, { wall: '#F2E1C2' }); pop();
  for (let i = 0; i < 14; i++) { circ(560 + i * 40, 1280 - 330 * 0.85 + 6, 10); fs([P.red, P.gold, '#3DDC84', P.ocean][(i + Math.floor(t * 5)) % 4], P.ink, 3); }
  ground(1280, P.grass);
  thermometer(110, 1180, 0.4, 0.9, '40°C');
  const t0 = LS('chorus3', 2), tCard = LS('chorus3', 3);
  // letterbox
  push(330, 1280); rr(-14, -260, 28, 260, 6); fs('#8B5A2B', P.ink, 5);
  rr(-120, -400, 240, 160, 16); fs(P.red, P.ink, 7); rr(-70, -360, 140, 22, 8); fs(P.ink, null);
  for (let i = 0; i < 5; i++) envelope(-30 + i * 14, -380 - i * 10 - Math.abs(Math.sin(t * 6 + i)) * 10, 0.45, -0.3 + i * 0.15);
  pop();
  for (let i = 0; i < 14; i++) { const st = t0 + i * 0.16; const a = t - st; if (a < 0 || a > 2) continue; envelope(330 + a * (180 + rnd(i) * 500) * (i % 2 ? 1 : -0.4), 880 - a * 700 + a * a * 500, 0.5, a * 4 * (rnd(i) - 0.5)); }
  aussie(540, 1500, 0.62, { mood: t > tCard ? 'annoyed' : 'happy', mouth: singing(t), santa: true, armL: [1.5, 0.8], armR: [1.5, 0.8], look: [0, -1] });
  if (t > tCard) {
    push(540, 540, popIn(t, tCard), -0.05);
    rr(-400, -260, 800, 520, 16); fs('#0B7A3B', P.ink, 8); rr(-370, -230, 740, 460, 10); fs('#FFFDF5', P.gold, 6);
    emo('🎄', -270, -120, 110); emo('🎄', 270, -120, 110);
    txt("SEASON'S", 0, -110, { size: 90, fam: FONT.pop, fill: P.red, stroke: P.ink, sw: 4 }); txt('BREACHINGS!', 0, 0, { size: 96, fam: FONT.pop, fill: P.green, stroke: P.ink, sw: 4, maxW: 700 });
    txt('Your data had a very merry Christmas', 0, 110, { size: 32, fam: FONT.uib, fill: P.ink, maxW: 680 }); txt('— Everyone', 200, 170, { size: 36, fam: FONT.hand, fill: P.ink });
    pop();
  }
});

scene(LS('chorus3', 4), LS('chorus3', 6), (t, lt) => {
  fillAll('#20304F'); dots('#fff', 0.06);
  const t0 = LS('chorus3', 4), tE = LS('chorus3', 5);
  push(540, 530, popIn(t, t0), -0.03);
  rr(-440, -260, 880, 520, 10); fs('#FFF8E1', P.ink, 8); rr(-410, -230, 820, 460, 6); fs(null, P.gold, 8);
  txt('CERTIFICATE OF', 0, -160, { size: 44, fam: FONT.uik, fill: P.ink });
  txt('FREE CREDIT', 0, -90, { size: 80, fam: FONT.pop, fill: P.blue }); txt('MONITORING', 0, -5, { size: 80, fam: FONT.pop, fill: P.blue });
  txt('Valid for: ALL ETERNITY ♾️', 0, 85, { size: 44, fam: FONT.uib, fill: P.red });
  starburst(320, 170, 80, 64, 16, P.gold, 0, 5); txt('FREE!', 320, 172, { size: 34, fam: FONT.pop, fill: P.red });
  pop();
  // years fly by
  const u = prog(tE - 0.4, tE + 1.2, t);
  const yr = u <= 0 ? 2026 : u >= 1 ? '∞' : Math.floor(lerp(2026, 3999, Math.pow(u, 3)));
  push(540, 920); rr(-250, -70, 500, 140, 20); fs('#fff', P.ink, 7); txt(`📅 ${yr}`, 0, 6, { size: 80, fam: FONT.pop, fill: P.ink }); pop();
  const old = clamp(u * 1.5);
  aussie(470, 1560, 0.68, { mood: old > 0.5 ? 'sad' : 'happy', mouth: singing(t), old, lean: old * 0.12, armR: [0.4 + old * 0.3, -0.2], holdR: old > 0.3 ? (hx, hy) => { seg(hx, hy, hx + 30, hy + 260, '#6B4A2A', 14); } : null, skin: old > 0.6 ? '#EFC9A8' : P.skin });
  laptop(860, 1540, 0.7, () => { c.fillStyle = '#0D1B14'; c.fillRect(-124, -186, 248, 168); txt('MONITORING', 0, -130, { size: 28, fam: FONT.uik, fill: '#5CFF8F' }); txt('ACTIVE ✓', 0, -80, { size: 36, fam: FONT.uik, fill: '#5CFF8F', a: Math.floor(t * 3) % 2 ? 1 : 0.4 }); });
  if (u >= 1) { c.save(); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(W, 0); c.lineTo(W - 260 * Math.cos(i * 0.3), 260 * Math.sin(i * 0.3)); c.stroke(); } for (const r of [60, 120, 180, 240]) { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(W - r * Math.cos(i * 0.3), r * Math.sin(i * 0.3)); c.stroke(); } c.restore(); }
});

scene(LS('chorus3', 6), 165.1, (t, lt) => {
  fillAll('#FFDDE6'); dots('#fff', 0.5, 50, 8);
  const t0 = LS('chorus3', 6), tV = WS('chorus3', 7, -1);
  push(540, 720, popIn(t, t0));
  cardUI(-460, -440, 920, 860, { head: '📧 INBOX (1,284)', headCol: P.pink });
  txt('From: The Company <noreply@>', -400, -270, { size: 32, fam: FONT.uib, fill: '#666', align: 'left' });
  txt('Subject: We value you ❤️', -400, -210, { size: 44, fam: FONT.uik, fill: P.ink, align: 'left', maxW: 800 });
  seg(-400, -170, 400, -170, '#ddd', 4);
  ['Dear Valued Customer,', '', 'You mean the world to us.', 'Truly. Deeply. Legally.', '', 'Warm regards,', 'The Company'].forEach((l, i) => txt(l, -400, -110 + i * 54, { size: 38, fam: FONT.ui, fill: P.ink, align: 'left', a: fadeIn(t, t0 + 0.3 + i * 0.15) }));
  pop();
  if (t > tV) { push(790, 1210, popIn(t, tV)); emo('❤️', 0, 0, 200); priceTag(120, 120, 0.8, 0.3, '$0.02'); pop(); txt('ESTIMATED VALUE', 470, 1130, { size: 40, fam: FONT.pop, fill: P.red, stroke: '#fff', sw: 10, rot: -0.1, sc: popIn(t, tV + 0.2) }); }
  aussie(250, 1560, 0.55, { mood: t > tV ? 'annoyed' : 'happy', mouth: singing(t), santa: true, ...POSE.hips });
});

// ===== FINALE =====
const MAPM = { x: 540, y: 820, lon: 134, lat: -27, k: 21 };
scene(165.1, LS('finale', 3), (t, lt) => {
  fillAll('#0A8FD1'); dots('#fff', 0.1, 60, 6, t * 15);
  const tHere = LS('finale', 0), tThere = LS('finale', 1), tEv = WS('finale', 2, -1), t2 = LS('finale', 2);
  ausMap(MAPM, { fill: P.gold });
  const spots = [[CITIES.Perth, tHere], [CITIES.Brisbane, tThere]];
  const extra = ['Darwin', 'Sydney', 'Melbourne', 'Adelaide', 'Hobart', 'Cairns', 'Alice', 'Broome', 'Canberra', 'Townsville', 'Kalgoorlie', 'Newman', 'Wagga', 'Coober Pedy'];
  extra.forEach((n, i) => spots.push([CITIES[n], t2 + 0.1 + i * 0.09]));
  for (let i = 0; i < 26; i++) spots.push([[118 + rnd(i * 3) * 30, -20 - rnd(i * 7) * 14], t2 + 0.4 + i * 0.04]);
  spots.forEach(([[lo, la], st], i) => { if (t < st) return; const [x, y] = proj(lo, la, MAPM); const k = popIn(t, st); drawSprite(cloneSprite(i % 6), x, y, 0.42 * k); if (i < 16) pin(x + 26, y - 120 * 0.42 * 2.2, 0.45 * k); });
  for (const [st, lab, xx, yy, r] of [[tHere, 'HACK ME HERE!', 300, 360, -0.1], [tThere, 'HACK ME THERE!', 780, 330, 0.1]]) if (t > st && t < t2 + 0.3) txt(lab, xx, yy, { size: 70, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 12, rot: r, sc: popIn(t, st) });
  if (t > tEv) { push(540, 360, popIn(t, tEv), -0.06); starburst(0, 0, 420, 300, 22, P.red, t * 0.5, 8); txt('EVERYWHERE!', 0, 6, { size: 110, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 14 }); pop(); }
}, { pulse: true });
shake(WS('finale', 2, -1), 0.8);

scene(LS('finale', 3), LS('finale', 4), (t, lt) => {
  const u = ease.inOut(prog(LS('finale', 3) + 0.1, LE('finale', 3) - 0.1, t));
  const camX = u * 1350;
  push(-camX, 0);
  vgrad('#F7A35C', '#FFE0A3', -60, 1150, -60, 1300); vgrad('#5EC8F2', '#D6F3FF', -60, 1150, 1300, 2600);
  sun(300, 300, 100, t);
  c.fillStyle = '#C2502B'; c.fillRect(-60, 1150, 1360, 900); seg(-60, 1150, 1300, 1150, P.ink, 7);
  for (let i = 0; i < 20; i++) { circ(40 + i * 63, 1250 + (i * 37) % 200, 10 + (i % 3) * 5); fs('#A8401F', null); }
  windmill(300, 1160, 0.9, t); gumTree(780, 1160, 0.8); emo('🦘', 1050, 1080, 160);
  drawSprite(cloneSprite(0), 560, 1260, 1.1); for (let i = 0; i < 3; i++) emo('🪰', 520 + Math.sin(t * 9 + i * 2) * 70, 900 + Math.cos(t * 11 + i) * 50, 40);
  push(560, 500); rr(-200, -50, 400, 100, 14); fs('#8B5A2B', P.ink, 6); txt('THE BUSH', 0, 4, { size: 56, fam: FONT.sign, fill: '#FFE8C2' }); pop();
  // Bondi
  c.fillStyle = '#F6D88F'; c.fillRect(1300, 1150, 1360, 900);
  c.fillStyle = '#0A8FD1'; c.beginPath(); c.moveTo(1300, 1000); for (let x = 1300; x <= 2600; x += 20) c.lineTo(x, 1000 + Math.sin(x * 0.03 + t * 3) * 12); c.lineTo(2600, 1150); c.lineTo(1300, 1150); c.closePath(); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); for (let x = 1300; x <= 2600; x += 20) c.lineTo(x, 1140 + Math.sin(x * 0.04 - t * 4) * 10); c.stroke();
  for (const fx of [1700, 2250]) { seg(fx, 1300, fx, 1050, '#666', 8); poly([[fx, 1050], [fx + 90, 1050], [fx + 90, 1110], [fx, 1110]]); fs(P.red, P.ink, 4); poly([[fx, 1080], [fx + 90, 1080], [fx + 90, 1110], [fx, 1110]]); fs(P.gold, null); }
  for (let i = 0; i < 4; i++) drawSprite(cloneSprite(i + 1), 1500 + i * 230, 1350 + (i % 2) * 60, 0.95);
  emo('🏄', 2150, 980, 120); emo('🦈', 2450, 1060, 90);
  push(1960, 500); rr(-260, -50, 520, 100, 14); fs(P.ocean, P.ink, 6); txt('BONDI BEACH', 0, 4, { size: 56, fam: FONT.sign, fill: '#fff' }); pop();
  pop();
});

scene(LS('finale', 4), LS('finale', 5), (t, lt) => {
  const fl = Math.floor(t * 6) % 2; fillAll(fl ? '#3A0A12' : '#5A0F1C');
  const t0 = LS('finale', 4);
  const m = { x: 540, y: 960, lon: 134, lat: -27, k: 19 };
  ausMap(m, { fill: P.gold });
  const cr = ease.out(prog(t0, t0 + 0.6, t));
  c.save(); c.strokeStyle = P.ink; c.lineWidth = 10; c.lineJoin = 'round';
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3; c.beginPath(); c.moveTo(540, 960); let x = 540, y = 960; for (let k = 1; k <= 5; k++) { x += Math.cos(a + (rnd(i * 9 + k) - 0.5)) * 70 * cr; y += Math.sin(a + (rnd(i * 5 + k) - 0.5)) * 55 * cr; c.lineTo(x, y); } c.stroke(); }
  c.restore();
  dataFountain(t, t0 + 0.2, 61, 60, 540, 960, { ang: -Math.PI / 2, spread: 1.6, sp: 1500, g: 1100, rate: 34, s: 0.9 });
  c.save(); for (const y of [0, H - 110]) { c.fillStyle = P.gold; c.fillRect(-60, y, W + 120, 110); c.fillStyle = P.ink; for (let i = -2; i < 14; i++) { c.beginPath(); c.moveTo(i * 120 + (t * 200) % 120, y); c.lineTo(i * 120 + 60 + (t * 200) % 120, y); c.lineTo(i * 120 + (t * 200) % 120, y + 110); c.lineTo(i * 120 - 60 + (t * 200) % 120, y + 110); c.closePath(); c.fill(); } } c.restore();
  shout('ENORMOUS', 540, 330, 150, { fill: '#fff', sc: popIn(t, WS('finale', 4, 2), 0.2) });
  if (t > WS('finale', 4, 3)) shout('DATA BREACH!', 540, 480, 120, { fill: P.gold, sc: popIn(t, WS('finale', 4, 3), 0.2), maxW: 980 });
}, { pulse: true });
shake(WS('finale', 4, 2), 1); shake(WS('finale', 4, 3), 1.2);

const FW = [];
for (let i = 0; i < 24; i++) FW.push([172.3 + i * 0.4412, 150 + rnd(i * 4.4) * 780, 260 + rnd(i * 8.8) * 480, [P.gold, '#3DDC84', '#fff', P.red, '#FF7AA8', P.gold][i % 6]]);
scene(LS('finale', 5), 181.0, (t, lt) => {
  vgrad('#0B0F2E', '#3A1E5C', -60, 1350);
  for (let i = 0; i < 60; i++) { circ(rnd(i) * W, rnd(i * 2) * 900, 2 + rnd(i * 3) * 3); c.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))})`; c.fill(); }
  for (const [ft, x, y, col] of FW) firework(x, y, t, ft, col);
  harbour(t, 1350);
  // crowd of clones
  const rows = [[1500, 0.7, 9], [1640, 0.85, 7], [1800, 1.0, 6]];
  rows.forEach(([y, s, n], r) => { for (let i = 0; i < n; i++) { const x = (i + 0.5) * (W / n) + (r % 2) * 40 - 20; drawSprite(cloneSprite((i + r * 2) % 6), x, y + 260 * s * 0.5 + Math.sin(t * 7 + i + r) * 8 - beat(t) * 10, s); } });
  const tA = LS('finale', 5), tC = LS('finale', 6);
  if (t < tC - 0.2) { const k = popIn(t, tA + 0.05); shout('ADVANCE', 540, 330, 120, { fill: P.gold, sc: k }); shout('AUSTRALIA FAIR', 540, 470, 100, { fill: '#3DDC84', sc: popIn(t, tA + 0.5) }); }
  else if (t < 179.0) { shout("THERE'S A COPY", 540, 330, 100, { fill: '#fff', sc: popIn(t, tC) }); shout('OF ME EVERYWHERE!', 540, 460, 92, { fill: P.gold, sc: popIn(t, tC + 0.4), maxW: 1000 }); }
  else { const k = popIn(t, 179.0, 0.5); push(540, 420, k); rr(-470, -230, 940, 460, 50); fs('rgba(0,132,61,0.9)', P.gold, 10); shout("AUSTRALIA'S", 0, -120, 100, { fill: '#fff' }); shout('LATEST', 0, -10, 110, { fill: P.gold }); shout('EXPORT', 0, 120, 140, { fill: P.gold }); pop(); confetti(t, 179.0, 5, 120, { y: 500 }); }
}, { pulse: true });

// ===== OUTRO: the unsubscribe form =====
const FORM = [['Full name', 'Barry "Bazza" Battler', LE('outro', 2) - 0.6], ['Residential address', '7 Gum Tree Crt, Woop Woop NSW', LS('outro', 3)], ['Date of birth', '12/03/1984', LS('outro', 4)], ["Mother's maiden name", 'Sheila', WS('outro', 5, 2)]];
const tSubmit = 196.4;
scene(181.0, 197.25, (t, lt) => {
  vgrad('#F4F6FA', '#DDE3EE');
  const tForm = LS('outro', 1) - 0.2;
  if (t < tForm + 0.3) {
    const a = 1 - clamp((t - tForm) / 0.3);
    push(540, 760); alpha(a); circ(0, -200, 110); fs(P.blue, P.ink, 7); txt('🔒', 0, -196, { size: 110 });
    txt('Thank you', 0, 0, { size: 110, fam: FONT.uik, fill: P.navy, sc: popIn(t, 181.3) }); txt('for listening.', 0, 120, { size: 80, fam: FONT.ui, fill: P.navy, sc: popIn(t, 181.6) });
    pop();
  } else {
    push(540, 760, popIn(t, tForm, 0.45));
    cardUI(-470, -560, 940, 1120, { head: 'UNSUBSCRIBE FROM SONG', headCol: P.navy });
    txt('We’re sorry to see you go! To confirm, please provide:', 0, -390, { size: 28, fam: FONT.ui, fill: '#555', maxW: 860 });
    FORM.forEach(([lab, val, ft], i) => {
      const y = -300 + i * 175, active = t > ft && (i === 3 || t < FORM[i + 1][2]);
      txt(lab, -410, y, { size: 34, fam: FONT.uib, fill: P.ink, align: 'left' });
      rr(-410, y + 26, 820, 90, 14); fs(active ? '#EEF4FF' : '#F7F9FC', active ? P.blue : '#AAB3C5', active ? 6 : 4);
      const nch = Math.floor(clamp((t - ft) / 1.1) * val.length);
      if (t > ft) txt(val.slice(0, nch) + (active && Math.floor(t * 3) % 2 ? '|' : ''), -385, y + 72, { size: 40, fam: FONT.ui, fill: P.ink, align: 'left', maxW: 770 });
    });
    const pressed = t > tSubmit && t < tSubmit + 0.2 ? 0.93 : 1;
    push(0, 440, pressed); rr(-280, -60, 560, 120, 60); fs(P.green, P.ink, 7); txt('SUBMIT ✓', 0, 4, { size: 56, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 9 }); pop();
    pop();
    if (t > 195.4 && t < tSubmit + 0.4) { const u = ease.inOut(prog(195.4, tSubmit - 0.1, t)); cursor(lerp(950, 560, u), lerp(1700, 1200, u), 1.2, t > tSubmit ? clamp(1 - (t - tSubmit) * 3) : 0); }
    if (t > tSubmit + 0.2) { c.save(); c.globalAlpha *= clamp((t - tSubmit - 0.2) * 4); push(540, 1450); rr(-440, -70, 880, 140, 30); fs(P.green, P.ink, 6); txt('✅ Unsubscribed! Details shared.', 0, 4, { size: 44, fam: FONT.uik, fill: '#fff', maxW: 820 }); pop(); c.restore(); }
  }
  // our Aussie peeking in, tempted to fill it in
  const peek = popIn(t, LS('outro', 2) - 0.5, 0.6);
  if (peek > 0) { c.save(); push(1010, 1780 - peek * 230, 0.6, -0.35); aussie(0, 0, 1, { mood: 'happy', armR: [2.0, 0.6], holdR: (hx, hy) => emo('📱', hx, hy - 30, 90) }); pop(); c.restore(); }
}, { punch: false });

scene(197.25, 200.4, (t, lt) => {
  const fl = Math.floor(t * 5) % 2; burstBg(t, fl ? '#B5121B' : '#E63946', '#8E0E16', W / 2, 900, 20, 0.4);
  const t0 = 197.25;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.4; const u = ease.out(prog(t0 + i * 0.08, t0 + 0.8 + i * 0.08, t)); const r = lerp(1200, 520, u); const x = 540 + Math.cos(a) * r, y = 1000 + Math.sin(a) * r * 0.8; ibis(x, y + 150, 0.55, { hood: true, flip: Math.cos(a) > 0, walk: t * 14 + i, open: Math.abs(Math.sin(t * 9 + i)) * 0.6 }); folder(x + (Math.cos(a) > 0 ? -60 : 60), y - 60, 0.5, Math.sin(t * 5 + i) * 0.3, 'FORM'); }
  aussie(540, 1380, 0.95, { mood: 'annoyed', mouth: singing(t), ...POSE.facepalm, sweat: t });
  stamp('HACKED AGAIN', 540, 400, t, t0 + 0.4, { size: 96, rot: -0.1, bg: '#fff' });
});
shake(197.65, 1.2);

scene(200.4, DURATION + 1, (t, lt) => {
  burstBg(t, P.green, P.gold, W / 2, 820, 24, 0.3);
  dots('#000', 0.06);
  const k = popIn(t, 200.45, 0.5);
  push(540, 470, k * (1 + beat(t) * 0.03), -0.04);
  rr(-480, -250, 960, 500, 60); fs(P.ink, P.gold, 10);
  shout("AUSTRALIA'S", 0, -140, 110, { fill: '#fff' }); shout('LATEST', 0, -20, 130, { fill: P.gold }); shout('EXPORT', 0, 130, 170, { fill: P.gold });
  pop();
  if (t > 201.0) { const kk = popIn(t, 201.04, 0.3); push(800, 820, kk, 0.15); starburst(0, 0, 200, 150, 16, P.red, t * 0.5); txt('NOT', 0, -40, { size: 70, fam: FONT.pop, fill: '#fff', stroke: P.ink, sw: 10 }); txt('AGAIN!', 0, 40, { size: 70, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 10 }); pop(); }
  const d = Math.sin(t * Math.PI * 2 / 0.8824);
  aussie(400, 1390 + bob(t, 14), 0.8, { mood: 'happy', armL: [0.4, 0.2], armR: [2.5 + d * 0.3, 0.6 + d * 0.3], look: [0.5, 0] });
  ibis(830, 1380 + bob(t + 0.2, 16), 0.7, { hood: true, flip: true, wing: (d + 1) * 0.4, open: 0.3 });
  ibis(150, 1420 + bob(t + 0.1, 16), 0.55, { vest: true, glasses: true, wing: (1 - d) * 0.4 });
  const ck = popIn(t, 201.8, 0.5);
  push(540, 1560, ck); rr(-480, -90, 960, 180, 40); fs('#fff', P.ink, 7);
  txt('🇦🇺 Tag a mate', 0, -32, { size: 52, fam: FONT.pop, fill: P.green }); txt("(they've probably already got your details)", 0, 34, { size: 32, fam: FONT.uib, fill: P.ink, maxW: 900 }); pop();
  confetti(t, 200.45, 9, 100, { y: 470 });
}, { pulse: true, punch: true });

// ---------------- overlays ----------------
const HACKS = [21.0, 60.4, 74.3, WS('chorus2', 3, -1), 102.4, LS('verse4', 4) + 0.6, ...BINGO_ORDER.map((_, i) => tBingo0 + i * bingoStep), 130.2, 149.3, LS('chorus3', 2) + 0.4, LS('chorus3', 6) + 0.2, 197.65];
function hud(t) {
  const vis = (t > 20.35 && t < 181.0) || (t > 197.4 && t < 200.4);
  if (!vis) return;
  let n = 0, last = -9; for (const e of HACKS) if (t >= e) { n++; last = e; }
  const extra = t > LS('finale', 0) && t < 181 ? Math.floor(prog(LS('finale', 0), LE('finale', 2), t) * 30) : 0;
  const k = 1 + 0.4 * Math.exp(-(t - last) * 7);
  push(130, 195, k * 0.82);
  rr(-120, -56, 240, 112, 24); fs(P.red, P.ink, 6);
  txt('TIMES HACKED', 0, -26, { size: 24, fam: FONT.uik, fill: '#fff' });
  txt(String(n + (t > 181 ? 30 : extra)), 0, 22, { size: 60, fam: FONT.pop, fill: P.gold, stroke: P.ink, sw: 9 });
  pop();
}
const isCorp = (l) => l.sec === 'intro' || (l.sec === 'outro' && !/not again/i.test(l.text));
function chyron(l, t) {
  const enter = ease.out(clamp((t - l.s + 0.15) / 0.25));
  const y = 1475;
  push(0, (1 - enter) * 50); alpha(enter);
  rr(40, y - 64, 1000, 128, 16); fs('rgba(255,255,255,0.97)', P.ink, 6);
  rr(40, y - 112, 250, 52, 10); fs(P.red, P.ink, 5); txt(l.sec === 'intro' ? 'BREAKING' : 'NOTICE', 165, y - 85, { size: 30, fam: FONT.uik, fill: '#fff' });
  const shown = l.words.filter((w) => t >= w[1] - 0.05).map((w) => w[0]).join(' ');
  const size = l.text.length > 42 ? 36 : 42;
  txt(shown, 70, y + 2, { size, fam: FONT.uib, fill: P.ink, align: 'left', maxW: 940 });
  pop();
}
function popCaption(l, t) {
  const size = 84, maxW = 940, fam = FONT.pop;
  c.font = F(size, fam); const sp = c.measureText(' ').width;
  const words = l.words.map((w) => ({ s: w[1], txt: w[0].toUpperCase(), w: 0 }));
  const rows = []; let row = [], rw = 0;
  for (const w of words) { w.w = c.measureText(w.txt).width; if (row.length && rw + sp + w.w > maxW) { rows.push({ row, rw }); row = []; rw = 0; } if (row.length) rw += sp; w.x = rw; row.push(w); rw += w.w; }
  if (row.length) rows.push({ row, rw });
  const lh = size * 1.1, enter = ease.out(clamp((t - l.s + 0.15) / 0.18));
  const y0 = 1460 - ((rows.length - 1) * lh) / 2 + (1 - enter) * 30;
  rows.forEach(({ row: r, rw: rwid }, i) => {
    const sc = Math.min(1, maxW / rwid);
    for (const w of r) {
      const on = t >= w.s - 0.03, d = t - w.s;
      const k = on && d < 0.2 ? 1 + 0.22 * (1 - d / 0.2) : 1;
      txt(w.txt, 540 + (-rwid / 2 + w.x + w.w / 2) * sc, y0 + i * lh, { size: size * sc, fam, fill: on ? P.gold : '#fff', stroke: P.ink, sw: 17, shadow: P.ink, sh: 0.08, sc: k, a: enter });
    }
  });
}
function captions(t) {
  const L = DATA.lyrics; let cur = -1;
  for (let i = 0; i < L.length; i++) { const l = L[i]; const nx = i + 1 < L.length ? L[i + 1].s : 1e9; const end = Math.min(l.e + 0.7, nx - 0.12); if (t >= l.s - 0.15 && t < end) cur = i; }
  if (cur < 0) return;
  const l = L[cur];
  if (l.sec === 'outro' && /^Not again/.test(l.text)) return; // shown in the end card
  if (isCorp(l)) chyron(l, t); else popCaption(l, t);
}
const WIPES = [42.9, 59.6, 73.66, 87.88, 101.9, 118.0, 129.4, 150.7, 165.1, 181.0, 200.4];
function wipe(p) {
  const slant = 0.45 * W, BW = 1.9 * W, X0 = -0.6 * W + (p - 0.5) * 2 * 2.3 * W;
  c.save(); c.beginPath(); c.moveTo(X0, -60); c.lineTo(X0 + BW, -60); c.lineTo(X0 + BW + slant, H + 60); c.lineTo(X0 + slant, H + 60); c.closePath();
  c.fillStyle = P.green; c.fill(); c.lineWidth = 14; c.strokeStyle = P.ink; c.stroke(); c.clip();
  c.fillStyle = P.gold; for (let k = -2; k < 30; k++) { const sx = X0 + k * 170; c.beginPath(); c.moveTo(sx, -60); c.lineTo(sx + 80, -60); c.lineTo(sx + 80 + slant, H + 60); c.lineTo(sx + slant, H + 60); c.closePath(); c.fill(); }
  c.restore();
  const kx = X0 + BW / 2 + slant / 2; emo('🦘', kx, 1000 - Math.abs(Math.sin(p * Math.PI * 3)) * 260, 300);
}

// ---------------- main ----------------
SCENES.sort((a, b) => a.s - b.s);
export function render(ctx, t) {
  setCtx(ctx);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  c.fillStyle = P.ink; c.fillRect(0, 0, W, H);
  let S = SCENES[0]; for (const s of SCENES) if (t >= s.s) S = s;
  const lt = t - S.s;
  let sh = 0; for (const [s0, a] of SHAKES) { const d = t - s0; if (d >= 0 && d < 0.4) sh += a * Math.exp(-d * 11); }
  const punch = S.punch === false ? 1 : 1 + 0.07 * (1 - ease.out(clamp(lt / 0.28)));
  const pulse = S.pulse ? 1 + 0.015 * beat(t) : 1;
  const z = punch * pulse * (sh > 0.01 ? 1.04 : 1);
  c.save();
  c.translate(W / 2 + (rnd(t * 77.7) - 0.5) * 46 * sh, H / 2 + (rnd(t * 91.3) - 0.5) * 46 * sh); c.scale(z, z); c.translate(-W / 2, -H / 2);
  S.f(t, lt, S);
  c.restore();
  c.globalAlpha = 1;
  hud(t);
  captions(t);
  for (const w of WIPES) { const p = (t - (w - 0.25)) / 0.5; if (p > 0 && p < 1) wipe(p); }
}
