import * as THREE from 'three';
import { noiseTex } from './util.js';
import { SKY } from './sky.js';
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const HF = THREE.HalfFloatType;
const pass = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const M4 = () => new THREE.Matrix4(), V2 = () => new THREE.Vector2(), V3 = () => new THREE.Vector3();
const COMMON = `precision highp float; varying vec2 vUv; uniform sampler2D tD; uniform mat4 uInv; uniform vec3 uCam;
vec3 wpos(vec2 uv,float d){ vec4 p=uInv*vec4(uv*2.-1.,d*2.-1.,1.); return p.xyz/p.w; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;

export class Film {
  constructor(canvas, { quality = 1, samples = 4 } = {}) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    this.r.toneMapping = THREE.NoToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.info.autoReset = true;
    this.q = quality; this.samples = samples; this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    // Atmosphere: distance haze that picks up the sun, plus light shafts from the sky mask
    this.mHaze = pass(COMMON + SKY.head + `uniform sampler2D tC,tS; uniform float uFog,uFogH,uShaft; uniform vec3 uFogTint;
      void main(){ vec4 c=texture2D(tC,vUv); float d=texture2D(tD,vUv).r; vec3 w=wpos(vUv,d),v=w-uCam; float L=length(v); v/=L;
        if(d<.99999){ float hh=max(w.y,0.); float f=1.-exp(-pow(L*uFog,1.25)*mix(1.,exp(-hh*uFogH),.8)); vec3 fc=sky(normalize(vec3(v.x,max(v.y,.015),v.z)),0.)*uFogTint; c.rgb=mix(c.rgb,fc,f); }
        c.rgb+=texture2D(tS,vUv).rgb*uShaft; gl_FragColor=vec4(min(c.rgb,vec3(60.)),c.a); }`,
      { tC: null, tD: null, tS: null, uInv: M4(), uCam: V3(), uFog: 0, uFogH: 0, uShaft: 0, uFogTint: V3(), ...SKY.values() });
    this.mMask = pass(COMMON + `uniform sampler2D tC; void main(){ float d=texture2D(tD,vUv).r; gl_FragColor=vec4(d>.99999?min(texture2D(tC,vUv).rgb,vec3(14.)):vec3(0.),1.); }`, { tC: null, tD: null, uInv: M4(), uCam: V3() });
    this.mShaft = pass(`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform vec2 uSunUv; uniform float uOn; float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){ vec2 s=(uSunUv-vUv)/40.*.9; vec2 p=vUv+s*ign(gl_FragCoord.xy); vec3 a=vec3(0.); float w=1.; for(int i=0;i<40;i++){ a+=texture2D(tC,p).rgb*w; w*=.965; p+=s; } float fall=exp(-2.2*distance(uSunUv,vUv)); gl_FragColor=vec4(a/40.*uOn*fall,1.); }`, { tC: null, uSunUv: V2(), uOn: 0 });
    // Camera motion blur by depth reprojection; car pixels use the cars' own velocity
    this.mMb = pass(COMMON + `uniform sampler2D tC; uniform mat4 uPrev; uniform vec3 uVel; uniform float uN;
      void main(){ vec4 c=texture2D(tC,vUv); float d=texture2D(tD,vUv).r; vec3 w=wpos(vUv,min(d,.99999)); w-=uVel*(1.-c.a);
        vec4 p=uPrev*vec4(w,1.); vec2 v=vUv-(p.xy/max(p.w,.05)*.5+.5); if(p.w<.05) v=normalize(vUv-.5)*.05; float l=length(v); v*=min(1.,.075/max(l,1e-5));
        vec3 a=c.rgb; float t=1.; float j=ign(gl_FragCoord.xy)-.5; if(l>.0004) for(float i=0.;i<uN;i++){ float k=(i+.5+j)/uN-.5; vec4 s=texture2D(tC,vUv+v*k); float m=1.-clamp(c.a-s.a,0.,1.); a+=s.rgb*m; t+=m; }
        gl_FragColor=vec4(a/t,c.a); }`, { tC: null, tD: null, uInv: M4(), uCam: V3(), uPrev: M4(), uVel: V3(), uN: 14 });
    this.mDof = pass(COMMON + `uniform sampler2D tC; uniform vec2 uPx; uniform float uFocus,uAp,uMax,uStep;
      float dist(vec2 uv){ return length(wpos(uv,texture2D(tD,uv).r)-uCam); } float coc(float d){ return clamp(abs(1./uFocus-1./d)*uAp,0.,uMax); }
      void main(){ vec3 c=texture2D(tC,vUv).rgb; if(uAp<=0.){ gl_FragColor=vec4(c,1.); return; } float cd=dist(vUv),cs=coc(cd),t=1.,r=uStep; vec3 a=c; float an=ign(gl_FragCoord.xy)*6.283;
        for(int i=0;i<260;i++){ if(r>uMax) break; vec2 u=vUv+vec2(cos(an),sin(an))*uPx*r; vec3 sc=min(texture2D(tC,u).rgb,vec3(12.)); float sd=dist(u),s=coc(sd); if(sd>cd) s=clamp(s,0.,cs*2.); float m=smoothstep(r-.7,r+.7,s); a+=mix(a/t,sc,m); t+=1.; r+=uStep*uStep/r; an+=2.39996; }
        gl_FragColor=vec4(a/t,1.); }`, { tC: null, tD: null, uInv: M4(), uCam: V3(), uPx: V2(), uFocus: 5, uAp: 0, uMax: 20, uStep: 1.6 });
    this.mDown = pass(`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform float uK; vec3 s(float x,float y){ return min(texture2D(tC,vUv+vec2(x,y)*uPx).rgb,vec3(uK)); }
      void main(){ vec3 a=s(0.,0.)*.125+(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125+(s(0.,-2.)+s(0.,2.)+s(-2.,0.)+s(2.,0.))*.0625+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125; gl_FragColor=vec4(a,1.); }`, { tC: null, uPx: V2(), uK: 30 });
    this.mUp = pass(`precision highp float; varying vec2 vUv; uniform sampler2D tC,tB; uniform vec2 uPx; vec3 s(float x,float y){ return texture2D(tC,vUv+vec2(x,y)*uPx).rgb; }
      void main(){ vec3 a=s(0.,0.)*.25+(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*.125+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.0625; gl_FragColor=vec4(texture2D(tB,vUv).rgb+a,1.); }`, { tC: null, tB: null, uPx: V2() });
    // Print: lens, exposure, filmic curve, split tone, halation, grain, gate vignette, rain on the glass
    this.mOut = pass(`precision highp float; varying vec2 vUv; uniform sampler2D tC,tB,uNoise; uniform vec2 uRes; uniform float uT2; uniform float uExp,uBloom,uHal,uGrain,uVig,uCA,uT,uSat,uCon,uFade,uDrops,uFlash,uBlack,uHeat; uniform vec4 uHeatC; uniform vec3 uShad,uHigh,uGain;
      vec3 aces(vec3 x){ mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081); return clamp(b*x,0.,1.); }
      float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      vec3 drops(vec2 uv){ vec3 o=vec3(0.); for(float k=0.;k<3.;k++){ float n=5.+k*6.; vec2 g=uv*vec2(n*1.78,n)+k*7.3; vec2 id=floor(g),f=fract(g)-.5; float r=h21(id+k),r2=h21(id+31.7); if(r>uDrops*(.34-.05*k)) continue; vec2 c=(vec2(r2,fract(r2*17.))-.5)*.55; float R=mix(.05,.17,pow(fract(r*91.),2.)); vec2 d=f-c; d.y*=.88; d*=1.+.10*sin(atan(d.y,d.x)*2.+r2*9.); float l=length(d)/R; if(l<1.){ o=vec3(d/R*pow(l,1.6),smoothstep(1.,.86,l)); } } return o; }
      void main(){ vec2 uv=vUv; if(uHeat>0.){ vec2 hq=(vUv-uHeatC.xy)/uHeatC.zw; float hm=exp(-dot(hq,hq)); vec2 hn=texture2D(uNoise,vUv*vec2(1.9,.8)-vec2(0.,uT2*.55)).rg-.5+(texture2D(uNoise,vUv*vec2(4.6,1.9)-vec2(.1,uT2*1.1)).gb-.5)*.5; uv+=hn*uHeat*hm; } vec3 dr=uDrops>0.?drops(uv):vec3(0.); uv-=dr.xy*dr.z*.085; vec2 q=uv-.5; vec2 ca=q*dot(q,q)*uCA;
        vec3 c=vec3(texture2D(tC,uv+ca).r,texture2D(tC,uv).g,texture2D(tC,uv-ca).b); if(dr.z>0.){ vec3 b2=textureLod(tC,uv,0.).rgb; c=mix(c,mix(b2,texture2D(tB,uv).rgb*.16,.35)*(1.12-.4*smoothstep(.7,1.,length(dr.xy))),dr.z*.9); }
        vec3 b=texture2D(tB,uv).rgb/6.; c=c*(1.-uBloom)+b*uBloom*vec3(1.,.96,.92)+max(b-.5,0.)*vec3(1.,.28,.07)*uHal*5.; c*=uExp*uGain; float v=dot(vUv-.5,vUv-.5); c*=mix(1.,smoothstep(.95,.05,v*1.7),uVig);
        c=aces(c); c=pow(c,vec3(1./2.2)); float y=dot(c,vec3(.2627,.678,.0593)); c=mix(vec3(y),c,uSat); c=mix(c,c*c*(3.-2.*c),uCon); c+=uShad*(1.-y)*(1.-y)+uHigh*y*y; c=mix(vec3(uFade),vec3(1.-uFade*.45),clamp(c,0.,1.));
        vec2 gp=vUv*uRes/max(1.,uRes.y/1080.)/1.35; float g=(h21(floor(gp)+fract(uT)*91.)+h21(floor(gp*.62)+fract(uT)*37.)-1.); c+=g*uGrain*.62*(1.-abs(y-.42)); c=mix(c,vec3(1.,.93,.8),uFlash); c*=1.-uBlack; gl_FragColor=vec4(c,1.); }`,
      { tC: null, tB: null, uNoise: noiseTex(), uRes: V2(), uExp: 1, uBloom: .08, uHal: .05, uGrain: .05, uVig: .5, uCA: .01, uT: 0, uSat: 1, uCon: .2, uFade: .015, uDrops: 0, uFlash: 0, uBlack: 0, uHeat: 0, uT2: 0, uHeatC: new THREE.Vector4(.5, .5, .3, .3), uShad: V3(), uHigh: V3(), uGain: new THREE.Vector3(1, 1, 1) });
    // Toy-to-real dissolve: an ember edge eats across the frame
    this.mMix = pass(`precision highp float; varying vec2 vUv; uniform sampler2D tA,tB,uNoise; uniform float uK,uAsp,uDir; void main(){ float n=texture2D(uNoise,vUv*vec2(uAsp,1.)*.55).r*.6+texture2D(uNoise,vUv*vec2(uAsp,1.)*2.1).g*.3+texture2D(uNoise,vUv*vec2(uAsp,1.)*6.).b*.1; float x=uDir>0.?vUv.x:1.-vUv.x; float f=uK*1.7-(x*.55+(vUv.y)*.35+n*.62)-.05; vec3 c=mix(texture2D(tA,vUv).rgb,texture2D(tB,vUv).rgb,smoothstep(0.,.012,f)); float e=smoothstep(.055,0.,abs(f-.01)); float g=smoothstep(.20,0.,abs(f)); c*=1.-.65*smoothstep(-.10,0.,f)*step(f,0.); c+=vec3(1.,.42,.10)*e*e*1.1+vec3(.55,.14,.02)*g*.35; gl_FragColor=vec4(c,1.); }`, { tA: null, tB: null, uNoise: noiseTex(), uK: 0, uAsp: 16 / 9, uDir: 1 });
    this.vcam = new THREE.PerspectiveCamera(); this.pvp = M4(); this.ivp = M4(); this.white = null;
  }
  rt(w, h, o = {}) { return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: HF, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o }); }
  setSize(w, h) {
    this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); for (const t of this.all ?? []) t.dispose();
    this.sc = this.rt(w, h, { samples: this.samples, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    this.a = this.rt(w, h); this.b = this.rt(w, h); this.refl = this.rt(w / 2, h / 2, { depthBuffer: true, samples: 2 }); this.fA = this.rt(w, h); this.fB = this.rt(w, h); this.m1 = this.rt(w / 4, h / 4); this.m2 = this.rt(w / 4, h / 4);
    this.dn = []; this.up = []; for (let i = 1; i <= 7; i++) { this.dn.push(this.rt(w >> i, h >> i)); this.up.push(this.rt(w >> i, h >> i)); }
    this.all = [this.fA, this.fB, this.sc, this.a, this.b, this.refl, this.m1, this.m2, ...this.dn, ...this.up];
  }
  mix(a, ta, b, tb, k, dir = 1) { this.render(a, ta, { target: this.fA }); this.render(b, tb, { target: this.fB }); this.blit(this.mMix, { tA: this.fA.texture, tB: this.fB.texture, uK: k, uDir: dir }, null); }
  blit(m, u, to) { for (const k in u) { const v = u[k]; const t = m.uniforms[k]; if (t.value?.copy && v?.isVector2 | v?.isVector3 | v?.isVector4 | v?.isMatrix4 | v?.isColor) (v.isColor ? t.value.set(v.r, v.g, v.b) : t.value.copy(v)); else t.value = v; } this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  // Every frame is a pure function of t, so the film can be scrubbed, checked or exported at any time.
  render(shot, t, { target = null, dt = shot.look.shutter ?? 1 / 48 } = {}) {
    const { r } = this, cam = shot.camera, L = shot.look; cam.aspect = this.w / this.h;
    shot.update(t - dt); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.pvp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const p0 = shot.carPos?.clone() ?? new THREE.Vector3();
    shot.update(t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.ivp.copy(vp).invert(); const vel = (shot.carPos?.clone() ?? new THREE.Vector3()).sub(p0);
    shot.scene.updateMatrixWorld();
    if (shot.reflect) {
      const R = shot.reflect, v = this.vcam, d = new THREE.Vector3(); cam.getWorldDirection(d); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
      v.position.copy(cam.position); v.position.y = 2 * R.y - v.position.y; d.y *= -1; up.y *= -1; up.negate(); v.up.copy(up); v.lookAt(v.position.clone().add(d)); v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrixInverse.copy(cam.projectionMatrixInverse); v.updateMatrixWorld(true); v.matrixWorldInverse.copy(v.matrixWorld).invert();
      R.u.uReflVP.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse); R.u.uRefl.value = this.refl.texture; for (const o of R.hide) o.visible = false; r.setRenderTarget(this.refl); r.setClearColor(0, 1); r.clear(); r.render(shot.scene, v); for (const o of R.hide) o.visible = true;
    }
    r.setRenderTarget(this.sc); r.setClearColor(0, 1); r.clear(); r.render(shot.scene, cam);
    const D = this.sc.depthTexture, base = { tD: D, uInv: this.ivp, uCam: cam.position }; let src = this.sc.texture;
    if (L.sky) {
      const s = L.sky.sun, sp = new THREE.Vector3().copy(cam.position).addScaledVector(s, 1000).project(cam), f = cam.getWorldDirection(new THREE.Vector3()).dot(s);
      this.blit(this.mMask, { tC: src, ...base }, this.m1); this.blit(this.mShaft, { tC: this.m1.texture, uSunUv: new THREE.Vector2(sp.x * .5 + .5, sp.y * .5 + .5), uOn: THREE.MathUtils.smoothstep(f, .1, .6) }, this.m2);
      this.blit(this.mHaze, { tC: src, tS: this.m2.texture, ...base, uFog: L.fog ?? 0, uFogH: L.fogH ?? 0, uShaft: L.shaft ?? 0, uFogTint: L.fogTint ?? new THREE.Vector3(1, 1, 1), ...SKY.set(L.sky) }, this.a); src = this.a.texture;
    }
    this.blit(this.mMb, { tC: src, ...base, uPrev: this.pvp, uVel: vel, uN: L.mbN ?? 16 }, this.b); src = this.b.texture;
    const k = this.h / 1080; this.blit(this.mDof, { tC: src, ...base, uPx: new THREE.Vector2(1 / this.w, 1 / this.h), uFocus: L.focus ?? 10, uAp: (L.aperture ?? 0) * k, uMax: (L.maxCoc ?? 18) * k, uStep: (this.q < 1 ? 2.6 : 1.7) * Math.max(k, .6) }, this.a); src = this.a.texture;
    let s = src, sw = this.w, sh = this.h; this.dn.forEach((d, i) => { this.blit(this.mDown, { tC: s, uPx: new THREE.Vector2(1 / sw, 1 / sh), uK: i ? 1e3 : 24 }, d); s = d.texture; sw = d.width; sh = d.height; });
    let acc = this.dn[6].texture, aw = this.dn[6]; for (let i = 5; i >= 0; i--) { this.blit(this.mUp, { tC: acc, tB: this.dn[i].texture, uPx: new THREE.Vector2(1 / aw.width, 1 / aw.height) }, this.up[i]); acc = this.up[i].texture; aw = this.up[i]; }
    const g = L.grade ?? {}; this.blit(this.mOut, { tC: src, tB: acc, uRes: new THREE.Vector2(this.w, this.h), uT: Math.floor(t * 24) * .137 + .1, uExp: L.exposure ?? 1, uBloom: (L.bloom ?? .1) / 1, uHal: L.halation ?? .02, uGrain: L.grain ?? .045, uVig: L.vignette ?? .55, uCA: L.ca ?? .012, uSat: g.sat ?? 1, uCon: g.con ?? .2, uFade: g.fade ?? .015, uShad: g.shad ?? new THREE.Vector3(), uHigh: g.high ?? new THREE.Vector3(), uGain: g.gain ?? new THREE.Vector3(1, 1, 1), uDrops: L.drops ?? 0, uFlash: L.flash ?? 0, uBlack: L.black ?? 0, uHeat: L.heat ?? 0, uT2: t % 60, uHeatC: L.heatC ?? new THREE.Vector4(.5, .5, .3, .3) }, target);
  }
}
