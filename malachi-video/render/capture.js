// usage: node capture.js <startFrame> <endFrame> <out.mp4>   (30 fps, 1920x1080)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const { once } = require('events');
const path = require('path');
(async () => {
  const [f0, f1, out] = [+process.argv[2], +process.argv[3], process.argv[4]];
  const FPS = 30;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-threads', '2', out],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto('file://' + path.resolve(__dirname, 'index.html'));
  await page.evaluate(() => window.READY);
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const url = await page.evaluate(t => { renderFrame(t); return document.getElementById('cv').toDataURL('image/jpeg', 0.95); }, f / FPS);
    if (!ff.stdin.write(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))) await once(ff.stdin, 'drain');
    if ((f - f0) % 300 === 0) console.log(`${out}: frame ${f}/${f1} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  ff.stdin.end();
  await once(ff, 'close');
  await browser.close();
  if (errs.length) { console.log('PAGE ERRORS:\n' + errs.slice(0, 5).join('\n')); process.exit(1); }
  console.log(`${out}: done ${f1 - f0} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
})();
