// The cut: every world, every shot, and where each one sits in the 70 seconds
import { straight, forest } from './shots-road.js';
import { table } from './shots-table.js';
import { bench, engine, cockpit } from './shots-bench.js';
import { circuit, coast, lastCorner } from './shots-race.js';
import { FREEZE } from './moves.js';
import { ss } from './util.js';

const one = f => film => { const s = f(film); return { [s.name]: s }; };
// [shots built together, factory, what the loader says]
export const WORLDS = [
  [['ember', 'gears'], bench, 'Setting out the cards'],
  [['lampOn', 'table', 'dive', 'corner', 'toy', 'end'], table, 'Unfolding the board'],
  [['engine'], engine, 'Assembling the engine'],
  [['cockpit', 'gauge'], cockpit, 'Wiring the gauges'],
  [['straight', 'wheels', 'exhaust'], straight, 'Planting the poplars'],
  [['roll', 'grid', 'start', 'finish'], circuit, 'Filling the grandstand'],
  [['coast'], coast, 'Building the seaside town'],
  [['lastCorner'], lastCorner, 'Stacking the straw bales'],
  [['forest'], one(forest), 'Waiting for rain'],
];
export const DUR = 70, FPS = 24;
// [shot, starts at (s), ends at (s)]
export const CUT = [
  ['ember', 0, 4], ['lampOn', 4, 8], ['gears', 8, 12], ['table', 12, 17], ['dive', 17, 18], ['engine', 18, 23], ['corner', 23, 27], ['toy', 27, 30],
  ['grid', 30, 33], ['cockpit', 33, 35], ['start', 35, 38], ['straight', 38, 42], ['wheels', 42, 45], ['coast', 45, 49], ['forest', 49, 53], ['exhaust', 53, 54.6], ['gauge', 54.6, 56], ['lastCorner', 56, 60], ['finish', 60, 63], ['end', 63, 70],
];
// What is on screen at film time T: one shot, or two shots part-way through an ember dissolve
export function at(T) {
  const [name, a] = CUT.find(c => T < c[2]) ?? CUT[CUT.length - 1], t = T - a;
  if (name === 'toy') { const k = ss(.9, 2.3, t); return k <= 0 ? { a: 'toy', t } : k >= 1 ? { a: 'roll', t } : { a: 'toy', t, b: 'roll', tb: t, k }; }
  if (name === 'end') { const k = ss(0, 1.15, t); if (k < 1) return { a: 'finish', t: Math.max(3, FREEZE), b: 'end', tb: t, k }; }
  return { a: name, t };
}
