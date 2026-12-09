// Registers the bundled fonts with the Node canvas.
import { GlobalFonts, createCanvas } from '@napi-rs/canvas';
import { fileURLToPath } from 'url';
import path from 'path';
const dir = path.dirname(fileURLToPath(import.meta.url));
export function registerFonts() {
  const f = (file, fam) => GlobalFonts.registerFromPath(path.join(dir, 'fonts', file), fam);
  f('LuckiestGuy.ttf', 'Luckiest Guy'); f('BowlbyOne.ttf', 'Bowlby One'); f('PermanentMarker.ttf', 'Permanent Marker');
  f('Inter-Regular.ttf', 'InterX'); f('Inter-Bold.ttf', 'InterXB'); f('Inter-Black.ttf', 'InterXK');
  GlobalFonts.registerFromPath('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 'Noto Color Emoji');
  GlobalFonts.registerFromPath('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', 'CJKFallback');
}
export { createCanvas };
