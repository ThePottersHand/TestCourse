/* Backgrounds: full-screen fragment-shader worlds. Each is drawn with Bg.draw(name, uniforms). */
(function () {
  'use strict';
  const V = window.V, G = V.G;
  const Bg = (V.Bg = {});

  const HEAD = `#version 300 es
${G.GLSL_COMMON}
in vec2 v_uv; out vec4 o;
uniform vec2 u_res; uniform float u_time, u_aspect, u_kick, u_snare, u_bass, u_beat, u_hat, u_alpha;
vec2 P(){ vec2 q = (v_uv-0.5)*2.0; return u_aspect >= 1.0 ? q*vec2(u_aspect,1.0) : q*vec2(1.0,1.0/u_aspect); } // landscape: y in [-1,1]; portrait: x in [-1,1]
float lineGlow(float d, float w){ return exp(-max(d,0.0)/w); }
`;

  const SH = {};

  // ---------------------------------------------------------------- OUTBACK: neon night over red dirt (sky, Southern Cross, sun, mesas, grid road)
  SH.outback = `
uniform float u_speed, u_hor, u_roll, u_camX, u_camH, u_sunY, u_sunR, u_mesa, u_grid, u_pulse, u_stars, u_fog, u_slit, u_road, u_milky, u_cross, u_dust, u_lights;
uniform vec3 u_skyTop, u_skyMid, u_skyBot, u_sun1, u_sun2, u_gridCol, u_groundCol, u_mesaCol, u_horGlow;
float starGlow(vec2 p, vec2 c, float r){ vec2 d = abs(p-c); return exp(-length(p-c)/r)*1.2 + exp(-d.x*900.0)*exp(-d.y/r*0.35)*0.5 + exp(-d.y*900.0)*exp(-d.x/r*0.35)*0.5; }
void main(){
  vec2 p = rot(u_roll)*P();
  float hor = u_hor;
  float sy = p.y - hor;
  vec3 col = mix(u_skyBot, u_skyMid, smoothstep(0.0, 0.45, sy));
  col = mix(col, u_skyTop, smoothstep(0.35, 1.3, sy));
  if(u_stars > 0.0){
    vec2 sp = p*30.0; vec2 id = floor(sp); vec2 f = fract(sp)-0.5; vec2 h = hash22(id);
    float tw = 0.55+0.45*sin(u_time*2.5 + h.y*40.0);
    col += vec3(0.95,0.92,1.0)*step(0.88, h.x)*tw*smoothstep(0.09,0.0,length(f-(h-0.5)*0.6))*u_stars*smoothstep(0.05,0.5,sy);
    // Milky Way: a soft dusty band across the sky
    vec2 mq = rot(-0.5)*(p - vec2(0.2, hor+0.7));
    float band = exp(-mq.y*mq.y*9.0)*(0.5+0.8*fbm(mq*3.0 + vec2(u_time*0.01,0.0)));
    col += vec3(0.5,0.45,0.75)*band*0.22*u_milky*smoothstep(0.0,0.4,sy);
    vec2 sp2 = mq*vec2(60.0, 60.0); vec2 id2 = floor(sp2); vec2 h2 = hash22(id2+3.1);
    col += vec3(1.0)*step(0.93, h2.x)*exp(-mq.y*mq.y*12.0)*smoothstep(0.1,0.0,length(fract(sp2)-0.5-(h2-0.5)*0.6))*0.8*u_milky;
  }
  // the Southern Cross (kite of five stars, upper right)
  if(u_cross > 0.0){
    vec2 c0 = vec2(1.05, hor + 0.78);
    float g = starGlow(p, c0 + vec2(0.0, 0.17), 0.012) + starGlow(p, c0 + vec2(0.0,-0.17), 0.014) + starGlow(p, c0 + vec2(-0.12, 0.02), 0.011)
            + starGlow(p, c0 + vec2(0.1, 0.05), 0.01) + starGlow(p, c0 + vec2(0.04,-0.05), 0.006);
    col += vec3(0.85,0.9,1.0)*g*u_cross*(0.85+0.15*sin(u_time*3.0));
  }
  // sun (gold, slit like a scanline sunset) or a pale moon when slit = 0 and sun colours are pale
  vec2 spp = p - vec2(0.0, hor+u_sunY);
  float sd = length(spp)-u_sunR;
  float yy = spp.y/u_sunR;
  float bnd = fract(yy*5.0 - u_time*0.3);
  float thick = clamp(0.22 - yy*0.45, 0.0, 0.8)*u_slit;
  float slit = step(yy, 0.25)*step(bnd, thick);
  float sunMask = smoothstep(0.006, -0.006, sd)*(1.0-slit);
  vec3 sunCol = mix(u_sun2, u_sun1, smoothstep(-1.0, 1.0, yy));
  float above = smoothstep(hor-0.002, hor+0.004, p.y);
  col += sunCol*0.5*exp(-max(sd,0.0)*2.4)*above;
  col = mix(col, sunCol*1.6, sunMask*above);
  // mesas and ranges: flat-topped silhouettes with glowing rims
  if(u_mesa > 0.0){
    for(int k=0;k<2;k++){
      float fk = float(k);
      float mx = p.x*(1.1+fk*0.7) + u_camX*(0.05+fk*0.06) + fk*11.3;
      float n = vnoise(vec2(mx*1.2, fk*4.0));
      float plateau = smoothstep(0.52, 0.6, n)*0.16 + smoothstep(0.7, 0.76, n)*0.07;
      float hills = (fbm(vec2(mx*2.0, fk*7.0))-0.35)*0.08;
      float h = max(plateau + max(hills,0.0)*(1.0-fk*0.3), 0.0)*(1.0-fk*0.35)*u_mesa;
      float y = p.y - hor;
      if(y < h && y > -0.001){
        vec3 mc = u_mesaCol*(0.55+0.45*fk);
        float ridge = exp(-abs(y-h)*160.0);
        float strata = (1.0 - smoothstep(0.0, 1.5, abs(fract(y*30.0)-0.5)/fwidth(y*30.0)))*0.12;
        col = mix(col, mc, 0.97);
        col += u_gridCol*(ridge*0.8 + strata*u_grid);
      }
    }
  }
  // ground: red dirt with a neon grid, spinifex sparkles and an optional highway
  if(p.y < hor){
    float d = max(hor - p.y, 1e-4);
    float z = u_camH/d;
    float x = p.x*z + u_camX;
    float zz = z + u_speed;
    vec2 g = vec2(x, zz)*u_grid;
    vec2 fw = fwidth(g);
    vec2 gd = abs(fract(g-0.5)-0.5)/max(fw, 1e-4);
    float dl = min(gd.x, gd.y);
    float fog = exp(-z*u_fog);
    float line = exp(-dl*0.55)*0.9 + (1.0-smoothstep(0.0,1.0,dl))*0.9;
    vec3 dirt = u_groundCol*(0.55 + 0.45*fbm(vec2(x, zz)*1.3));
    col = dirt*(0.45+0.55*fog);
    if(u_dust > 0.0){ vec2 cell = floor(vec2(x, zz)*3.0); float hh = hash21(cell); col += vec3(1.0,0.8,0.35)*step(0.92, hh)*exp(-length(fract(vec2(x,zz)*3.0)-0.5)*14.0)*u_dust*fog; }
    vec3 gc = u_gridCol*(1.0+u_pulse*1.5);
    if(u_road>0.0){
      float rd = abs(x);
      float edge = exp(-abs(rd-1.0)*40.0);
      float dash = step(0.55, fract(zz*0.45))*exp(-rd*rd*500.0);
      float tar = smoothstep(1.02, 0.98, rd);
      col = mix(col, vec3(0.035,0.03,0.04), tar*u_road);
      col += (vec3(1.0,0.86,0.3)*dash*1.4 + vec3(1.0)*edge*0.6)*u_road*fog;
      line *= mix(1.0, 0.0, u_road*tar);
      // roadside reflector posts
      float post = step(0.93, fract(zz*0.25))*exp(-abs(rd-1.35)*60.0);
      col += vec3(1.0,0.3,0.2)*post*u_road*fog*2.0;
    }
    col += gc*line*fog*1.2*u_grid;
    col += sunCol*0.22*exp(-abs(p.x)*3.0)*exp(-d*6.0);
  }
  col += u_horGlow*exp(-abs(p.y-hor)*20.0)*0.8;
  // festoon lights strung across the top of frame (Christmas) — u_lights = intensity
  if(u_lights > 0.0){
    for(int k=0;k<2;k++){
      float fk = float(k);
      float yc = 0.82 - fk*0.12 - 0.12*cos((p.x + fk*0.7)*1.4);
      float bx = fract(p.x*4.0 + fk*0.5) - 0.5;
      float id = floor(p.x*4.0 + fk*0.5);
      vec2 q = vec2(bx/4.0, p.y - yc);
      vec3 lc = hsv2rgb(vec3(fract(hash11(id+fk*9.0)*0.6 + (hash11(id)>0.5?0.0:0.33)), 0.75, 1.0));
      float on = 0.6+0.4*step(0.5, fract(u_beat*0.5 + hash11(id+3.0)));
      col += lc*exp(-length(q)*70.0)*2.2*on*u_lights + lc*exp(-length(q)*14.0)*0.25*u_lights;
      col += vec3(0.25)*exp(-abs(p.y - yc)*400.0)*u_lights*0.6;
    }
  }
  o = vec4(col, 1.0);
}`;

  // ---------------------------------------------------------------- CORPORATE: stock-video gradient, bokeh, light sweeps (and its corruption)
  SH.corporate = `
uniform vec3 u_c1, u_c2, u_acc; uniform float u_corrupt, u_dots, u_sweep;
void main(){
  vec2 p = P();
  vec3 col = mix(u_c2, u_c1, smoothstep(-1.2, 1.4, p.y*0.8 - p.x*0.35));
  // world-map style dot grid (faint)
  vec2 dg = p*vec2(14.0,14.0); vec2 di = floor(dg); vec2 df = fract(dg)-0.5;
  float land = smoothstep(0.5, 0.62, fbm(di*0.11 + vec2(3.0, 7.0)));
  col = mix(col, u_acc, (1.0-smoothstep(0.08,0.14,length(df)))*land*0.18*u_dots);
  // bokeh drifting up
  for(int k=0;k<3;k++){
    float fk = float(k);
    vec2 q = p*(1.4+fk*0.8) + vec2(fk*3.1, -u_time*(0.05+fk*0.025));
    vec2 id = floor(q); vec2 f = fract(q)-0.5; vec2 h = hash22(id + fk*13.0);
    float r = 0.12 + h.y*0.18;
    float d = length(f - (h-0.5)*0.5);
    float b = smoothstep(r, r-0.03, d)*(0.6+0.4*smoothstep(r-0.07, r-0.02, d))*step(0.55, h.x);
    col += mix(vec3(1.0), u_acc, 0.4)*b*(0.08 - fk*0.015);
  }
  // diagonal light sweep
  float sw = exp(-pow((p.x*0.7 + p.y*0.5) - (fract(u_time*0.08)*6.0 - 3.0), 2.0)*3.0);
  col += vec3(1.0)*sw*0.12*u_sweep;
  // corruption: green/gold data blocks eat the stock gradient
  if(u_corrupt > 0.0){
    vec2 blk = floor(v_uv*vec2(32.0, 18.0));
    float h = hash21(blk + floor(u_time*12.0));
    float on = step(1.0 - u_corrupt, h);
    vec3 dc = mix(vec3(0.1,1.0,0.5), vec3(1.0,0.8,0.0), hash21(blk*1.7));
    float rows = step(0.5, fract(v_uv.y*u_res.y*0.25));
    col = mix(col, dc*(0.4+0.6*rows)*(0.5+0.5*hash21(blk+3.3)), on*0.9);
    col = mix(col, vec3(0.0,0.03,0.01), u_corrupt*0.5*(1.0-on));
  }
  o = vec4(col, 1.0);
}`;

  // ---------------------------------------------------------------- KERB: a suburban street at night (houses, streetlight, nature strip)
  SH.kerb = `
uniform vec3 u_skyTop, u_skyBot, u_lampCol; uniform float u_hor, u_lamp, u_scroll, u_flick;
void main(){
  vec2 p = P();
  vec3 col = mix(u_skyBot, u_skyTop, smoothstep(-0.1, 1.0, p.y));
  vec2 sp = p*26.0; vec2 id = floor(sp); vec2 h2 = hash22(id);
  col += vec3(0.85,0.9,1.0)*step(0.93,h2.x)*smoothstep(0.08,0.0,length(fract(sp)-0.5-(h2-0.5)*0.5))*(0.5+0.5*sin(u_time*2.0+h2.y*30.0))*smoothstep(0.0,0.5,p.y);
  // houses: pitched roofs with a moonlit rim, a few small lit windows, a fence line
  float x = p.x*0.9 + u_scroll;
  float cell = floor(x*1.3); float fx = fract(x*1.3);
  float hh = 0.16 + hash11(cell*2.3)*0.07;
  float roof = hh + (0.5 - abs(fx-0.5))*0.2;
  float y = p.y - u_hor;
  if(y < roof + 0.006 && y > 0.0 && fx > 0.06 && fx < 0.94){
    vec3 hc = mix(vec3(0.10,0.11,0.17), vec3(0.14,0.15,0.22), hash11(cell*5.1));
    vec2 w = vec2(fx*7.0, y*16.0); vec2 wi = floor(w); vec2 wf = fract(w);
    float win = step(0.3,wf.x)*step(wf.x,0.7)*step(0.3,wf.y)*step(wf.y,0.75)*step(1.0,wi.x)*step(wi.x,5.0)*step(1.0,wi.y)*step(wi.y,1.0);
    float lit = step(0.6, hash21(wi + cell*7.0));
    hc = mix(hc, vec3(1.0,0.78,0.45)*0.75, win*lit);
    hc = mix(hc, vec3(0.06,0.07,0.1), win*(1.0-lit)*0.7);
    if(y > hh) hc = vec3(0.17,0.12,0.14) + 0.04*step(0.5, fract((y-hh)*60.0));                     // corrugated roof
    hc += vec3(0.35,0.4,0.6)*smoothstep(0.012, 0.0, abs(y - roof))*step(hh, y);                    // roof rim in moonlight
    col = mix(col, hc, smoothstep(0.004, 0.0, y - roof));
  }
  // picket fence along the front
  if(y > 0.0 && y < 0.05){ float pk = step(0.55, fract(p.x*60.0)); col = mix(col, vec3(0.22,0.22,0.26), pk*0.8); }
  // ground: road, kerb, footpath, grass
  if(y < 0.0){
    float d = -y;
    col = vec3(0.03,0.03,0.04);
    float kerbY = -0.18 - 0.0;
    if(p.y < u_hor - 0.05) col = vec3(0.05,0.08,0.04)*(0.8+0.4*fbm(p*vec2(40.0,8.0)));      // nature strip grass
    if(p.y < u_hor - 0.42) col = vec3(0.12,0.12,0.12)*(0.85+0.3*vnoise(p*60.0));           // footpath
    if(p.y < u_hor - 0.72) col = vec3(0.03,0.03,0.035)*(0.9+0.2*vnoise(p*80.0));            // road
    col += vec3(0.5)*exp(-abs(p.y - (u_hor-0.72))*300.0)*0.4;                                  // kerb edge
  }
  // streetlight pool + pole
  vec2 lp = vec2(u_lamp, u_hor + 0.85);
  float cone = smoothstep(0.9, 0.0, abs(p.x - u_lamp)/(0.06 + max(0.0, lp.y - p.y)*0.32))*step(p.y, lp.y);
  col += u_lampCol*cone*0.12*u_flick;
  col += u_lampCol*exp(-length((p - vec2(u_lamp, u_hor - 0.5))*vec2(1.6, 4.5))*2.6)*0.32*u_flick;
  col += u_lampCol*exp(-length(p - lp)*26.0)*1.6*u_flick;
  float pole = smoothstep(0.012, 0.0, abs(p.x - (u_lamp - 0.25)))*step(p.y, lp.y + 0.02)*step(u_hor - 0.45, p.y);
  float arm = smoothstep(0.01, 0.0, abs(p.y - (lp.y + 0.02)))*step(u_lamp - 0.25, p.x)*step(p.x, u_lamp);
  col = mix(col, vec3(0.13,0.13,0.15), max(pole, arm));
  o = vec4(col, 1.0);
}`;

  // ---------------------------------------------------------------- HARBOUR: night sky + water with city reflections
  SH.harbour = `
uniform vec3 u_skyTop, u_skyBot, u_water, u_glow; uniform float u_hor, u_refl, u_flash; uniform vec3 u_flashCol; uniform vec2 u_flashPos;
void main(){
  vec2 p = P();
  vec3 col = mix(u_skyBot, u_skyTop, smoothstep(-0.1, 1.1, p.y - u_hor));
  vec2 sp = p*28.0; vec2 id = floor(sp); vec2 h2 = hash22(id);
  col += vec3(0.9,0.9,1.0)*step(0.9,h2.x)*smoothstep(0.08,0.0,length(fract(sp)-0.5-(h2-0.5)*0.5))*(0.5+0.5*sin(u_time*2.0+h2.y*30.0))*smoothstep(0.0,0.6,p.y-u_hor);
  col += u_glow*exp(-max(p.y-u_hor,0.0)*4.0)*0.5;
  col += u_flashCol*u_flash*exp(-length(p - u_flashPos)*1.6)*0.6;
  if(p.y < u_hor){
    float d = u_hor - p.y;
    float rip = sin(p.y*220.0/(d+0.08) + u_time*2.0 + vnoise(vec2(p.x*6.0, p.y*40.0))*6.0);
    col = u_water*(0.6 + 0.4*smoothstep(0.0, 0.6, d));
    // reflected city lights: broken vertical streaks
    float cx = floor(p.x*14.0); float hx = hash11(cx*3.7);
    float streak = step(0.45, hx)*smoothstep(0.5, 0.0, abs(fract(p.x*14.0)-0.5))*exp(-d*2.2)*step(0.0, rip);
    col += mix(vec3(1.0,0.8,0.35), vec3(0.4,0.8,1.0), hash11(cx))*streak*0.55*u_refl;
    col += u_flashCol*u_flash*exp(-abs(p.x-u_flashPos.x)*3.0)*exp(-d*2.0)*step(0.2, rip)*0.5;
    col += u_glow*exp(-d*10.0)*0.25;
  }
  o = vec4(col, 1.0);
}`;

  // ---------------------------------------------------------------- FLAPBOARD: dark split-flap cells (the letters are text)
  SH.flaps = `
uniform vec4 u_rect; uniform float u_rows, u_cols; uniform vec3 u_frame;
void main(){
  vec2 p = P();
  vec3 col = vec3(0.025,0.028,0.035) + vec3(0.02)*fbm(p*3.0);
  vec2 q = (p - u_rect.xy)/u_rect.zw + 0.5;            // 0..1 inside the board
  if(q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0){
    vec2 c = vec2(q.x*u_cols, q.y*u_rows); vec2 f = fract(c);
    vec2 cellPx = u_rect.zw/vec2(u_cols,u_rows);
    vec2 e = abs(f-0.5)*cellPx;
    float inside = step(e.x, cellPx.x*0.5-0.006)*step(e.y, cellPx.y*0.5-0.008);
    vec3 cc = mix(vec3(0.07,0.075,0.085), vec3(0.11,0.115,0.13), f.y);
    col = mix(vec3(0.015), cc, inside);
    col *= 1.0 - 0.6*exp(-abs(f.y-0.5)*cellPx.y*300.0)*inside;            // the split between flaps
  }
  vec2 b = abs(p - u_rect.xy) - u_rect.zw*0.5;
  col += u_frame*exp(-abs(max(b.x,b.y))*120.0)*0.8;
  o = vec4(col, 1.0);
}`;

  SH.paper = `
uniform vec3 u_paper; uniform float u_boil, u_vig2, u_halftone, u_lines; uniform vec3 u_tint2;
void main(){
  vec2 p = P();
  vec2 q = v_uv*u_res/900.0;
  float fib = fbm(q*vec2(6.0,40.0) + u_boil*0.0)*0.5 + fbm(q*vec2(40.0,6.0))*0.5;
  float grain = hash21(floor(v_uv*u_res));
  vec3 col = u_paper*(0.92 + 0.08*fib) - grain*0.035;
  // faint ruled/grid lines of a sketch pad
  if(u_lines>0.0){ float ly = abs(fract(p.y*9.0)-0.5); col = mix(col, vec3(0.55,0.7,0.9), (1.0-smoothstep(0.0,0.03,ly))*0.25*u_lines); }
  // halftone dots (comic print)
  if(u_halftone>0.0){
    vec2 hp = rot(0.6)*p*55.0; vec2 f = fract(hp)-0.5; float r = 0.35*(0.5+0.5*sin(p.x*2.0+p.y*3.0+u_time));
    col = mix(col, col*u_tint2, (1.0-smoothstep(r-0.05, r+0.05, length(f)))*u_halftone);
  }
  float v = 1.0 - dot(p*vec2(0.55,0.8), p*vec2(0.55,0.8))*u_vig2;
  col *= v;
  o = vec4(col, 1.0);
}`;

  SH.tunnel = `
uniform float u_speed, u_twist, u_rad, u_hue, u_pulse, u_sides;
uniform vec2 u_center;
void main(){
  vec2 p = P() - u_center;
  float r = length(p); float a = atan(p.y, p.x);
  float z = u_rad/max(r,1e-3) + u_speed;
  float aa = a/TAU*u_sides + z*u_twist;
  vec2 g = vec2(aa, z*2.0);
  vec2 fw = fwidth(g);
  vec2 gd = abs(fract(g-0.5)-0.5)/max(fw,1e-4);
  float dl = min(gd.x, gd.y);
  float line = exp(-dl*0.5)*0.8 + (1.0-smoothstep(0.0,1.2,dl));
  float fog = smoothstep(0.0, 0.35, r);
  float ringPulse = exp(-abs(fract(z*0.25 - u_time*0.5)-0.5)*20.0)*u_pulse;
  vec3 c1 = hsv2rgb(vec3(u_hue + sin(z*0.05)*0.06, 0.8, 1.0));
  vec3 c2 = hsv2rgb(vec3(u_hue+0.35, 0.85, 1.0));
  vec3 col = mix(c1, c2, 0.5+0.5*sin(z*0.3))*line*fog*1.5;
  col += c2*ringPulse*fog*2.0;
  col += vec3(0.02,0.0,0.05);
  col += c1*exp(-r*6.0)*0.6; // far light
  o = vec4(col, 1.0);
}`;

  SH.crowd = `
uniform float u_clap, u_sway, u_light; uniform vec3 u_c1, u_c2;
float capsule(vec2 p, vec2 a, vec2 b, float r){ return sdSeg(p,a,b)-r; }
void main(){
  vec2 p = P();
  // dark arena, hot backlight band behind the crowd, sweeping stage beams
  vec3 col = mix(vec3(0.015,0.0,0.04), u_c2*0.45, smoothstep(1.1, -0.35, p.y));
  col += u_c1*exp(-abs(p.y + 0.34)*3.4)*0.6*u_light;
  for(int i=0;i<6;i++){
    float fi = float(i);
    float ang = sin(u_time*0.7 + fi*1.7)*0.55 + (fi-2.5)*0.22;
    vec2 d = rot(ang)*vec2(0.0,-1.0);
    vec2 src = vec2((fi-2.5)*0.75, 1.15);
    vec2 q = p - src;
    float along = dot(q, d); float across = abs(dot(q, vec2(-d.y,d.x)));
    float beam = smoothstep(0.03+along*0.16, 0.0, across)*step(0.0,along)*exp(-along*0.5);
    col += mix(u_c1, u_c2, fract(fi*0.37))*beam*0.3*u_light;
  }
  // three rows of fans, arms up; hands meet on every clap
  float sil = 1e3;
  for(int row=0; row<3; row++){
    float fr = float(row);
    float sc = 1.0 - fr*0.22;
    float baseY = -0.66 + fr*0.13;
    vec2 q = (p - vec2(fr*0.11 + 0.05, baseY))/sc;
    float cellW = 0.27;
    float id = floor(q.x/cellW + 0.5);
    float h = hash11(id*3.7 + fr*11.0);
    vec2 c = vec2(id*cellW + (h-0.5)*0.07, (hash11(id+fr*5.0)-0.5)*0.06);
    float sway = sin(u_time*2.4 + id*0.7 + fr)*0.018*u_sway;
    vec2 lp = q - c - vec2(sway, 0.0);
    float head = length(lp - vec2(0.0, 0.1)) - 0.062;
    float body = sdBox(lp - vec2(0.0,-0.5), vec2(0.075, 0.48)) - 0.055;
    float up = step(0.22, h);                       // most fans have their arms up
    float clap = clamp(u_clap + (h-0.5)*0.12, 0.0, 1.0);
    float spread = mix(0.15, 0.018, clap);
    float hy = 0.47 + 0.04*sin(id*1.7);
    vec2 sh1 = vec2(-0.1,-0.04), sh2 = vec2(0.1,-0.04);
    vec2 hand1 = mix(vec2(-0.16,-0.2), vec2(-spread, hy), up), hand2 = mix(vec2(0.16,-0.2), vec2(spread, hy), up);
    vec2 el1 = mix(sh1, hand1, 0.5) + vec2(-0.055*(1.0-clap)*up, 0.0), el2 = mix(sh2, hand2, 0.5) + vec2(0.055*(1.0-clap)*up, 0.0);
    float arms = min(min(capsule(lp, sh1, el1, 0.026), capsule(lp, el1, hand1, 0.022)), min(capsule(lp, sh2, el2, 0.026), capsule(lp, el2, hand2, 0.022)));
    float hands = min(length(lp-hand1)-0.03, length(lp-hand2)-0.03);
    float d = min(min(head, body), min(arms, hands))*sc;
    sil = min(sil, d);
  }
  float s = smoothstep(0.003, -0.003, sil);
  float rim = exp(-abs(sil)*140.0)*(1.0-s);
  col = mix(col, vec3(0.0), s);
  col += u_c1*rim*0.35*u_light;
  o = vec4(col, 1.0);
}`;

  SH.burst = `
uniform float u_rays, u_spin; uniform vec3 u_c1, u_c2; uniform vec2 u_center; uniform float u_halftone;
void main(){
  vec2 p = P() - u_center;
  float a = atan(p.y,p.x) + u_spin;
  float r = length(p);
  float k = step(0.5, fract(a/TAU*u_rays));
  vec3 col = mix(u_c1, u_c2, k);
  vec2 hp = rot(0.785)*P()*40.0; vec2 f = fract(hp)-0.5;
  float dotR = 0.12 + 0.3*clamp(r*0.6,0.0,1.0);
  col *= 1.0 - (1.0-smoothstep(dotR-0.04, dotR+0.04, length(f)))*u_halftone*0.35;
  col *= 1.0 - smoothstep(0.4, 2.0, r)*0.35;
  o = vec4(col, 1.0);
}`;

  SH.void = `
uniform vec3 u_c1, u_c2; uniform float u_stars, u_warp, u_grid;
void main(){
  vec2 p = P();
  vec3 col = mix(u_c2, u_c1, smoothstep(-1.2, 1.2, p.y + p.x*0.2));
  col += u_c1*0.15*fbm(p*1.3 + u_time*0.05);
  if(u_stars>0.0){
    for(int k=0;k<3;k++){
      float fk=float(k);
      float z = fract(u_time*u_warp*(0.15+fk*0.07) + fk*0.33);
      vec2 q = p/(1.0 - z*0.9 + 0.05)*(0.4+fk*0.2);
      vec2 sp = q*14.0; vec2 id = floor(sp); vec2 h = hash22(id+fk*9.0);
      float s = step(0.8, h.x)*smoothstep(0.1, 0.0, length(fract(sp)-0.5-(h-0.5)*0.6));
      col += vec3(0.9,0.9,1.0)*s*u_stars*smoothstep(0.0, 0.3, z)*(1.0-z*0.5);
    }
  }
  if(u_grid>0.0){ vec2 g = abs(fract(p*6.0)-0.5); col += u_c1*0.18*u_grid*(1.0-smoothstep(0.0,0.02,min(g.x,g.y))); }
  o = vec4(col, 1.0);
}`;

  SH.beams = `
uniform float u_n, u_spread, u_sweep, u_int, u_srcY; uniform vec3 u_c1, u_c2;
void main(){
  vec2 p = P(); vec3 col = vec3(0.0);
  for(int i=0;i<8;i++){
    float fi = float(i); if(fi >= u_n) break;
    vec2 src = vec2(mix(-1.7, 1.7, (fi+0.5)/u_n), u_srcY);
    float ang = sin(u_time*u_sweep*(0.7+0.3*hash11(fi)) + fi*1.9)*0.55 - src.x*0.22;
    vec2 d = vec2(sin(ang), -cos(ang));
    vec2 q = p - src;
    float along = dot(q, d), across = abs(q.x*d.y - q.y*d.x);
    float w = 0.015 + along*u_spread;
    float beam = smoothstep(w, w*0.15, across)*step(0.0, along)*exp(-along*0.45);
    col += mix(u_c1, u_c2, hash11(fi*3.1))*beam*(0.8+0.4*hash11(fi+7.0));
  }
  o = vec4(col*u_int, 1.0);
}`;

  const progs = {};
  Bg.init = function () {
    for (const k in SH) progs[k] = G.fsProgram(HEAD + SH[k], 'bg.' + k);
  };

  Bg.draw = function (name, u = {}) {
    const p = progs[name];
    const a = u.u_alpha == null ? 1 : u.u_alpha;
    if (a <= 0.001) return;
    if (u.add) G.blend('add');
    else if (a < 1) {
      const gl = G.gl;
      gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
      gl.blendColor(0, 0, 0, a); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    } else G.blend(null);
    const t = V.Rn.time, T = V.T, f = T.feat(t);
    p.use({
      u_res: [V.Rn.W, V.Rn.H], u_time: t, u_aspect: V.Rn.aspect, u_kick: f.kick, u_snare: f.snare, u_bass: f.bass, u_hat: f.hat,
      u_beat: T.beatPos(t), u_alpha: 1,
    });
    p.set(u);
    G.drawTri();
  };

  Bg.outbackDefaults = () => ({
    u_speed: 0, u_hor: -0.08, u_roll: 0, u_camX: 0, u_camH: 0.35, u_sunY: 0.26, u_sunR: 0.42, u_mesa: 1, u_grid: 1.0, u_pulse: 0,
    u_stars: 1, u_fog: 0.07, u_slit: 1, u_road: 0, u_milky: 1, u_cross: 1, u_dust: 1, u_lights: 0,
    u_skyTop: V.M.hex('#030a24'), u_skyMid: V.M.hex('#1d0f45'), u_skyBot: V.M.hex('#a1361c'), u_sun1: V.M.hex('#ffe14d'), u_sun2: V.M.hex('#ff5a1f'),
    u_gridCol: V.M.hex('#19e37b'), u_groundCol: V.M.hex('#4a1708'), u_mesaCol: V.M.hex('#1a0a12'), u_horGlow: V.M.hex('#ff8a2a'),
  });
})();
