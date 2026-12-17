import { defineShape } from '../core/define.ts';

export const marketLane = defineShape({
  name: 'market-lane',
  about: 'Staggered sunlit cobbles, or a low arch over broken bands of canal water.',
  params: { water: 0, stones: 8, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(3.2, 1.2);
  float row = floor((q.y + 1.1) * 3.15);
  float pitch = 6.0 / p_stones;
  float x = q.x / pitch + 0.5 * mod(row, 2.0);
  float key = hash21(vec2(floor(x), row) + PLAY);
  vec2 cell = abs(vec2((fract(x) - 0.5) * pitch, (fract((q.y + 1.1) * 3.15) - 0.5) / 3.15));
  vec2 b = cell - vec2(0.5 * pitch - 0.062, 0.097);
  float tile = length(max(b, 0.0)) - 0.052 + min(0.036, PIXEL * 0.42);
  float edge = max(abs(q.y) - 1.1, abs(q.x) + 0.42 * abs(q.y) - 3.06 + 0.16 * key);
  vec3 stone = mix(c0, c2, 0.22 + 0.52 * key);
  vec3 col = mix(c1 * 0.52, stone * (0.83 + 0.16 * key), fillw(tile, 0.12));
  if (p_water > 0.5) {
    float wave = q.y + 0.033 * sin(6.0 * q.x + p_drift + row);
    float band = floor(wave * 8.0);
    float glint = fract(q.x * 0.68 + hash21(vec2(band, PLAY)) + 0.07 * sin(band + p_drift));
    vec3 water = mix(c1, c0, 0.22 + 0.19 * sin(band * 3.7 + p_drift));
    water = mix(water, c2, step(0.66, fract(wave * 8.0)) * step(0.67, glint));
    edge = max(edge, q.y - 0.81);
    float arch = 0.43 - 0.21 * q.x * q.x - q.y;
    col = mix(water, mix(col * 0.63, c2, step(0.68, q.y)), fillw(arch, 0.12));
  }
  return vec4(inked(col, edge), fillw(edge, 0.17));
}`,
});

export const marketBooth = defineShape({
  name: 'market-booth',
  about: 'A scalloped cloth sunshade above two bins of fruit and a slatted counter.',
  params: { stripes: 7, flip: 0 },
  glsl: `float boothBox(vec2 p, vec2 r) {
  vec2 b = abs(p) - r;
  return max(b.x, b.y);
}
vec4 shape(vec2 uv) {
  float post = boothBox(vec2(abs(uv.x)-0.72, uv.y+0.12), vec2(0.047,0.77));
  float crate = boothBox(uv + vec2(0.0,0.58),vec2(0.82,0.27));
  float board = fract((uv.x + 0.82)*4.25);
  vec3 paint = mix(c1*0.48, mix(c1,c0,0.32+0.18*board), step(crate,0.0));
  if (crate < 0.0 && (board < 0.09 || uv.y > -0.4)) paint = c1*0.61;
  float fruit = 1.0;
  for(int i=0; i<6; i++) {
    float f = float(i);
    float fy = -0.28 + 0.08*sin(f*2.4 + PLAY*6.28);
    float d = length(uv-vec2((f-2.5)*0.24,fy))-0.138;
    if (d < fruit && d < 0.0) paint = mix(c0,c2,mod(f+p_flip,2.0));
    fruit = min(fruit,d);
  }
  float w = 0.94 - 0.38*clamp(uv.y-0.35,0.0,0.5);
  float stripe = (0.5*uv.x/w+0.5)*p_stripes;
  float flap = 0.21 - 0.13*sqrt(max(0.0,1.0-pow(abs(2.0*fract(stripe)-1.0),2.0)));
  float roof = max(abs(uv.x)-w,max(uv.y-0.85,flap-uv.y));
  if (roof < 0.0) paint = mix(c0,c2,mod(floor(stripe)+p_flip,2.0)) * (uv.y < 0.35 ? 0.69 : 1.0);
  float d = min(min(crate,post),min(fruit,roof));
  return vec4(inked(paint,d*1.8),fillw(d,0.15));
}`,
});

export const marketWagon = defineShape({
  name: 'market-wagon',
  about: 'A handcart and its oblique projection share the same wheel cutouts, load and drawbar.',
  params: { cast: 0, lean: 0, turn: 0, load: 1, sheen: 0, shade: 0.2, ripple: 0 },
  glsl: `float cartBox(vec2 p, vec2 r) {
  vec2 v = abs(p) - r;
  return max(v.x,v.y);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * 1.42, 0.88 + uv.y * 1.04);
  if (p_cast > 0.5) q.x = -q.x;
  q.x -= p_lean * (q.y - 0.88);
  if (p_cast > 0.5 && p_sheen > 0.0) q.x += 0.06*sin(floor(q.y*16.0)*5.4 + p_ripple);
  vec2 hub = vec2(q.x - sign(q.x)*0.48, q.y-0.27);
  float r = length(hub);
  vec2 spoke = rot2(p_turn) * hub;
  float crossbar = min(min(abs(spoke.x),abs(spoke.y)),0.7071*abs(abs(spoke.x)-abs(spoke.y)));
  float wheel = min(abs(r-0.225)-0.052,min(r-0.085,max(r-0.21,crossbar-0.023)));
  float handle = cartBox(vec2(q.x-0.88,q.y-0.52-0.26*(q.x-0.88)), vec2(0.38,0.042));
  float bed = cartBox(q-vec2(0.0,0.64),vec2(0.72+0.18*(q.y-0.64),0.265));
  float lip = cartBox(q-vec2(0.0,0.89),vec2(0.84,0.063));
  vec3 col = c1*0.55;
  float cargo = 2.0;
  for (int i=0; i<3; i++) {
    float f = float(i)-1.0;
    float h = p_load*(0.49-0.15*abs(f)+0.045*sin(PLAY*6.28+f));
    vec2 a = vec2(q.x-0.41*f,(q.y-0.89)/h);
    float sack = length(vec2(a.x*(1.0+0.27*a.y),a.y*0.25))-0.254;
    float knot = cartBox(vec2(a.x,(a.y-1.04)*h),vec2(0.084,0.061));
    float d = min(sack,knot);
    if (d < 0.0 && d < cargo) col = mix(c2,c0,abs(f)) * (a.x > 0.07 ? 0.73 : 1.0);
    cargo = min(cargo,d);
  }
  if (bed < 0.0) {
    col = mix(c1, c0, 0.28 + 0.35*step(0.64,q.y));
    if (abs(q.y-0.64)<0.022 || abs(abs(q.x)-0.54)<0.042) col = c1*0.55;
  }
  if (lip < 0.0) col = c2;
  if (wheel < 0.0) col = r < 0.065 ? c2 : (r > 0.17 ? c1*0.19 : c0);
  float d = min(min(cargo,handle),min(wheel,min(bed,lip)));
  float coverage = fillw(d,0.09);
  if (p_cast > 0.5) {
    float strips = step(0.29,fract(q.y*9.0));
    col = mix(c1*p_shade, mix(c0,c2,0.42),p_sheen*strips);
    coverage *= mix(1.0, strips, p_sheen);
  } else {
    col = inked(col,d*2.5);
    col = mix(col,c2,p_sheen*0.65*fillw(-d-0.034,0.07));
    coverage = max(coverage, p_sheen * EDGE * halo(max(d,0.0),0.14));
  }
  return vec4(col,coverage);
}`,
});
