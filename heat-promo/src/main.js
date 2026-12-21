import { Film } from './post.js';
import { straight, forest, studio } from './shots-road.js';
import { table } from './shots-table.js';
const q = new URLSearchParams(location.search), cv = document.getElementById('c'), cap = document.getElementById('cap'), MAKE = { straight, forest, studio, table };
(async () => {
  await Promise.all([document.fonts.load('700 40px Jost', '17'), document.fonts.load('500 40px Jost', 'A')]);
  const W = +(q.get('w') ?? 1920), H = Math.round(W * 9 / 16), film = new Film(cv, { samples: 4 }); film.setSize(W, H);
  const only = q.get('shot'), names = only ? [only] : ['table', 'straight', 'forest'], shots = names.map(n => MAKE[n](film));
  const show = (s, t) => { film.render(s, t); const c = s.caption?.(t); cap.innerHTML = c ? `<i style="transform:scaleX(${c.r})"></i><span style="opacity:${c.a}">${c.text}</span>` : ''; };
  window.frame = (n, t) => { const s = shots.find(s => s.name === n); show(s, t); return film.r.info.render; };
  if (q.has('t')) { show(shots[0], +q.get('t')); window.ready = true; return; }
  window.ready = true; const total = shots.reduce((a, s) => a + s.dur, 0), t0 = performance.now(); // preview: loop the finished shots
  const loop = () => { let t = (performance.now() - t0) / 1000 % total; for (const s of shots) { if (t < s.dur) { show(s, t); break; } t -= s.dur; } requestAnimationFrame(loop); }; loop();
})().catch(e => { window.err = e.stack; console.error(e); });
