// usage: node preview.js outdir t1 t2 ...   -> outdir/f_<t>.jpg (1280x720)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const [out, ...ts] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + path.resolve('index.html'));
  await page.evaluate(() => window.READY);
  for (const t of ts) {
    const url = await page.evaluate(t => {
      renderFrame(+t);
      const o = document.createElement('canvas'); o.width = 1280; o.height = 720;
      o.getContext('2d').drawImage(document.getElementById('cv'), 0, 0, 1280, 720);
      return o.toDataURL('image/jpeg', 0.85);
    }, t);
    fs.writeFileSync(`${out}/f_${(+t).toFixed(2)}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  }
  if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
  await browser.close();
})();
