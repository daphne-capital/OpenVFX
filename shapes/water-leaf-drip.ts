import { defineShape } from '../core/define.ts';

export const dripLeaf = defineShape({
  name: 'drip-leaf',
  about: 'A pointed leaf with a curved midrib and pairs of swept veins.',
  params: { breadth: 0.42, bend: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.92;
  float bow = 1.0 - x*x;
  float y = uv.y + 0.26*x - 0.14*bow - p_bend*(0.5+0.5*x);
  float edge = p_breadth*bow*(1.0-0.32*x);
  float d = abs(y)-edge;
  float vein = abs(fract(2.28*(x-1.05*abs(y)-0.9*y*y)+0.5)-0.5);
  float veins = fillw(vein-0.076,0.06) * smoothstep(0.0,0.14,-d);
  float side = smoothstep(-0.02,0.02,y);
  vec3 col = mix(c1,c0,0.12+0.65*side);
  col = mix(col,c2,0.92*veins);
  col = mix(col,c2,fillw(abs(y)-0.034,0.05));
  col = mix(col,c0,0.8*fillw(-d-0.033,0.05));
  return vec4(inked(col,d*1.7),fillw(d,0.5));
}`,
});

export const dewWave = defineShape({
  name: 'dew-wave',
  about: 'An elliptical water crest with a light catching on the near edge.',
  params: { radius: 0.7, width: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float dist = (r-p_radius) / max(1.0,(PIXEL > 0.0 ? 1.0 : 2.2)*abs(uv.y)/max(0.01,r));
  float w = max(PIXEL, p_width);
  vec3 col = mix(c0,c1,smoothstep(-0.7,0.4,-uv.y+dist/w));
  return vec4(col, stroke(dist,w));
}`,
});

export const hangingDew = defineShape({
  name: 'hanging-dew',
  about: 'A bead of water pulled into a narrow neck with a curved reflection.',
  params: { pull: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0,0.2*p_pull);
  float d = length(q)-0.74;
  float neck = abs(q.x)+0.98*q.y-1.03;
  d = mix(d,max(q.y-1.04,neck),p_pull*smoothstep(0.47,0.66,q.y));
  vec3 col = mix(c0,c1,smoothstep(-0.5,0.55,q.y));
  float gleam = length((q-vec2(-0.26,0.23))*vec2(1.3,0.9))-0.19;
  float arc = max(abs(d+0.14)-0.055,q.y+0.29);
  col = mix(col,c2,fillw(min(gleam,arc),0.2));
  return vec4(inked(col,d),fillw(d,0.55));
}`,
});
