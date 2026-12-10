#!/usr/bin/env node
// Renders stills at given song times to PNG (for checking the choreography without encoding a video).
//   node tools/stills.js 19.5 43.2 120 [--out build/stills] [--width 540 --height 960] [--sheet name.png] [--safe]
//   --safe shades the areas YouTube Shorts covers with its own buttons and captions. --page landscape.html --width 1280 --height 720 for the 16:9 cut.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(opt('out', path.join(ROOT, 'build', 'stills')));
const W = +opt('width', 540), H = +opt('height', 960);
const flag = (n) => { const i = args.indexOf('--' + n); if (i < 0) return false; args.splice(i, 1); return true; };
const SAFE = flag('safe');
const SHEET = opt('sheet', null);
const PAGE = opt('page', 'index.html');
const times = args.map(Number).filter((x) => !isNaN(x));
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
const srv = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
srv.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('page error:', e.message));
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('console:', m.text().slice(0, 2000)); });
    await page.addInitScript((o) => { window.__MV_OPTS = o; }, { render: true, w: W, h: H, safe: SAFE });
    await page.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`);
    await page.waitForFunction(() => window.__MV && window.__MV.ready, null, { timeout: 180000 });
    const files = [];
    for (const t of times) {
      await page.evaluate((t) => window.__MV.seek(t, 30, 0.5), t);
      const f = path.join(OUT, `t${t.toFixed(2).padStart(6, '0')}.png`);
      await page.screenshot({ path: f, clip: { x: 0, y: 0, width: W, height: H } });
      files.push(f);
      process.stdout.write('.');
    }
    console.log('\nwrote', files.length, 'stills to', OUT);
    if (SHEET && files.length) {
      const TW = W >= H ? 480 : 240, TH = Math.round((TW * H) / W / 2) * 2;
      const cols = Math.min(W >= H ? 4 : 8, files.length), rows = Math.ceil(files.length / cols);
      const inputs = files.flatMap((f) => ['-i', f]);
      const fl = files.map((f, i) => `[${i}:v]scale=${TW}:${TH},drawtext=text='${path.basename(f, '.png').slice(1)}':x=6:y=6:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.6[v${i}]`).join(';');
      const pad = rows * cols - files.length;
      let chain = fl;
      const labels = files.map((_, i) => `[v${i}]`);
      for (let i = 0; i < pad; i++) { chain += `;color=black:s=${TW}x${TH}:d=1[p${i}]`; labels.push(`[p${i}]`); }
      const layout = labels.map((_, i) => `${(i % cols) * TW}_${Math.floor(i / cols) * TH}`).join('|');
      chain += `;${labels.join('')}xstack=inputs=${labels.length}:layout=${layout}[out]`;
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', chain, '-map', '[out]', '-frames:v', '1', '-update', '1', path.resolve(SHEET)]);
      if (r.status) console.error(String(r.stderr)); else console.log('sheet', SHEET);
    }
  } finally { await browser.close(); srv.close(); }
});
