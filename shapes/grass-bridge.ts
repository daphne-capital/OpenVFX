import { defineShape } from '../core/define.ts';

// All three silhouettes share the same crest. The raised banks meet a shallow arch.
const crest = `
float ridge(float x) {
  float bank = smoothstep(0.31, 0.57, abs(x));
  return p_arch * max(0.0, 1.0 - 3.7*x*x) + bank * (0.045 + 0.028*sin(17.0*x+p_key));
}`;

export const skyBanks = defineShape({
  name: 'grass-bridge-banks',
  about: 'Twin broken stone keels, smaller suspended chips and a shallow connecting shelf.',
  params: { arch: 0.1, key: 1, depth: 0.64, thickness: 0.16, drift: 0 },
  glsl: `${crest}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float side = sign(x);
  float a = abs(x);
  float y = ridge(x) - uv.y;
  float h = p_depth * (0.96 - 0.08*side);
  float v = max(0.0, y/h);
  float local = a - 0.66 + 0.058*v*side;
  float edge = 0.29 - 0.11*v - 0.18*max(0.0, v-0.42)*1.7;
  float fault = 0.019*sin(47.0*x+p_key) + 0.021*sin(23.0*x+2.0*p_key);
  float bank = max(abs(local) - edge + fault, max(y-h-fault, -y));
  float slab = max(a-0.56, max(-y, y-p_thickness-fault*0.73));
  float d = min(bank, slab);
  float chipX = abs(a - 0.835 + 0.026*side);
  float chipY = abs(y - 0.86*h + p_drift*side);
  float chip = max(chipX+0.45*chipY-0.047, chipY-0.067);
  d = min(d, chip);
  float seam = x*13.0 + y*1.7 + p_key;
  float cell = floor(seam);
  float light = hash21(vec2(cell, 2.0));
  float facet = step(0.38 + 0.29*light, fract(seam)+0.32*v);
  float lit = 0.16 + 0.42*light + 0.22*facet;
  lit *= 1.0-0.64*smoothstep(0.24, 0.96, v);
  lit *= 0.64 + 0.36*smoothstep(0.075, 0.13, y);
  vec3 stone = mix(c1, c0, lit) * (0.94 - 0.48*v);
  stone = mix(stone, c2, 0.28*(1.0-smoothstep(0.013,0.026,abs(y-0.21+fault*1.7))));
  return vec4(inked(stone, d*2.35), fillw(d, 0.16));
}`,
});

export const grassCrown = defineShape({
  name: 'grass-bridge-crown',
  about: 'A continuous mat of sod with an overhanging moss fringe and wind-combed blade clusters.',
  params: { arch: 0.1, key: 1, height: 0.16, tufts: 32, gust: 0 },
  glsl: `${crest}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - ridge(x);
  float a = abs(x);
  float lawn = 0.042 + 0.048*smoothstep(0.32,0.59,a);
  float lip = 0.062 + 0.021*sin(37.0*x + p_key) + 0.016*sin(69.0*x);
  float top = y-lawn;
  float s = (x-0.22*max(top,0.0)*p_gust)*p_tufts*0.5+p_key;
  float tuft = hash21(vec2(floor(s), p_key));
  float t = fract(s);
  float blades = max(1.0-abs(t-0.36)*3.4, 0.64-abs(t-0.76)*3.2);
  float growth = p_height*(0.33+0.67*tuft)*(0.6+0.4*smoothstep(0.31,0.5,a));
  float cut = max(top - growth*max(0.0,blades), -y-lip);
  float d = max(cut, a-0.962 + 0.33*abs(y));
  vec3 color = mix(c1, c0, smoothstep(-0.068,0.008,y));
  color = mix(color, c2, 0.50*smoothstep(-0.01, 0.065, y) + 0.21*tuft);
  color *= 0.68 + 0.32*smoothstep(-0.061,-0.005,y);
  return vec4(inked(color, d*3.2), fillw(d, 0.09));
}`,
});

export const hangingVines = defineShape({
  name: 'grass-bridge-vines',
  about: 'Trailing pairs of leaves hang from curling shoots below the turf.',
  params: { arch: 0.1, key: 1, reach: 0.42, gust: 0 },
  glsl: `${crest}
vec4 shape(vec2 uv) {
  float s = uv.x*6.0+0.5;
  float slot = floor(s);
  float n = hash21(vec2(slot, p_key));
  float x = (slot+0.18*(n-0.5))/6.0;
  float y = ridge(x)-uv.y;
  float h = p_reach*(0.45+0.55*n)*(1.0-0.51*step(3.5,abs(slot)));
  float v = clamp(y/h,0.0,1.0);
  float line = uv.x-x-0.016*sin(7.0*v+slot)-0.026*v*v*p_gust;
  float stem = abs(line)-max(0.014*(1.0-0.28*v),0.54*PIXEL);
  float node = v*3.0;
  float flip = 2.0*mod(floor(node),2.0)-1.0;
  float leafX = line*flip;
  float leaf = abs(leafX-0.02)+abs(fract(node)-0.34-7.0*leafX)*0.074-0.031;
  float d = max(min(stem,leaf), max(-y,y-h));
  d = max(d,max(abs(slot)-5.5,0.5-abs(slot)));
  vec3 leafColor = mix(c0,c1,0.18+0.42*v);
  return vec4(inked(leafColor, d*7.0), fillw(d,0.025));
}`,
});
