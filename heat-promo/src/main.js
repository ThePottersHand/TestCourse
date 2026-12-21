import { Film } from './post.js';
import { WORLDS, CUT, DUR, FPS, at } from './timeline.js';
import { clamp, ss, lite } from './util.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), stage = $('stage'), sleep = ms => new Promise(r => setTimeout(r, ms));
const HEIGHTS = [2160, 1440, 1080, 810, 720, 540, 432, 360]; // render sizes, tallest first
let film, height = 1080, auto = true; const shots = {};

// ---- picture ---------------------------------------------------------------
const setHeight = h => { height = h; if (film.h === h) return; film.q = h < 1080 ? .5 : 1; film.setSize(Math.round(h * 16 / 9 / 2) * 2, h); };
const build = make => { const made = make(film); if (lite.on) for (const sc of new Set(Object.values(made).map(s => s.scene))) sc.traverse(o => { if (o.isLight && o.shadow && !o.shadow.map) o.shadow.mapSize.multiplyScalar(.5); }); return made; };
const need = names => { for (const [n, make] of WORLDS) if (names.some(k => n.includes(k)) && !shots[n[0]]) Object.assign(shots, build(make)); };
const showCaption = c => { const el = $('cap'); el.style.opacity = c ? 1 : 0; if (c) { $('capText').textContent = c.text; $('capText').style.opacity = c.a; $('capRule').style.transform = `scaleX(${c.r})`; } };
function showTitle(T) { // lands on the last drum hit at 66.75
  const t = T - 66.75, el = $("title"), out = 1 - ss(2.7, 3.15, t); el.style.opacity = t < 0 ? 0 : out; if (t < 0) return; const s = 1 + .16 * Math.exp(-t * 9);
  $('tHeat').style.transform = `scale(${s})`; $('tHeat').style.opacity = ss(0, .08, t); $('tHeat').style.setProperty('--glow', (.35 + .9 * Math.exp(-t * 3)).toFixed(3)); $('tSub').style.opacity = ss(.22, .55, t); $('tSub').style.letterSpacing = `${.34 - .06 * ss(.2, 1.4, t)}em`; $('tRule').style.transform = `scaleX(${ss(.5, 1.05, t)})`; $('tTag').style.opacity = ss(.95, 1.35, t);
}
function draw(T) {
  T = clamp(T, 0, DUR - 1e-3); const n = at(T); need(n.b ? [n.a, n.b] : [n.a]);
  if (n.b) film.mix(shots[n.a], n.t, shots[n.b], n.tb, n.k); else film.render(shots[n.a], n.t);
  showCaption(shots[n.a].caption?.(n.t)); showTitle(T);
}
const px = new Uint8Array(4), finish = () => { const g = film.r.getContext(); film.r.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); };

// ---- sound and clock -------------------------------------------------------
let ctx, buf, src, gain, base = 0, pos = 0, playing = false, muted = false, wall = null;
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
async function loadSound() { const s = $('snd')?.textContent.trim(); if (!s) return; try { buf = await new OfflineAudioContext(2, 44100, 44100).decodeAudioData(bytes(s)); } catch (e) { console.warn('Soundtrack could not be decoded; playing silent.', e); } $('snd').remove(); }
// The sound card is the clock; if it never starts ticking, the wall clock takes over
const now = () => { if (!playing) return pos; if (wall) return wall.p + (performance.now() - wall.t) / 1000; const a = ctx.currentTime - base; if (a <= pos + .001 && performance.now() - startedAt > 900) { wall = { p: pos, t: performance.now() }; } return Math.max(pos, a - (ctx.outputLatency || ctx.baseLatency || 0)); };
let startedAt = 0, turn = 0; // turn: a newer play, seek or pause cancels one still waiting for the sound card
async function play(from = pos) {
  if (from >= DUR - .05) from = 0; const mine = ++turn; pos = from; playing = false; stopSource(); wall = null;
  if (buf) { ctx ??= new AudioContext({ latencyHint: 'playback' }); await Promise.race([ctx.resume(), sleep(400)]); if (mine !== turn) return; if (!gain) { gain = ctx.createGain(); gain.connect(ctx.destination); } gain.gain.value = muted ? 0 : 1; src = ctx.createBufferSource(); src.buffer = buf; src.connect(gain); const when = ctx.currentTime + .06; src.start(when, from); base = when - from; } else wall = { p: from, t: performance.now() };
  startedAt = performance.now(); playing = true; last = -1; slow = seen = 0; document.body.className = 'playing'; ui();
}
const stopSource = () => { if (src) { try { src.stop(); } catch { } src.disconnect(); src = null; } };
function pause(p = now()) { turn++; pos = clamp(p, 0, DUR); playing = false; stopSource(); wall = null; document.body.className = pos >= DUR - .01 ? 'done' : 'paused'; ui(); }
const seek = T => { T = clamp(T, 0, DUR - .02); if (document.body.classList.contains('playing')) play(T); else { pos = T; if (document.body.className !== 'paused') document.body.className = 'paused'; draw(T); ui(); } };

// ---- the loop: 24 pictures a second, stepping resolution down if the GPU can't hold them ----
let last = -1, slow = 0, seen = 0, stats = { shown: 0, dropped: 0 };
function loop() {
  requestAnimationFrame(loop); if (!playing) return; const T = now(); if (T >= DUR) return pause(DUR);
  const f = Math.floor(T * FPS + 1e-4); if (f === last) return; const skipped = last < 0 ? 0 : f - last - 1; stats.shown++; stats.dropped += skipped; seen++; slow += skipped; last = f; draw(f / FPS); bar(T);
  if (seen >= 14) { if (auto && slow > 5) { const i = HEIGHTS.indexOf(height); if (i < HEIGHTS.length - 1) { setHeight(HEIGHTS[i + 1]); ui(); } } seen = slow = 0; }
}

// ---- controls --------------------------------------------------------------
const mmss = T => `${Math.floor(T / 60)}:${String(Math.floor(T % 60)).padStart(2, '0')}`;
const bar = T => { $('seek').value = T; $('seek').style.setProperty('--p', `${T / DUR * 100}%`); $('time').textContent = `${mmss(T)} / ${mmss(DUR)}`; };
const ui = () => { bar(pos); $('pp').textContent = playing ? 'Pause' : pos >= DUR - .01 ? 'Replay' : 'Play'; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('res').textContent = auto ? `Auto (${height}p)` : `${height}p`; };
const toggle = () => { if (document.body.classList.contains('playing')) pause(); else play(pos); }, mute = () => { muted = !muted; if (gain) gain.gain.value = muted ? 0 : 1; ui(); }, full = () => document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen?.()?.catch(() => { });
let idle; const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => playing && !$('bar').matches(':focus-within') && document.body.classList.add('idle'), 2200); };
function wire() {
  $('full').hidden = !document.fullscreenEnabled;
  $('go').onclick = () => { play(0); wake(); }; $('again').onclick = () => { play(0); wake(); }; $('pp').onclick = toggle; $('mute').onclick = mute; $('full').onclick = full; $('c').onclick = () => { if (/playing|paused/.test(document.body.className)) toggle(); }; $('seek').oninput = e => seek(+e.target.value); $('seek').onchange = () => $('seek').blur();
  $('res').onclick = () => { const L = [2160, 1440, 1080, 720, 540]; if (auto) { auto = false; setHeight(L[0]); } else { const i = L.indexOf(height); if (i < 0 || i === L.length - 1) { auto = true; setHeight(best); } else setHeight(L[i + 1]); } ui(); if (!playing) draw(pos); };
  addEventListener('pointermove', wake); addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || !/playing|paused|ready|done/.test(document.body.className)) return; const k = e.key.toLowerCase(), onButton = e.target.tagName === 'BUTTON'; if ((k === ' ' || k === 'enter') && onButton) return; const act = { ' ': toggle, k: toggle, arrowleft: () => seek(now() - 2), arrowright: () => seek(now() + 2), ',': () => { if (playing) pause(); seek(pos - 1 / FPS); }, '.': () => { if (playing) pause(); seek(pos + 1 / FPS); }, home: () => seek(0), f: full, m: mute }[k]; if (act) { e.preventDefault(); act(); wake(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && document.body.classList.contains("playing")) pause(); }); $('c').addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The graphics card stopped responding, most likely short of memory. Close other tabs, then reload.'); }); wake();
}
const fail = m => { playing = false; stopSource(); document.body.className = 'failed'; $('msg').textContent = m; };

// ---- start up --------------------------------------------------------------
let best = 1080; lite.on = q.has('lite') || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 1100) || (navigator.deviceMemory ?? 8) <= 4;
async function boot() {
  await Promise.all([document.fonts.load('700 40px Jost', '17'), document.fonts.load('500 40px Jost', 'A')]);
  try { film = new Film($('c'), { samples: 4 }); } catch (e) { return fail('This film needs WebGL 2. Try a current version of Chrome, Edge, Firefox or Safari with hardware acceleration on.'); }
  if (q.has('shot') || q.has('at')) return harness();
  film.setSize(320, 180); const sound = loadSound(), n = WORLDS.length;
  for (const [i, [names, make, label]] of WORLDS.entries()) {
    $('msg').textContent = label; $('load').style.setProperty('--p', `${i / n * 100}%`); await sleep(30); Object.assign(shots, build(make));
    for (const s of names) for (const k of [.1, .85]) { film.render(shots[s], k * shots[s].dur, { target: film.fA }); finish(); await sleep(0); } // compile and upload now, not mid-film
  }
  $('load').style.setProperty('--p', '100%'); await sound;
  // time a few of the heaviest pictures, small first, and pick a size that leaves headroom
  const time = async h => { let ms = 0; setHeight(h); for (const [s, t] of [['forest', 2], ['grid', 1], ['lastCorner', 3]]) { film.render(shots[s], t, { target: film.fA }); finish(); const a = performance.now(); film.render(shots[s], t + 1 / 24, { target: film.fA }); finish(); ms = Math.max(ms, performance.now() - a); await sleep(0); if (ms > 400) break; } return ms; };
  const top = lite.on ? 720 : 1080; let ms = 0; const fixed = +(q.get('h') ?? 0); if (!fixed) { ms = await time(360); ms = ms < 40 ? await time(top) : ms * 7; }
  best = HEIGHTS.filter(h => h <= (lite.on ? 720 : 1080)).find(h => ms * (.25 + .75 * (h / top) ** 2) < 27) ?? 360; if (fixed) { best = fixed; auto = false; } setHeight(best); draw(39.4); showCaption(null);
  wire(); document.body.className = 'ready'; $('msg').textContent = ''; ui(); $('go').focus({ preventScroll: true }); requestAnimationFrame(loop); window.film = { seek, play, pause, now, stats, shots, r: film.r, get src() { return src; }, get height() { return height; }, bench: ms }; window.ready = true;
}
// ?shot=forest&t=2&w=1920 shows one shot; ?at=34.5 shows one moment of the film. Only the worlds needed get built.
function harness() {
  const W = +(q.get('w') ?? 1920); film.setSize(W, Math.round(W * 9 / 16)); document.body.className = 'still';
  window.frame = (n, t) => { need([n]); film.render(shots[n], t); showCaption(shots[n].caption?.(t)); showTitle(n === 'end' ? 63 + t : 0); }; window.at = draw;
  window.cost = (n, t) => { need([n]); const I = film.r.info; film.render(shots[n], t, { target: film.fA }); finish(); I.autoReset = false; I.reset(); const a = performance.now(); film.render(shots[n], t + 1 / 24, { target: film.fA }); finish(); const o = { ms: Math.round(performance.now() - a), calls: I.render.calls, Mtris: +(I.render.triangles / 1e6).toFixed(2), tex: I.memory.textures, geo: I.memory.geometries }; const big = []; shots[n].scene.traverse(m => { if (m.isMesh && m.visible) { const g = m.geometry, k = (g.index?.count ?? g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); big.push([Math.round(k / 1e3), m.isInstancedMesh ? m.count : 1, m.castShadow ? 'shadow' : '']); } }); o.big = big.sort((x, y) => y[0] - x[0]).slice(0, 5).map(x => x.join('/')); I.autoReset = true; return JSON.stringify(o); };
  if (q.has('at')) draw(+q.get('at')); else for (const s of q.get('shot').split(',')) window.frame(s, +(q.get('t') ?? 1)); window.ready = true;
}
boot().catch(e => { window.err = e.stack; console.error(e); fail('Something went wrong while building the film. Reload to try again.'); });
