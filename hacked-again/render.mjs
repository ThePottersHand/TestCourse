// Renders "Australia's Latest Export" to video with ffmpeg.
//   node render.mjs                      full video -> build/australias-latest-export.mp4
//   node render.mjs --stills 10,45.2     PNG stills -> build/still-<t>.png
//   node render.mjs --from 40 --to 60    a preview clip of part of the song
import { registerFonts, createCanvas } from './fontsetup.mjs';
import { setMakeCanvas, W, H, FPS } from './lib.js';
import { render, DURATION } from './scenes.js';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(dir, 'build');
fs.mkdirSync(out, { recursive: true });
registerFonts();
setMakeCanvas((w, h) => createCanvas(w, h));

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

function run(cmd, a, stdin = 'ignore') {
  return spawn(cmd, a, { stdio: [stdin, 'ignore', 'inherit'] });
}
const done = (p) => new Promise((res, rej) => p.on('close', (code) => (code ? rej(new Error(`${p.spawnargs[0]} exited ${code}`)) : res())));

async function encode(f0, f1, file) {
  const ff = run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-tune', 'animation', '-crf', opt('crf', '23'), '-maxrate', '7M', '-bufsize', '14M', '-pix_fmt', 'yuv420p', '-threads', '2', file], 'pipe');
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    render(ctx, f / FPS);
    const buf = canvas.data();
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 300 === 0) console.log(`${path.basename(file)} frame ${f}/${f1} (${((Date.now() - t0) / Math.max(1, f - f0 + 1)).toFixed(1)} ms/frame)`);
  }
  ff.stdin.end();
  await done(ff);
}

if (opt('stills')) {
  for (const s of opt('stills').split(',')) {
    const t = parseFloat(s);
    render(ctx, t);
    fs.writeFileSync(path.join(out, `still-${t.toFixed(2)}.png`), canvas.toBuffer('image/png'));
  }
  console.log('stills written');
} else if (opt('chunk')) {
  // worker: --chunk f0:f1:file
  const [a, b, file] = opt('chunk').split(':');
  await encode(+a, +b, file);
} else {
  const from = parseFloat(opt('from', '0')), to = Math.min(DURATION, parseFloat(opt('to', String(DURATION))));
  const f0 = Math.round(from * FPS), f1 = Math.round(to * FPS);
  const jobs = Math.max(1, Math.min(parseInt(opt('jobs', String(os.cpus().length))), 8));
  const per = Math.ceil((f1 - f0) / jobs);
  const parts = [];
  const procs = [];
  for (let j = 0; j < jobs; j++) {
    const a = f0 + j * per, b = Math.min(f1, a + per); if (a >= b) break;
    const file = path.join(out, `part${j}.mp4`); parts.push(file);
    procs.push(done(spawn(process.execPath, [fileURLToPath(import.meta.url), '--chunk', `${a}:${b}:${file}`], { stdio: 'inherit' })));
  }
  await Promise.all(procs);
  const list = path.join(out, 'parts.txt');
  fs.writeFileSync(list, parts.map((p) => `file '${p}'`).join('\n'));
  const name = opt('out', from === 0 && to >= DURATION ? 'australias-latest-export.mp4' : `preview-${from}-${to}.mp4`);
  await done(run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-ss', String(from), '-t', String(to - from), '-i', path.join(dir, 'song.mp3'),
    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', path.join(out, name)]));
  for (const p of parts) fs.unlinkSync(p);
  fs.unlinkSync(list);
  console.log('wrote', path.join(out, name));
}
