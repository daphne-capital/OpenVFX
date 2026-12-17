import { defineShape } from '../core/define.ts';

export const skyLantern = defineShape({
  name: 'water-sky-lantern',
  about: 'Tapered paper envelope with a rolled rim and a flame visible through the folds.',
  params: { flame: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y + 0.15 * uv.x * uv.x;
  float w = 0.58 + 0.135*y - 0.087*y*y;
  vec2 q = vec2(x - w, abs(y - 0.105) - 0.70) + 0.16;
  float paper = length(max(q, 0.0)) + min(max(q.x,q.y),0.0) - 0.16;
  float rim = length(vec2(x * 0.36, y + 0.61)) - 0.151;
  float d = min(paper, rim);
  float heat = length(vec2(uv.x * 1.35, y + 0.42));
  float fold = smoothstep(0.44, 0.49, x/w);
  vec3 silk = mix(c0,c1, 0.16 + 0.32 * fold + 0.35 * smoothstep(0.46,0.81,y));
  silk = mix(silk,c2,clamp(1.16 - heat * 1.37,0.0,1.0) * p_flame);
  silk = mix(silk,c1,0.32 * stroke(x - 0.47*w,0.026));
  float band = max(stroke(y - 0.62,0.056),stroke(y + 0.46,0.056));
  silk = mix(silk,c1,band * 0.85);
  silk = mix(silk,c1,fillw(rim,0.16));
  silk = mix(silk,c2,fillw(rim + 0.068,0.12));
  vec2 wick = vec2(uv.x - 0.035*sin(y*7.0 + U*14.0), y + 0.35);
  float fire = length(vec2(wick.x*(1.95 + wick.y*2.7),wick.y)) - 0.24*p_flame;
  silk = mix(silk,c2,fillw(fire,0.22));
  return vec4(inked(silk,d),fill(d));
}`,
});

export const brokenReflection = defineShape({
  name: 'water-lantern-reflection',
  about: 'A column of broken light reflected in moving wavelets below the launch point.',
  params: { travel: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float z = 0.5 - uv.y * 0.5;
  float row = z * 6.0 - p_travel;
  float i = floor(row);
  float h = hash21(vec2(i+12.0,SEED*7.0));
  float w = (0.31 + 0.41*h) * (1.0 - z*0.74);
  float x = uv.x - (h-0.5)*0.28 - 0.065*sin(i*3.0+U*8.0);
  float dy = (fract(row)-0.5)*0.333 + 0.024*sin(x*5.0+i*4.0);
  float thick = (0.106 - z*0.042) * smoothstep(0.0,0.1,z) * smoothstep(0.0,0.24,1.0-z);
  float d = max(abs(dy)-thick*(1.0-x*x/(w*w)),abs(x)-w);
  vec3 gleam = mix(c0,c1,smoothstep(0.24,0.93,z));
  gleam = mix(gleam,c2,(1.0-z)*smoothstep(0.0,0.23,w-abs(x)));
  float a = max(fillw(d,0.105), EDGE*0.4*halo(max(d,0.0),0.088));
  float taper = smoothstep(0.04,0.22,1.0-abs(uv.x)) * smoothstep(0.02,0.1,min(z,1.0-z));
  return vec4(gleam,a*taper);
}`,
});

export const lanternBloom = defineShape({
  name: 'water-lantern-bloom',
  about: 'A pool of light with expanding crescent ripples and a gap on each side.',
  params: { wave: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv) + 0.018*sin(11.0*uv.x + 6.0*U + 4.0*SEED)*uv.y;
  float d = abs(r - p_wave) - (0.044 + 0.038*abs(uv.y));
  float arc = max(d,0.095-abs(uv.y + 0.16*uv.x));
  float arc2 = max(abs(r - 0.67*p_wave)-0.056,0.084-abs(uv.y - 0.37*uv.x));
  float rings = fillw(min(arc,arc2),0.09);
  float base = EDGE*0.84*halo(r,0.64)*smoothstep(0.0,0.25,1.0-r);
  return vec4(mix(c0,c1,rings),max(base,rings*(1.0-EDGE*0.38)));
}`,
});
