// Bundles everything (three.js, fonts, soundtrack, code) into one self-contained index.html
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
if (!existsSync('soundtrack.mp3') || statSync('soundtrack.mp3').mtimeMs < statSync('audio.mjs').mtimeMs) {
  execFileSync('node', ['audio.mjs', 'soundtrack.wav'], { stdio: 'inherit' }); // needs ffmpeg for the mp3
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', 'soundtrack.wav', '-c:a', 'libmp3lame', '-b:a', '192k', 'soundtrack.mp3'], { stdio: 'inherit' }); rmSync('soundtrack.wav');
}
const font = w => readFileSync(`node_modules/@fontsource/jost/files/jost-latin-${w}-normal.woff2`).toString('base64');
const out = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022' });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const fonts = [500, 700].map(w => `@font-face{font-family:Jost;font-weight:${w};src:url(data:font/woff2;base64,${font(w)}) format('woff2')}`).join('');
const html = readFileSync('src/index.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*SOUND*/', () => readFileSync('soundtrack.mp3').toString('base64')).replace('/*SCRIPT*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
