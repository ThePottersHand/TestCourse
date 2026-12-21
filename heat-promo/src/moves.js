// Camera moves and timings shared between the toy world and the real one, so cuts and dissolves line up exactly
import * as THREE from 'three';
import { lerp, ss } from './util.js';
export const FREEZE = 2.3, REL17 = { pos: [-2.35, .58, 6.4], look: [.55, .92, .2], fov: 27, flag: [-1.98, 1.93, 3.3] };
export const track7 = (cam, car, t) => { car.updateMatrixWorld(true); const e = ss(0, 3, t); cam.position.copy(car.localToWorld(new THREE.Vector3(lerp(-3.9, -3.1, e), .36, lerp(3.0, 4.4, e)))); cam.lookAt(car.localToWorld(new THREE.Vector3(0, .52, lerp(.35, .1, e)))); cam.fov = 26; };
export const cap = (text, a, b) => t => t < a || t > b ? null : { text, a: ss(a, a + .3, t) * (1 - ss(b - .3, b, t)), r: ss(a, a + .5, t) * (1 - ss(b - .3, b, t)) };
