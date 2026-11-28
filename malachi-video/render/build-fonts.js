// Embeds the @fontsource woff2 files into fonts.js so the page needs no network or file:// font loads.
const fs = require('fs'), b = 'node_modules/@fontsource/';
const f = {
  fredoka600: b + 'fredoka/files/fredoka-latin-600-normal.woff2',
  fredoka700: b + 'fredoka/files/fredoka-latin-700-normal.woff2',
  lucky: b + 'luckiest-guy/files/luckiest-guy-latin-400-normal.woff2',
};
let out = 'window.FONTS={';
for (const k in f) out += `${k}:"${fs.readFileSync(f[k]).toString('base64')}",`;
fs.writeFileSync('fonts.js', out + '};\n');
console.log('wrote fonts.js');
