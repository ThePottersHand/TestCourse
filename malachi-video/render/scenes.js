'use strict';
// ---------------------------------------------------------------------------
// Scenes. Each draws the illustration layer for one or more lyric lines.
// S.lt = seconds since the scene began; S.L(k) = seconds since line k began;
// S.D(k) = duration of line k; S.E(k) = seconds since line k's echo began.
// ---------------------------------------------------------------------------

// big bouncing title word, letter by letter
function bounceWord(str, x, y, size, fill, lt, pulse, o = {}) {
  font(size, FT);
  const ws = [...str].map(ch => c.measureText(ch).width);
  const total = ws.reduce((a, b) => a + b, 0);
  let px = x - total / 2;
  [...str].forEach((ch, i) => {
    const d = (o.delay || 0) + i * (o.stagger ?? 0.06);
    const k = o.drop ? back((lt - d) / 0.5) : pop(lt, d, 0.4);
    const bob = Math.sin((lt + i * 0.35) * 5) * 6 + pulse * (o.pulseAmt ?? 14) * (i % 2 ? 1 : 0.6);
    const dy = o.drop ? (1 - k) * -320 : 0;
    const sc = o.drop ? clamp(k * 3, 0, 1) : k;
    withT(px + ws[i] / 2, y - bob + dy, sc, Math.sin(lt * 3 + i) * 0.04, () => otext(ch, 0, 0, size, fill, { lw: size * 0.13 }));
    px += ws[i];
  });
}
function kidsRow(xs, lt, pulse, seed = 0, arms = 'up') {
  xs.forEach((x, i) => {
    const k = kid(i + seed);
    const wave = Math.sin(lt * 7 + i * 1.7);
    k.jump = Math.max(0, Math.sin(lt * 6.8 + i * 1.3)) * 18 + pulse * 22;
    if (arms === 'up') { k.armL = 2.6 + wave * 0.25; k.armR = 2.6 - wave * 0.25; }
    else if (arms === 'wave') { k.armL = 0.3; k.armR = 2.4 + wave * 0.4; }
    k.mouth = 'open'; k.look = i < xs.length / 2 ? 6 : -6;
    person(x, GROUND + 10, k);
  });
}
function sparkleField(n, seed, lt, x0, y0, w, h, col = '#fff') {
  for (let i = 0; i < n; i++) {
    const tw = 0.5 + 0.5 * Math.sin(lt * (3 + rnd(i + seed) * 3) + i * 2);
    withT(x0 + rnd(i * 3 + seed) * w, y0 + rnd(i * 7 + seed) * h, 0.4 + tw * 0.8, lt * 0.5, () => sparkle(16, col), tw);
  }
}
function shoutBurst(text, x, y, r, rot, lt, col = '#fff', tcol = '#ff4d6d', life = 1.6) {
  if (lt < -0.05 || lt > life + 0.3) return;
  const k = pop(lt, 0, 0.3) * (1 - easeIn(inv(life, life + 0.3, lt)));
  withT(x, y, k * (1 + 0.04 * Math.sin(lt * 18)), rot, () => {
    burst(r, col);
    const rows = text.split('\n'), maxLen = Math.max(...rows.map(x => x.length));
    const sz = Math.min(r * 0.75, (2.2 * r) / (0.62 * Math.max(4, maxLen)));
    rows.forEach((row, i) => otext(row, 0, 4 + (i - (rows.length - 1) / 2) * sz * 1.05, sz, tcol, { lw: sz * 0.14 }));
  });
}
function nameTag(text, sub, x, y, lt, d, col = '#ff7a59') {
  const k = pop(lt, d, 0.5);
  withT(x, y, k, Math.sin(lt * 2) * 0.02, () => {
    ribbon(text, 0, 0, 54, col);
    if (sub) withT(0, 70, 1, 0, () => pill(sub, 0, 0, 34, '#fff', OUT));
  });
}

// ---------------- INTRO / OUTRO ----------------
function sceneTitle(S) {
  const lt = S.lt;
  withT(CX, 410, 1, 0, () => {
    withT(0, 0, 1, lt * 0.15, () => rays(900, 14, 'rgba(255,255,255,.18)', 0, 0.5));
    glowDisc(520, '#fff7c2', 0.7);
  });
  // shouts
  shoutBurst('MALACHI!', 330, 215, 120, -0.14, S.L(0), '#fff', '#ff4d6d');
  shoutBurst('MALACHI!', 1590, 215, 120, 0.14, S.L(1), '#fff', '#3a7bd5');
  shoutBurst('HEY!', 960, 135, 92, 0.05, S.L(2), '#ffd23f', '#ff4d6d', 1.4);
  bounceWord('MALACHI', CX, 395, 240, '#ffd23f', lt, S.pulse, { delay: 0.25, stagger: 0.1, drop: true, pulseAmt: 18 });
  withT(CX, 555, pop(lt, 1.1, 0.5), 0, () => otext('God’s Messenger!', 0, 0, 100, '#fff', { lw: 15 }));
  withT(CX, 668, pop(lt, 1.7, 0.5), 0, () => {
    pill('say it:  MAL - uh - kai', 0, 0, 44, OUT, '#fff', { lw: 0 });
  });
  // kids at the sides
  kidsRow([170, 370, 1550, 1750], lt, S.pulse, 0, 'up');
  sparkleField(14, 3, lt, 150, 150, 1620, 500);
}
function sceneOutro(S) {
  const lt = S.lt;
  withT(CX, 410, 1, 0, () => {
    withT(0, 0, 1, lt * 0.2, () => rays(900, 14, 'rgba(255,255,255,.2)', 0, 0.5));
    glowDisc(520, '#fff7c2', 0.7);
  });
  const endT = S.L(2) - 1.0; // end card after the final HEY
  shoutBurst('MALACHI!', 330, 215, 120, -0.14, S.L(0), '#fff', '#ff4d6d', 1.8);
  shoutBurst('GOD’S\nMESSENGER!', 1560, 215, 150, 0.12, S.L(1), '#fff', '#3a7bd5', 1.9);
  shoutBurst('HEY!', 960, 150, 110, -0.05, S.L(2), '#ffd23f', '#ff4d6d', 1.3);
  bounceWord('MALACHI', CX, endT > 0 ? 330 : 395, 240, '#ffd23f', lt, S.pulse, { stagger: 0.08, pulseAmt: 22 });
  if (endT < 0) withT(CX, 555, pop(lt, 0.4), 0, () => otext('God’s Messenger!', 0, 0, 100, '#fff', { lw: 15 }));
  // end card: what we learned
  if (endT > 0) {
    withT(CX, 480, pop(endT, 0, 0.5), 0, () => otext('God keeps His promises!', 0, 0, 84, '#fff', { lw: 13 }));
    const facts = [['“My Messenger”', '#ff5964'], ['Last book of the O.T.', '#3a7bd5'], ['4 chapters', '#2ecc71'], ['God never changes', '#8e5cf7']];
    facts.forEach(([txt, col], i) => {
      const x = [720, 1200, 720, 1200][i], y = [575, 575, 665, 665][i];
      withT(x, y, pop(endT, 0.5 + i * 0.25), Math.sin(lt * 2 + i) * 0.03, () => pill(txt, 0, 0, 36, col, '#fff'));
    });
    // final little shout heard at the very end
    shoutBurst('MALACHI!', 1660, 420, 95, 0.1, S.t - 187.78, '#fff', '#ff8c42', 1.4);
  }
  kidsRow([170, 370, 1550, 1750], lt, S.pulse, 2, 'up');
  sparkleField(16, 9, lt, 150, 150, 1620, 500);
}

// ---------------- VERSE 1 ----------------
function sceneShelf(S) {
  const lt = S.lt, l1 = S.L(1);
  const out = easeIO(inv(-0.2, 0.4, l1));
  const N = 39, x0 = 420, x1 = 1500, bw = (x1 - x0) / N, base = 610;
  const cols = ['#ff5964', '#3ab0ff', '#ffc93c', '#7bd389', '#b68cff', '#ff8c42', '#2ec4b6', '#ff7eb6'];
  withT(0, out * 80, 1, 0, () => {
    withT(CX, 245, pop(lt, 0.1, 0.5), 0, () => otext('THE OLD TESTAMENT', 0, 0, 76, '#fff', { lw: 12 }));
    withT(CX, 330, pop(lt, 0.6), 0, () => pill('39 books', 0, 0, 38, '#ff7a59'));
    rr(x0 - 30, base, x1 - x0 + 60, 28, 8); sf('#a8703e', 6);
    for (let i = 0; i < N; i++) {
      const k = back((lt - 0.15 - i * 0.022) / 0.35);
      if (k <= 0) continue;
      const last = i === N - 1;
      const h = last ? 200 + S.pulse * 8 : 120 + rnd(i) * 70;
      const x = x0 + i * bw;
      withT(x + bw / 2, base, 1, 0, () => {
        c.save(); c.scale(1, k);
        if (last) { withT(0, -h / 2, 1, 0, () => glowDisc(150, '#fff3a0', 0.9)); }
        rr(-bw / 2 + 1.5, -h, bw - 3, h, 4); sf(last ? '#ffd23f' : cols[i % cols.length], 3);
        c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-bw / 2 + 5, -h + 14, bw - 10, 4); c.fillRect(-bw / 2 + 5, -24, bw - 10, 4);
        c.restore();
      });
    }
    // pointer to the last book
    const ax = x0 + (N - 0.5) * bw, bob = Math.sin(lt * 6) * 10;
    withT(ax, 380 + bob, pop(lt, 1.2), 0, () => {
      c.beginPath(); c.moveTo(-26, -30); c.lineTo(26, -30); c.lineTo(26, 10); c.lineTo(44, 10); c.lineTo(0, 50); c.lineTo(-44, 10); c.lineTo(-26, 10); c.closePath(); sf('#ff4d6d', 6);
    });
    withT(ax - 30, 300 + bob * 0.5, pop(lt, 1.35), 0.06, () => pill('the LAST one!', 0, 0, 36, '#fff', OUT));
  }, 1 - out);
  // the little book pops out with a message
  if (l1 > -0.2) {
    const g = easeOut(inv(-0.2, 0.5, l1));
    const bx = lerp(x0 + (N - 0.5) * bw, CX - 60, g), by = lerp(510, 430, g), sc = lerp(0.12, 1, g);
    withT(bx, by, sc, Math.sin(lt * 2.2) * 0.04, () => {
      glowDisc(330, '#fff3a0', 0.8 * g);
      bookCover(260, 340, '#c0392b', 'MALACHI', 'Book 39');
    });
    const e = inv(0.6, 1.6, l1);
    if (e > 0) {
      const ex = lerp(CX, 1420, easeOut(e)), ey = lerp(430, 260, easeOut(e)) + Math.sin(e * 9) * 18;
      for (let i = 1; i < 7; i++) { const te = clamp(e - i * 0.04, 0, 1); withT(lerp(CX, 1420, easeOut(te)), lerp(430, 260, easeOut(te)), 0.9 - i * 0.1, lt * 2 + i, () => sparkle(18, '#fff7c2')); }
      withT(ex, ey, 0.6 + e * 0.6, -0.15 + Math.sin(lt * 5) * 0.06, () => envelope(170, 116));
    }
  }
}
function sceneChapters(S, variant) {
  const lt = S.lt;
  const D = S.D(0);
  withT(CX, 250, pop(lt, variant ? 0.2 : 1.6, 0.5), 0, () => otext(variant ? 'A MESSAGE SO TRUE!' : 'ONLY 4 CHAPTERS!', 0, 0, 70, '#fff', { lw: 11 }));
  withT(CX, 690, pop(lt, 0, 0.5), 0, () => openBook(560, 150, 0.8 + 0.2 * S.pulse));
  const cols = ['#ff5964', '#ffc93c', '#3ab0ff', '#7bd389'];
  for (let i = 0; i < 4; i++) {
    const d = 0.15 + i * Math.min(0.32, D / 8);
    const k = pop(lt, d, 0.5);
    if (k <= 0) continue;
    const x = CX + (i - 1.5) * 240, y = 455 - (i === 1 || i === 2 ? 22 : 0) - Math.sin(lt * 5 + i) * 8 - S.pulse * 10;
    const fly = 1 - easeOut(inv(d, d + 0.45, lt));
    withT(x, y + fly * 220, k, (i - 1.5) * 0.06, () => {
      rr(-85, -100, 170, 200, 26); sf(cols[i], 7);
      otext('CHAPTER', 0, -62, 26, '#fff', { font: FL, lw: 5, shadow: false });
      otext(String(i + 1), 0, 18, 120, '#fff', { lw: 14 });
      if (variant) withT(62, 78, pop(lt, d + 0.5), 0, () => checkBadge(34));
    });
  }
  if (!variant) for (let i = 0; i < 3; i++) {
    const d = 1.9 + i * 0.25;
    withT([330, 1590, 1590][i], [430, 430, 250][i], pop(lt, d) * (1 + 0.05 * Math.sin(lt * 9 + i)), [-0.2, 0.2, 0][i], () => { speech(110, 90, i ? -40 : 40, 80); otext('!!', 0, 2, 54, '#ff4d6d', { lw: 0, shadow: false }); });
  }
}
function sceneMessenger(S) {
  const lt = S.lt;
  withT(-200, -200, 1, 0.55, () => { c.fillStyle = 'rgba(255,250,210,.28)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(1500, -120); c.lineTo(1500, 380); c.closePath(); c.fill(); });
  const walk = Math.sin(lt * 7);
  withT(1270, GROUND, pop(lt, 0.4), 0, () => signpost('THIS WAY!', 1, '#ffd23f'));
  person(720 + easeOut(inv(0, 1.2, lt)) * 60, GROUND, Object.assign({}, MALACHI, {
    s: 1.08, jump: Math.abs(walk) * 10, armL: 0.25, armR: 1.75 + 0.1 * walk, mouth: 'open', look: 8,
    holdL: () => withT(10, 18, 0.55, 0.3, () => scrollProp(70, 110, 3)),
  }));
  nameTag('MALACHI', 'means “My Messenger”', 960, 225, lt, 0.7, '#ff7a59');
}
function scenePeople(S) {
  const lt = S.lt, l1 = S.L(1);
  const dimK = inv(0, 1.4, l1);
  c.fillStyle = `rgba(30,25,70,${0.32 * dimK})`; c.fillRect(0, 0, W, H);
  const xs = [560, 800, 1120, 1360];
  xs.forEach((x, i) => {
    const k = kid(i + 2); k.s = 0.92;
    k.look = [-8, 8, -8, 8][i]; k.mouth = l1 > 0.2 ? 'sad' : 'flat';
    k.armL = i === 1 ? 2.7 : 0.3; // scratching heads
    k.armR = i === 2 ? 2.7 : 0.3;
    withT(0, (1 - pop(lt, i * 0.12, 0.5)) * 300, 1, 0, () => person(x, GROUND, k));
    const qk = pop(lt, 0.5 + i * 0.18) * (1 - dimK * 0.6);
    withT(x + (i % 2 ? 20 : -20), 360 + Math.sin(lt * 4 + i) * 12, qk, Math.sin(lt * 3 + i) * 0.25, () => otext('?', 0, 0, 90, '#fff', { lw: 12 }));
  });
  // love not burning bright: heart dims and its flame shrinks
  if (l1 > -0.3) {
    const k = pop(l1, -0.3, 0.5), g = dimK;
    const col = mixHex('#ff4d6d', '#8d8aa0', g);
    withT(CX, 255 + g * 20, k, g * 0.25, () => {
      const fl = lerp(1, 0.25, g) * (1 + 0.15 * Math.sin(lt * 20));
      withT(0, -95, 1, 0, () => { c.beginPath(); c.moveTo(0, -60 * fl); c.quadraticCurveTo(34 * fl, -10 * fl, 0, 14); c.quadraticCurveTo(-34 * fl, -10 * fl, 0, -60 * fl); sf('#ffb02e', 5); });
      heart(80, col);
      c.lineWidth = 5; c.strokeStyle = OUT;
      for (const ex of [-24, 24]) { c.beginPath(); c.arc(ex, -12, 8, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      c.beginPath(); c.arc(0, 30, 12, Math.PI * 1.2, Math.PI * 1.8); c.stroke();
    });
  }
}
function sceneLove(S) {
  const lt = S.lt, l1 = S.L(1);
  const xs = [560, 800, 1120, 1360];
  // God's love shining down
  withT(CX, 250, 1, 0, () => {
    withT(0, 0, 1, lt * 0.3, () => rays(1300, 16, `rgba(255,245,190,${0.22 + 0.1 * S.pulse})`, 0, 0.45));
    glowDisc(420, '#fff1b0', 0.9);
  });
  c.fillStyle = 'rgba(255,245,200,.22)';
  c.beginPath(); c.moveTo(CX - 90, 300); c.lineTo(CX + 90, 300); c.lineTo(1500, GROUND); c.lineTo(420, GROUND); c.closePath(); c.fill();
  xs.forEach((x, i) => {
    const k = kid(i + 2); k.s = 0.92;
    const turned = l1 > 0.15 + i * 0.12;
    // before: facing away; after: turning back towards the heart
    const away = i < 2 ? 1 : -1;
    k.look = turned ? (i < 2 ? 10 : -10) : away * 10;
    k.flip = !turned && i < 2 ? false : false;
    k.mouth = turned ? 'open' : 'smile';
    k.armL = turned ? 2.5 : 0.3; k.armR = turned ? 2.5 : 0.3;
    k.jump = turned ? Math.max(0, Math.sin(lt * 7 + i)) * 16 : 0;
    person(x, GROUND, k);
  });
  withT(CX, 260, elastic(inv(0, 0.9, lt)) * (1 + 0.08 * S.pulse), 0, () => heart(110, '#ff4d6d'));
  // turn-around arrows
  if (l1 > -0.1) {
    const p = easeOut(inv(-0.1, 0.8, l1));
    curvedArrow(330, 640, 250, 380, 480, 330, '#ffd23f', 24, p);
    curvedArrow(1590, 640, 1670, 380, 1440, 330, '#ffd23f', 24, p);
    withT(CX, 470, pop(l1, 0.5), 0, () => pill('Come back to God!', 0, 0, 40, '#fff', OUT));
  }
  sparkleField(10, 21, lt, 500, 150, 920, 300, '#fff7c2');
}

// ---------------- CHORUS ----------------
const TITLE_COLS = [['#ffd23f', '#6ff3ff'], ['#7bf1a8', '#ffd23f'], ['#ff9ed2', '#fff27a']];
function sceneChorusTitle(S) {
  const lt = S.lt, occ = S.occ % 3;
  const [c1, c2] = TITLE_COLS[occ];
  withT(CX, 360, 1, 0, () => { withT(0, 0, 1, lt * 0.4, () => rays(1100, 18, 'rgba(255,255,255,.14)', 0, 0.5)); glowDisc(480, '#ffffff', 0.35); });
  bounceWord('MALACHI!', CX, 285, 210, c1, S.L(0) + 0.15, S.pulse, { stagger: 0.04, pulseAmt: 18 });
  const e = S.E(0);
  if (e > -0.1) withT(CX, 470, pop(e, -0.05, 0.35) * (1 + 0.05 * Math.sin(lt * 14)), -0.03, () => otext('(MALACHI!)', 0, 0, 120, c2, { lw: 16 }));
  kidsRow([200, 420, 1500, 1720], lt, S.pulse, occ * 2, 'up');
  // megaphone cones near the kids
  for (const [x, sd] of [[640, 1], [1280, -1]]) {
    withT(x, 650, pop(lt, 0.2), sd * -0.3 + Math.sin(lt * 6) * 0.05, () => {
      c.save(); c.scale(sd, 1);
      c.beginPath(); c.moveTo(-60, -20); c.lineTo(40, -60); c.lineTo(40, 60); c.lineTo(-60, 20); c.closePath(); sf('#ff7a59', 6);
      rr(-80, -24, 26, 48, 8); sf('#ffd23f', 5);
      c.restore();
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(sd * 60, 0, 30 + i * 22 + (lt * 60 % 22), -0.6, 0.6); if (sd < 0) { c.beginPath(); c.arc(sd * 60, 0, 30 + i * 22 + (lt * 60 % 22), Math.PI - 0.6, Math.PI + 0.6); } c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke(); }
    });
  }
}
function sceneSky(S) {
  const lt = S.lt;
  withT(CX, 120, 1, 0, () => { withT(0, 0, 1, Math.PI / 2 - 0.5, () => rays(900, 10, 'rgba(255,240,170,.28)', 0, 0.45)); glowDisc(400, '#fff3b0', 0.9); });
  [[620, 150, 1.1], [960, 120, 1.4], [1300, 150, 1.1]].forEach(([x, y, s], i) => withT(x + Math.sin(lt + i) * 14, y, s * pop(lt, i * 0.1), 0, () => cloud(1)));
  const d = easeOut(inv(0.1, 1.4, lt));
  const sx = lerp(CX, 900, d), sy = lerp(150, 420, d);
  for (let i = 1; i < 8; i++) { const dd = easeOut(inv(0.1, 1.4, lt - i * 0.06)); withT(lerp(CX, 900, dd) + Math.sin(i) * 20, lerp(150, 420, dd), 1 - i * 0.1, lt * 3 + i, () => sparkle(20, '#fff7c2')); }
  withT(sx, sy + Math.sin(lt * 4) * 8, pop(lt, 0.1, 0.4), Math.sin(lt * 2) * 0.08, () => { glowDisc(200, '#fff3b0', 0.8); scrollProp(170, 220, 4); });
  person(560, GROUND, Object.assign({}, MALACHI, { s: 1.0, armL: 2.7, armR: 2.4, mouth: 'open', look: 10, jump: S.pulse * 10 }));
  withT(1390, 470, pop(lt, 1.2), 0.05, () => { speech(380, 120, -150, 110); otext('From God!', 0, 4, 60, '#3a7bd5', { lw: 0, shadow: false }); });
}
function sceneHeartSeen(S) {
  const lt = S.lt;
  withT(CX, 230, pop(lt, 0.1), 0, () => ribbon('GOD SEES OUR HEARTS!', 0, 0, 56, '#8e5cf7'));
  withT(CX, 500, (1 + 0.07 * S.pulse) * elastic(inv(0, 0.8, lt)), 0, () => {
    glowDisc(260, '#ffd0e0', 0.7);
    heart(130, '#ff4d6d');
    c.lineWidth = 6; c.strokeStyle = OUT;
    for (const ex of [-38, 38]) { ell(ex, -26, 10, 13); c.fillStyle = OUT; c.fill(); }
    c.beginPath(); c.arc(0, 4, 26, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  });
  // magnifying glass circling the heart
  const a = lt * 2.4;
  withT(CX + Math.cos(a) * 190, 480 + Math.sin(a) * 110, pop(lt, 0.4), 0.6, () => {
    rr(52, -14, 120, 28, 12); sf('#8a5a32', 6);
    circ(0, 0, 66); sf('rgba(200,240,255,.45)', 12); circ(0, 0, 66); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; ell(-22, -22, 16, 9, -0.7); c.fill();
  });
  // a "mask" can't hide anything: shows up then gets X'ed
  withT(1480, 470, pop(lt, 0.8), -0.1, () => {
    ell(0, 0, 90, 70); sf('#ffd23f', 6);
    for (const ex of [-34, 34]) { ell(ex, -8, 20, 14); c.fillStyle = OUT; c.fill(); }
    c.beginPath(); c.arc(0, 18, 34, 0.15 * Math.PI, 0.85 * Math.PI); c.lineWidth = 6; c.strokeStyle = OUT; c.stroke();
    withT(0, 0, pop(lt, 1.4, 0.35), 0, () => cross(1.3));
  });
  withT(1480, 330, pop(lt, 0.9), 0.06, () => pill('No fooling!', 0, 0, 40, '#fff', OUT));
}
function sceneGift(S) {
  const lt = S.lt, D = S.D(0);
  const lid = easeOut(inv(0.5, 0.9, lt)) * 110 + Math.sin(lt * 6) * 6;
  withT(CX, 690, pop(lt, 0, 0.5) * (1 + 0.04 * S.pulse), 0, () => giftBox(300, 230, lid, '#ff5964'));
  if (lt > 0.6) {
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + (rnd(i) - 0.5) * 2.2, p = (lt - 0.6 + rnd(i + 4) * 0.8) % 1.6;
      withT(CX + Math.cos(a) * p * 260, 420 + Math.sin(a) * p * 220, 1 - p / 1.6, p * 4, () => sparkle(26, ['#fff', '#ffd23f', '#ff9ed2'][i % 3]));
    }
    withT(CX, 320 - lid * 0.2, pop(lt, 0.7), Math.sin(lt * 3) * 0.06, () => ribbon('MY BEST!', 0, 0, 58, '#ff8c42'));
  }
  const bd = D * 0.5;
  withT(470, 430, pop(lt, bd), -0.08, () => { checkBadge(60, '#2ecc71'); otext('FAITHFUL', 0, 100, 50, '#fff', { lw: 9 }); });
  withT(1450, 430, pop(lt, bd + 0.4), 0.08, () => { checkBadge(60, '#3ab0ff'); otext('TRUE', 0, 100, 50, '#fff', { lw: 9 }); });
}
function sceneLovesYou(S, variant) {
  const lt = S.lt;
  withT(CX, 440, 1, 0, () => { withT(0, 0, 1, lt * 0.35, () => rays(1100, 16, 'rgba(255,255,255,.16)', 0, 0.5)); glowDisc(420, '#ffd6e8', 0.7); });
  for (let i = 0; i < 14; i++) {
    const p = (lt * 0.35 + rnd(i)) % 1;
    withT(200 + rnd(i + 9) * 1520 + Math.sin(lt * 2 + i) * 30, 760 - p * 640, (0.3 + rnd(i + 2) * 0.4) * Math.sin(p * Math.PI), Math.sin(lt + i) * 0.3, () => heart(40, ['#ff4d6d', '#ff9ed2', '#fff'][i % 3], 5, false));
  }
  const k = elastic(inv(0, 0.9, lt)) * (1 + 0.08 * S.pulse);
  withT(CX, 450, k, 0, () => {
    heart(170, '#ff4d6d', 8);
    otext(variant ? 'FAITHFUL!' : 'YOU!', 0, -10, variant ? 66 : 130, '#fff', { lw: variant ? 10 : 16 });
  });
  if (variant) {
    withT(470, 470, pop(lt, 0.5), -0.06, () => { scrollProp(150, 190, 3); otext('THEN', 0, 140, 56, '#ffd23f', { lw: 10 }); });
    withT(1450, GROUND, pop(lt, S.D(0) * 0.55), 0, () => {
      const k2 = kid(4); k2.armL = 2.6; k2.armR = 2.6; k2.mouth = 'open'; k2.jump = S.pulse * 14; k2.s = 0.85;
      person(0, 0, k2);
      otext('NOW!', 0, -300, 56, '#ffd23f', { lw: 10 });
    });
  }
}
function sceneRainbow(S, fin) {
  const lt = S.lt, D = S.D(0);
  const p = easeOut(inv(0.05, Math.min(1.6, D * 0.45), lt));
  withT(CX, 720, 1, 0, () => {
    RAINBOW.forEach((col, i) => {
      const r = 470 - i * 38;
      c.beginPath(); c.arc(0, 0, r, Math.PI, Math.PI + Math.PI * p);
      c.lineCap = 'butt'; c.lineWidth = 40; c.strokeStyle = col; c.stroke();
    });
    c.beginPath(); c.arc(0, 0, 490, Math.PI, Math.PI + Math.PI * p); c.lineWidth = 6; c.strokeStyle = OUT; c.stroke();
    c.beginPath(); c.arc(0, 0, 470 - 5 * 38 - 20, Math.PI, Math.PI + Math.PI * p); c.stroke();
  });
  withT(490, 710, pop(lt, 0), 0, () => cloud(1.25));
  withT(1430, 710, pop(lt, Math.min(1.5, D * 0.45)), 0, () => cloud(1.25));
  withT(1650, 250, pop(lt, 0.2), lt * 0.3, () => { rays(170, 12, 'rgba(255,210,63,.7)', 0, 0.4); circ(0, 0, 70); sf('#ffd23f', 6); });
  withT(CX, 450, pop(lt, Math.min(1.7, D * 0.5)), -0.08 + Math.sin(lt * 3) * 0.03, () => {
    rr(-300, -62, 600, 124, 20); sf('#2ecc71', 7);
    otext(fin ? 'NO LIE!' : 'PROMISE KEPT!', 30, 6, 64, '#fff', { lw: 10 });
    withT(-240, 0, 0.8, 0, () => check(1, '#fff', 20));
  });
}

// ---------------- VERSE 2 ----------------
function sceneSheep(S) {
  const lt = S.lt;
  withT(600, GROUND, pop(lt, 0.1, 0.5), 0, () => sheep({ sick: true, bob: Math.abs(Math.sin(lt * 2)) * 3 }));
  withT(1320, GROUND, pop(lt, 0.5, 0.5), 0, () => {
    glowDisc(260, '#fff7c2', 0.6);
    sheep({ flip: true, bob: Math.abs(Math.sin(lt * 6)) * 10 + S.pulse * 6 });
    withT(-30, -150, pop(lt, 1.0), 0.2, () => rosette(36));
  });
  for (let i = 0; i < 3; i++) withT(540 + i * 50, 450 - ((lt * 40 + i * 30) % 90), 0.6, 0, () => { circ(0, 0, 12 + i * 4); sf('rgba(220,230,200,.8)', 3); }, 0.7);
  withT(600, 380, pop(lt, 0.3), -0.04, () => pill('What they gave', 0, 0, 38, '#8d8aa0'));
  withT(1320, 380, pop(lt, 0.8), 0.04, () => pill('Their BEST!', 0, 0, 38, '#ffb400'));
  withT(430, 500, pop(lt, 1.6, 0.35), 0, () => { circ(0, 0, 58); sf('#fff', 6); cross(0.75); });
  sparkleField(6, 40, lt, 1150, 420, 340, 260, '#fff7c2');
}
function sceneTest(S) {
  const lt = S.lt, D = S.D(0);
  withT(CX, 445, pop(lt, 0, 0.5), -0.035, () => {
    rr(-300, -300, 600, 600, 18); sf('#ffffff', 7);
    c.fillStyle = '#ffeef2'; c.fillRect(-294, -294, 588, 96);
    otext('WORSHIP TEST', 0, -240, 56, '#3a7bd5', { lw: 0, shadow: false });
    const items = ['Gave our best?', 'Kept our promises?', 'Honoured God?'];
    items.forEach((it, i) => {
      const y = -120 + i * 120;
      rr(-250, y - 30, 60, 60, 10); sf('#fff', 5);
      otext(it, -170, y + 2, 44, OUT, { font: FL, align: 'left', lw: 0, shadow: false });
      withT(-220, y, pop(lt, 0.4 + i * Math.min(0.35, D / 7), 0.3), 0, () => cross(0.42, '#ff4d4d', 22));
    });
  });
  withT(CX + 170, 640, pop(lt, Math.min(1.6, D * 0.55), 0.3), -0.25, () => {
    rr(-210, -60, 420, 120, 14); c.lineWidth = 12; c.strokeStyle = '#e8336d'; c.stroke();
    otext('TRY AGAIN!', 0, 6, 70, '#e8336d', { lw: 0, shadow: false });
  });
}
function sceneKept(S) {
  const lt = S.lt;
  const shift = Math.sin(lt * 5) * 6;
  person(660, GROUND, { s: 1, skin: SKIN[1], robe: '#8e5cf7', hairStyle: 'short', hair: HAIR[2], mouth: 'flat', look: -10, armL: 0.9, armR: 0.9 });
  withT(660 + shift, GROUND - 8, pop(lt, 0.1), Math.sin(lt * 5) * 0.04, () => {
    coinSack(0.78);
    for (const sd of [-1, 1]) { circ(sd * 70, -95, 17); sf(SKIN[1], 5); }
  });
  for (let i = 0; i < 5; i++) withT([520, 560, 780, 820, 600][i], GROUND - 14 - (i === 4 ? 22 : 0), pop(lt, 0.4 + i * 0.1), 0, () => coin(20));
  withT(1300, GROUND - 10, pop(lt, 0.6), 0, () => basket(240, 120));
  withT(1300, GROUND - 120, pop(lt, 0.6), 0, () => pill('OFFERING', 0, 0, 30, '#b97d44'));
  withT(1300, 420 + Math.sin(lt * 4) * 14, pop(lt, 1.1), Math.sin(lt * 3) * 0.2, () => otext('?', 0, 0, 150, '#fff', { lw: 16 }));
  withT(660, 400, pop(lt, 1.3), -0.05, () => pill('“Mine, mine!”', 0, 0, 40, '#fff', OUT));
}
function sceneForgot(S) {
  const lt = S.lt, D = S.D(0);
  withT(860, 440, pop(lt, 0, 0.5), -0.03, () => {
    rr(-300, -250, 600, 500, 10); sf('#fff1cc', 7);
    for (const sy of [-1, 1]) { rr(-320, sy * 250 - 16, 640, 32, 16); sf('#d9a66b', 6); }
    otext('GOD’S WAYS', 0, -170, 58, '#b5651d', { lw: 0, shadow: false });
    const rules = ['Love God', 'Tell the truth', 'Keep promises', 'Give your best'];
    rules.forEach((r, i) => {
      const fade = 1 - inv(0.4 + i * D * 0.17, 0.9 + i * D * 0.17, lt) * 0.85;
      c.save(); c.globalAlpha *= fade;
      otext('• ' + r, -220, -80 + i * 80, 48, '#6b4a2f', { font: FL, align: 'left', lw: 0, shadow: false });
      c.restore();
    });
    // cobweb in the corner
    withT(250, -210, pop(lt, D * 0.7), 0, () => {
      c.strokeStyle = 'rgba(80,80,100,.6)'; c.lineWidth = 2.5;
      for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * Math.PI / 8; c.beginPath(); c.moveTo(40, -30); c.lineTo(40 + Math.cos(a) * 120, -30 + Math.sin(a) * 120); c.stroke(); }
      for (let r = 30; r < 120; r += 28) { c.beginPath(); c.arc(40, -30, r, Math.PI / 2, Math.PI); c.stroke(); }
    });
  });
  person(1440, GROUND, { s: 0.95, skin: SKIN[3], robe: '#2ec4b6', hairStyle: 'curly', hair: HAIR[2], mouth: 'o', look: -10, armR: 2.75, armL: 0.3 });
  withT(1500, 330 + Math.sin(lt * 3) * 10, pop(lt, 0.6), 0, () => { blob([[-50, 0, 46], [10, -16, 56], [60, 6, 42]], '#fff', 5); otext('Hmm?', 6, -4, 46, OUT, { font: FL, lw: 0, shadow: false }); });
}
function sceneReturn(S) {
  const lt = S.lt, l1 = S.L(1);
  // path on the ground
  c.setLineDash([26, 22]); c.lineWidth = 10; c.strokeStyle = 'rgba(255,255,255,.7)';
  c.beginPath(); c.moveTo(380, GROUND - 8); c.lineTo(1540, GROUND - 8); c.stroke(); c.setLineDash([]);
  const meet = easeIO(inv(0.1, 1.1, l1));
  // God's light
  const gx = lerp(1480, 1180, meet);
  withT(gx, 420, 1, 0, () => { withT(0, 0, 1, lt * 0.4, () => rays(420, 14, 'rgba(255,240,170,.5)', 0, 0.45)); glowDisc(260, '#fff3b0', 1); withT(0, 0, 1 + 0.08 * S.pulse, 0, () => heart(70, '#ff4d6d')); });
  // person walking back
  const walkP = easeOut(inv(0, Math.max(1.2, S.D(0)), lt));
  const px = lerp(420, 680, walkP) + meet * 60;
  person(px, GROUND, Object.assign(kid(5), { s: 0.95, jump: Math.abs(Math.sin(lt * 7)) * 10, armL: 0.6, armR: meet > 0.6 ? 2.5 : 0.6, mouth: 'smile', look: 10 }));
  curvedArrow(px + 90, 470, px + 220, 380, px + 330, 450, '#ffd23f', 22, easeOut(inv(0.2, 1.0, lt)));
  if (l1 > 0) curvedArrow(gx - 120, 560, gx - 230, 640, gx - 360, 580, '#ff9ed2', 22, easeOut(inv(0, 0.8, l1)));
  withT(px + 40, 330, pop(lt, 0.4), -0.04, () => pill('Return to Me!', 0, 0, 40, '#fff', OUT));
  if (l1 > 0.8) for (let i = 0; i < 8; i++) {
    const p = (l1 - 0.8 + i * 0.12) % 1.4;
    withT(gx - 40 + Math.cos(i * 1.3) * p * 170, 400 - p * 170, 0.5 * (1 - p / 1.4) + 0.2, 0, () => heart(30, '#ff4d6d', 4, false));
  }
}
function sceneHeartWords(S) {
  const lt = S.lt, D = S.D(0);
  const shrink = 1 - 0.35 * easeOut(inv(D * 0.55, D * 0.75, lt));
  withT(560, 420, pop(lt, 0.1) * shrink, -0.05, () => {
    c.globalAlpha *= lerp(1, 0.55, inv(D * 0.55, D * 0.8, lt));
    speech(420, 220, 60, 170, '#e9e7f0');
    otext('blah blah', 0, -30, 54, '#8d8aa0', { font: FL, lw: 0, shadow: false });
    otext('blah...', 0, 36, 54, '#8d8aa0', { font: FL, lw: 0, shadow: false });
  });
  withT(560, 420, pop(lt, D * 0.75, 0.3), 0, () => cross(1.3));
  withT(560, 640, pop(lt, 0.3), 0, () => pill('just words', 0, 0, 38, '#8d8aa0'));
  withT(1340, 430, elastic(inv(D * 0.3, D * 0.3 + 0.9, lt)) * (1 + 0.1 * S.pulse), 0, () => { glowDisc(260, '#ffd0e0', 0.8); heart(120, '#ff4d6d', 7); });
  withT(1340, 640, pop(lt, D * 0.45), 0, () => pill('a real heart!', 0, 0, 38, '#ff4d6d'));
  withT(1460, 330, pop(lt, D * 0.8), 0, () => checkBadge(44));
}
function sceneTrue(S) {
  const lt = S.lt;
  withT(CX, 430, 1, 0, () => { withT(0, 0, 1, lt * 0.5, () => rays(800, 16, 'rgba(255,255,255,.2)', 0, 0.45)); });
  withT(CX, 420, elastic(inv(0, 0.9, lt)) * (1 + 0.06 * S.pulse), 0, () => {
    circ(0, 0, 175); sf('#2ecc71', 9);
    circ(0, 0, 140); c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke();
    check(2.1, '#fff', 26);
  });
  withT(CX, 660, pop(lt, 0.6), 0, () => ribbon('TRUE!', 0, 0, 70, '#3ab0ff'));
  sparkleField(14, 77, lt, 500, 180, 920, 500);
  kidsRow([300, 1620], lt, S.pulse, 5, 'up');
}

// ---------------- VERSE 3 ----------------
function sceneSunrise(S) {
  const lt = S.lt, l1 = S.L(1);
  const rise = easeOut(inv(0, 1.8, lt));
  const sy = lerp(760, 520, rise);
  withT(CX, sy, 1, 0, () => {
    withT(0, 0, 1, lt * 0.25, () => rays(1200, 18, 'rgba(255,220,150,.3)', 0, 0.45));
    glowDisc(420, '#ffd27a', 0.9);
    circ(0, 0, 130); sf('#ffd23f', 7);
  });
  // hills in front of the sun
  c.fillStyle = '#5a4aa8'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 40) c.lineTo(x, 640 + Math.sin(x * 0.005 + 1) * 30); c.lineTo(W, H); c.closePath(); c.fill();
  c.lineWidth = 6; c.strokeStyle = OUT; c.beginPath(); for (let x = 0; x <= W; x += 40) x ? c.lineTo(x, 640 + Math.sin(x * 0.005 + 1) * 30) : c.moveTo(x, 640 + Math.sin(1) * 30); c.stroke();
  withT(1460, 270, pop(lt, 0.5), 0.06, () => {
    rr(-130, -110, 260, 220, 16); sf('#fff', 6);
    rr(-130, -110, 260, 60, [16, 16, 0, 0]); sf('#ff5964', 6);
    otext('ONE DAY...', 0, 30, 46, OUT, { lw: 0, shadow: false });
  });
  if (l1 > -0.2) {
    const p = easeOut(inv(-0.2, 0.7, l1));
    c.save(); c.globalAlpha *= p;
    c.beginPath(); c.moveTo(CX - 26, 640); c.lineTo(CX + 26, 640); c.lineTo(CX + 380, H); c.lineTo(CX - 380, H); c.closePath(); sf('#e8c58a', 6);
    c.setLineDash([30, 30]); c.lineWidth = 8; c.strokeStyle = '#fff';
    c.beginPath(); c.moveTo(CX, 650); c.lineTo(CX, H); c.stroke(); c.setLineDash([]);
    c.restore();
    withT(1360, GROUND + 30, pop(l1, 0.2), 0, () => signpost('PREPARE THE WAY!', -1, '#ffd23f'));
    person(lerp(1100, 1020, easeOut(inv(0, 2.5, l1))), GROUND + 60, Object.assign({}, MALACHI, { s: 0.55, jump: Math.abs(Math.sin(lt * 8)) * 8, armR: 2.3, look: -10, flip: true }));
  }
}
function sceneYears(S) {
  const lt = S.lt, D = S.D(0);
  const p = easeIO(inv(0.2, D * 0.85, lt));
  for (let i = 0; i < 9; i++) {
    const q = ((lt * 0.55 + rnd(i)) % 1);
    withT(W + 100 - q * (W + 300), 220 + rnd(i + 5) * 420, 0.7 + rnd(i + 1) * 0.4, q * 6 + i, () => {
      rr(-60, -70, 120, 140, 10); sf('#fff', 5); rr(-60, -70, 120, 36, [10, 10, 0, 0]); sf('#ff5964', 5);
      otext(String(1 + ((i * 7) % 28)), 0, 18, 50, OUT, { lw: 0, shadow: false });
    }, 0.85);
  }
  withT(CX, 400, pop(lt, 0, 0.5) * (1 + 0.05 * S.pulse), 0, () => {
    otext(String(Math.round(p * 400)), 0, 0, 230, '#ffd23f', { lw: 26 });
    otext('YEARS!', 0, 160, 90, '#fff', { lw: 14 });
  });
  withT(CX, 220, pop(lt, 0.3), 0, () => pill('about...', 0, 0, 40, OUT));
  // a rolling wheel along the ground
  const wx = ((lt * 320) % (W + 400)) - 200;
  withT(wx, GROUND - 60, 1, lt * 5.3, () => {
    circ(0, 0, 60); sf('#d9a066', 7); circ(0, 0, 14); sf('#8a5a32', 5);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.beginPath(); c.moveTo(Math.cos(a) * 14, Math.sin(a) * 14); c.lineTo(Math.cos(a) * 56, Math.sin(a) * 56); c.lineWidth = 6; c.strokeStyle = OUT; c.stroke(); }
  });
}
function river(y, lt) {
  c.beginPath(); c.moveTo(0, y);
  for (let x = 0; x <= W; x += 30) c.lineTo(x, y + Math.sin(x * 0.01 + lt * 2) * 8);
  c.lineTo(W, y + 110); c.lineTo(0, y + 110); c.closePath(); sf('#3ab0ff', 6);
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 5;
  for (let i = 0; i < 10; i++) { const x = ((i * 220 + lt * 60) % (W + 200)) - 100, yy = y + 40 + (i % 3) * 22; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + 30, yy - 10, x + 60, yy); c.stroke(); }
}
function sceneJohn(S) {
  const lt = S.lt;
  river(620, lt);
  withT(560, 400, 1, 0, () => { for (const [x, y] of [[-200, 150], [1100, 130]]) { rr(x - 10, y, 20, 120, 6); sf('#7bd389', 4); ell(x, y, 16, 34); sf('#a0673c', 4); } });
  const preach = Math.sin(lt * 6);
  person(760, GROUND + 20, Object.assign({}, JOHN, { s: 1.12, armR: 2.6 + 0.2 * preach, armL: 0.9, mouth: 'open', look: 10, jump: Math.max(0, preach) * 8 + S.pulse * 6 }));
  withT(1310, 330, pop(lt, 0.5) * (1 + 0.03 * Math.sin(lt * 8)), 0.03, () => {
    speech(560, 200, -240, 150);
    otext('Get ready!', 0, -40, 60, '#e8336d', { lw: 0, shadow: false });
    otext('Turn back to God!', 0, 38, 50, '#3a7bd5', { font: FL, lw: 0, shadow: false });
  });
  nameTag('JOHN THE BAPTIST', null, 760, 225, lt, 0.2, '#ff8c42');
}
function scenePoint(S) {
  const lt = S.lt, l1 = S.L(1);
  // the light John points to
  withT(1330, 470, 1, 0, () => {
    withT(0, 0, 1, lt * 0.3, () => rays(900, 18, `rgba(255,245,200,${0.3 + 0.1 * S.pulse})`, 0, 0.45));
    glowDisc(380, '#fff6cc', 1);
  });
  withT(1330, GROUND, pop(lt, 0.2, 0.6), 0, () => {
    // a simple glowing figure: robe and head in light, no face
    const GOLD = '#e0a526', ROBE = '#ffffff';
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(-40, -160); c.lineTo(-115, -95); c.moveTo(40, -160); c.lineTo(115, -95);
    c.lineWidth = 38; c.strokeStyle = GOLD; c.stroke(); c.lineWidth = 26; c.strokeStyle = ROBE; c.stroke();
    c.beginPath(); c.moveTo(-50, -176); c.quadraticCurveTo(0, -190, 50, -176); c.lineTo(72, -10); c.quadraticCurveTo(0, 0, -72, -10); c.closePath();
    sf(ROBE, 6, GOLD);
    c.beginPath(); c.moveTo(-36, -178); c.lineTo(36, -178); c.lineTo(14, -10); c.lineTo(-14, -10); c.closePath(); c.fillStyle = 'rgba(224,165,38,.35)'; c.fill();
    circ(0, -232, 52); sf('#fff6dc', 6, GOLD);
    c.beginPath(); c.arc(0, -232, 74, 0, TAU); c.lineWidth = 9; c.strokeStyle = 'rgba(255,200,40,.95)'; c.stroke();
  });
  withT(1330, 175, pop(lt, 0.6), 0, () => otext('JESUS', 0, 0, 88, '#ffd23f', { lw: 13 }));
  person(560, GROUND, Object.assign({}, JOHN, { s: 1.05, armR: 1.62, armL: 0.35, mouth: 'open', look: 12, jump: S.pulse * 6 }));
  withT(640, 250, pop(lt, 0.9), -0.03, () => { speech(560, 130, 30, 120); otext('Look! The Lamb of God!', 0, 4, 46, '#3a7bd5', { font: FL, lw: 0, shadow: false }); });
  if (l1 > -0.1) {
    withT(1330, 300, pop(l1, 0.1), Math.sin(lt * 2) * 0.03, () => ribbon('THE PROMISED ONE!', 0, 0, 46, '#8e5cf7'));
    for (let i = 0; i < 6; i++) { const a = lt * 0.8 + i * TAU / 6; withT(1330 + Math.cos(a) * 250, 450 + Math.sin(a) * 200, pop(l1, i * 0.08) * (0.6 + 0.3 * Math.sin(lt * 5 + i)), a, () => star(26)); }
  }
}
function sceneBirth(S) {
  const lt = S.lt, D = S.D(0);
  c.fillStyle = 'rgba(15,15,60,.35)'; c.fillRect(0, 0, W, H);
  sparkleField(30, 55, lt, 0, 0, W, 520);
  const y = 520, xa = 470, xb = 1450;
  c.setLineDash([24, 18]); c.lineWidth = 12; c.strokeStyle = 'rgba(255,255,255,.85)';
  c.beginPath(); c.moveTo(xa, y); c.lineTo(xb, y); c.stroke(); c.setLineDash([]);
  withT(xa, y - 20, pop(lt, 0), -0.08, () => scrollProp(150, 190, 3));
  withT(xa, y + 150, pop(lt, 0.2), 0, () => pill('the prophets', 0, 0, 40, '#8e5cf7'));
  const p = easeIO(inv(0.3, D * 0.7, lt));
  withT(lerp(xa, xb, p), y, 1, 0, () => { glowDisc(90, '#fff3b0', 1); circ(0, 0, 20); sf('#ffd23f', 5); });
  withT(xb, y + 60, pop(lt, D * 0.55, 0.5), 0, () => manger(0.95, 1));
  withT(xb, 230, pop(lt, D * 0.5, 0.6) * (1 + 0.08 * S.pulse), lt * 0.2, () => { rays(220, 8, 'rgba(255,245,200,.5)', 0, 0.2); star(70, '#ffe36e', 6); });
  withT(xb, y + 150 + 60, pop(lt, D * 0.7), 0, () => pill('Jesus is born!', 0, 0, 40, '#ff7a59'));
  withT(CX, 290, pop(lt, 0.6), 0, () => otext('GOD’S PLAN', 0, 0, 70, '#fff', { lw: 11 }));
}
function sceneGlobe(S) {
  const lt = S.lt;
  withT(CX, 440, 1, 0, () => { withT(0, 0, 1, lt * 0.3, () => rays(900, 18, 'rgba(255,255,255,.16)', 0, 0.5)); glowDisc(400, '#ffffff', 0.4); });
  for (let i = 0; i < 8; i++) {
    const a = lt * 1.2 + i * TAU / 8, x = CX + Math.cos(a) * 320, y = 440 + Math.sin(a) * 90;
    if (Math.sin(a) < 0) withT(x, y, 0.6, 0, () => heart(32, RAINBOW[i % 6], 5, false));
  }
  withT(CX, 440, elastic(inv(0, 0.9, lt)), 0, () => globe(220, lt * 0.8));
  for (let i = 0; i < 8; i++) {
    const a = lt * 1.2 + i * TAU / 8, x = CX + Math.cos(a) * 320, y = 440 + Math.sin(a) * 90;
    if (Math.sin(a) >= 0) withT(x, y, 0.75, 0, () => heart(32, RAINBOW[i % 6], 5, false));
  }
  kidsRow([240, 440, 1480, 1680], lt, S.pulse, 7, 'up');
  withT(CX, 175, pop(lt, 0.5), 0, () => ribbon('FOR EVERYONE!', 0, 0, 52, '#2ec4b6'));
}

// ---------------- BRIDGE (quiz) ----------------
const QUIZ = [
  { a: 'GOD ABOVE!', ref: 'Malachi 3:6  “I the LORD do not change.”', icon: 'cloud', col: '#3ab0ff' },
  { a: 'FAITHFUL LOVE!', ref: 'Malachi 1:2  “I have loved you,” says the LORD.', icon: 'heart', col: '#ff4d6d' },
  { a: 'OUR VERY BEST!', ref: 'Give God the best, not the leftovers!', icon: 'gift', col: '#ff8c42' },
  { a: 'GOD DOES! YES!', ref: 'Every single one!', icon: 'check', col: '#2ecc71' },
];
function sceneQuiz(S, qi) {
  const lt = S.lt, Q = QUIZ[qi], L = S.line(0);
  // spotlights
  for (const sd of [-1, 1]) {
    const a = sd * (0.35 + 0.18 * Math.sin(lt * 1.3 + sd));
    withT(CX + sd * 760, -40, 1, a, () => { const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, 'rgba(255,255,220,.35)'); g.addColorStop(1, 'rgba(255,255,220,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-30, 0); c.lineTo(30, 0); c.lineTo(220, 900); c.lineTo(-220, 900); c.closePath(); c.fill(); });
  }
  withT(CX, 175, 1 + 0.05 * S.pulse, Math.sin(lt * 2) * 0.02, () => { otext('QUIZ TIME!', 0, 0, 84, '#ffd23f', { lw: 13 }); });
  const e = S.E(0);
  const flip = easeIO(inv(-0.25, 0.15, e));
  const sx = Math.cos(flip * Math.PI);
  const front = sx >= 0;
  const qText = L.words.filter(w => w.k === 'lead').map(w => w.t).join(' ');
  withT(CX, 460, pop(lt, 0, 0.5) * (1 + (front ? 0 : 0.03 * S.pulse)), 0, () => {
    c.save(); c.scale(Math.max(Math.abs(sx), 0.02), 1);
    if (front) {
      rr(-470, -190, 940, 380, 34); sf('#5b3fd6', 8);
      rr(-450, -170, 900, 340, 26); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.4)'; c.stroke();
      otext('?', -330, 10, 230, '#ffd23f', { lw: 22 });
      otext(qText, 80, 10, Math.min(70, 1150 / Math.max(10, qText.length) * 1.55), '#fff', { font: FL, lw: 10 });
      otext(`${qi + 1} / 4`, 370, -140, 34, 'rgba(255,255,255,.8)', { font: FL, lw: 0, shadow: false });
    } else {
      rr(-470, -190, 940, 380, 34); sf('#ffd23f', 8);
      withT(-320, -10, 1, 0, () => quizIcon(Q.icon, lt, S.pulse));
      otext(Q.a, 90, -30, Q.a.length > 12 ? 74 : 86, Q.col, { lw: 13 });
      otext(Q.ref, 90, 90, Q.ref.length > 36 ? 30 : 36, OUT, { font: FL, lw: 0, shadow: false });
    }
    c.restore();
  });
  // cheering kids on the answer
  kidsRow([210, 1710], lt, S.pulse, qi * 2, e > 0 ? 'up' : 'none');
}
function quizIcon(kind, lt, pulse) {
  if (kind === 'cloud') { withT(0, 0, 1, lt * 0.4, () => rays(150, 10, 'rgba(255,255,255,.8)', 0, 0.4)); withT(0, 10, 0.9, 0, () => cloud(1)); }
  else if (kind === 'heart') withT(0, 0, 1 + 0.1 * pulse, 0, () => heart(80, '#ff4d6d'));
  else if (kind === 'gift') withT(0, 90, 0.55, 0, () => giftBox(260, 200, 20 + Math.sin(lt * 6) * 10));
  else withT(0, 0, 1 + 0.1 * pulse, 0, () => checkBadge(90));
}

// ---------------- FINAL CHORUS extras ----------------
function sceneGoodbye(S) {
  const lt = S.lt;
  const wave = Math.sin(lt * 10) * 0.45;
  withT(760, 440, pop(lt, 0, 0.5), Math.sin(lt * 3) * 0.04, () => {
    bookCover(280, 360, '#c0392b', 'MALACHI', null);
    // waving arm
    withT(135, 30, 1, 0.45 + wave, () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -140); c.lineCap = 'round'; c.lineWidth = 32; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 20; c.strokeStyle = '#c0392b'; c.stroke(); circ(0, -150, 28); sf('#fff', 5); });
    for (const ex of [-30, 40]) { ell(ex, 70, 12, 16); c.fillStyle = OUT; c.fill(); circ(ex + 3, 65, 4); c.fillStyle = '#fff'; c.fill(); }
    c.beginPath(); c.arc(5, 98, 26, 0.15 * Math.PI, 0.85 * Math.PI); c.lineWidth = 6; c.strokeStyle = OUT; c.stroke();
  });
  withT(470, 220, pop(lt, 0.4), -0.06, () => { speech(300, 110, 90, 100); otext('Bye-bye!', 0, 4, 56, '#e8336d', { lw: 0, shadow: false }); });
  withT(1340, 450, pop(lt, 0.9, 0.5), 0.03, () => { glowDisc(300, '#fff3b0', 0.8); bookCover(250, 320, '#3a7bd5', 'NEW', 'Testament'); });
  withT(1340, 670, pop(lt, 1.2), 0, () => pill('Next up: Matthew!', 0, 0, 36, '#fff', OUT));
  curvedArrow(990, 330, 1080, 240, 1180, 320, '#ffd23f', 20, easeOut(inv(0.9, 1.5, lt)));
}
function sceneBethlehem(S) {
  const lt = S.lt;
  c.fillStyle = 'rgba(15,15,60,.45)'; c.fillRect(0, 0, W, H);
  sparkleField(36, 91, lt, 0, 0, W, 560);
  const sy = lerp(560, 240, easeOut(inv(0, 1.4, lt)));
  withT(CX, sy, 1 + 0.06 * S.pulse, 0, () => {
    withT(0, 0, 1, lt * 0.2, () => rays(700, 8, 'rgba(255,245,200,.35)', 0, 0.18));
    glowDisc(260, '#fff3b0', 1);
    star(90, '#ffe36e', 7);
  });
  c.fillStyle = 'rgba(255,245,200,.16)'; c.beginPath(); c.moveTo(CX - 20, sy); c.lineTo(CX + 20, sy); c.lineTo(CX + 160, GROUND); c.lineTo(CX - 160, GROUND); c.closePath(); c.fill();
  townSilhouette(GROUND + 20);
  withT(CX, GROUND - 330, pop(lt, 1.0), 0, () => pill('Bethlehem', 0, 0, 40, '#ff7a59'));
}
function sceneFireworks(S) {
  const lt = S.lt;
  const bursts = [[0.3, 420, 260], [0.9, 1500, 230], [1.5, 760, 180], [2.1, 1220, 280], [2.7, 520, 220], [3.3, 1640, 300]];
  bursts.forEach(([t0, x, y], b) => {
    const p = (lt - t0) % 3.6;
    if (p < 0 || p > 1.4) return;
    c.save(); c.globalAlpha *= 1 - p / 1.4;
    for (let i = 0; i < 18; i++) {
      const a = i * TAU / 18, r = easeOut(p / 1.2) * 170;
      c.fillStyle = RAINBOW[(i + b) % 6];
      circ(x + Math.cos(a) * r, y + Math.sin(a) * r + p * p * 40, 9); c.fill();
    }
    c.restore();
  });
}
