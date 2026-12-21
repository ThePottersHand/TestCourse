import * as THREE from 'three';
import { noiseTex } from './util.js';
const V = (a, b, c) => new THREE.Vector3(a, b, c);
export const SKY = {
  head: `uniform vec3 uSun,uSunC,uZen,uHor; uniform float uFall,uMie,uCloud,uDisk,uGap; uniform sampler2D uNoise;
   vec3 sky(vec3 d,float full){ float h=max(d.y,0.); vec3 c=mix(uHor,uZen,1.-exp(-h*uFall)); float m=max(dot(d,uSun),0.); c+=uSunC*(pow(m,5.)*.10+pow(m,32.)*.28+pow(m,300.)*1.1)*uMie;
     if(full>.5&&uCloud>0.){ vec2 p=d.xz/(h+.10)*.045; float n=texture2D(uNoise,p).r*.62+texture2D(uNoise,p*2.7+.3).g*.38; float n2=texture2D(uNoise,p+uSun.xz*.012).r*.62+texture2D(uNoise,p*2.7+.3+uSun.xz*.02).g*.38; float k=smoothstep(.62-uCloud*.34,.86-uCloud*.2,n)*smoothstep(.0,.10,h); vec3 cc=mix(uHor*.75,uSunC*.34+uHor*.8,clamp(.45+(n-n2)*7.+m*.3,0.,1.)); c=mix(c,cc,k*.85); }
     if(full>.5) c+=uSunC*smoothstep(.99955,.99985,dot(d,uSun))*uDisk; return c; }`,
  values: () => ({ uSun: V(0, 1, 0), uSunC: V(1, 1, 1), uZen: V(0, 0, 0), uHor: V(0, 0, 0), uFall: 4, uMie: 1, uCloud: 0, uDisk: 0, uGap: 0, uNoise: noiseTex() }),
  set: s => ({ uSun: s.sun, uSunC: s.sunC, uZen: s.zen, uHor: s.hor, uFall: s.fall ?? 4, uMie: s.mie ?? 1, uCloud: s.cloud ?? 0, uDisk: s.disk ?? 0 }),
};
const uni = s => Object.fromEntries(Object.entries({ ...SKY.values(), ...SKY.set(s) }).map(([k, v]) => [k, { value: v }]));
export const skyDome = s => { const m = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uni(s), vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; varying vec3 vD;' + SKY.head + 'void main(){ gl_FragColor=vec4(sky(normalize(vD),1.),1.); }' })); m.frustumCulled = false; m.renderOrder = -10; return m; };
// Reflection environment: the same sky, with a noisy treeline and ground so paint picks up a believable horizon
export function envMap(renderer, s, { ground, tree, treeH = .16, gap = 0 }) {
  const sc = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...uni(s), uG: { value: ground }, uTr: { value: tree }, uTH: { value: treeH }, uOpen: { value: gap } }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'precision highp float; varying vec3 vD; uniform vec3 uG,uTr; uniform float uTH,uOpen;' + SKY.head + `void main(){ vec3 d=normalize(vD); vec3 c=sky(d,1.); float a=atan(d.x,d.z); float along=abs(cos(a)); float th=uTH*(.55+.9*texture2D(uNoise,vec2(a*.55,.2)).r+.35*sin(a*44.))*mix(1.,smoothstep(.995,.80,along),uOpen); c=mix(c,uTr,smoothstep(th+.02,th-.02,d.y)); c=mix(c,uG*(1.+.5*pow(max(dot(normalize(vec3(d.x,0.,d.z)),uSun),0.),3.)),smoothstep(.01,-.02,d.y)); gl_FragColor=vec4(c,1.); }` });
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 48), m)); const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(sc, 0, .1, 50).texture; p.dispose(); return t;
}
