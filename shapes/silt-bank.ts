import { defineShape } from '../core/index.ts';

// Unwind the sampling coordinates around two offset eddies. Density, shade and
// grain detail then move together, rather than sliding over a rotating outline.
export const siltBank = defineShape({
  name: 'silt-bank',
  about: 'Two unequal rolls of suspended sediment lift off a low bank and break into wisps.',
  params: { curl: 1, loft: 1, fray: 1, drift: 0, flat: 0, age: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_age;
  float rise = 1.0 - pow(1.0-t, 3.0);
  vec2 q = uv;
  q.y += 0.025;
  q.x -= p_drift * t;
  q.y /= p_loft;
  vec2 left = q - vec2(-0.29*rise,0.33*rise);
  vec2 right = q - vec2(0.37*rise,0.23*rise);
  float spin = p_curl * (0.32 + 3.8*t - 1.55*t*t);
  vec2 a = rot2(spin * (1.0-smoothstep(0.0,0.49,length(left)))) * left;
  vec2 b = rot2(-spin * (1.0-smoothstep(0.0,0.39,length(right)))) * right;
  float side = smoothstep(-0.10,0.13,q.x);
  vec2 flow = mix(a-left,b-right,side) + q;
  vec2 field = flow*4.6 + vec2(PLAY*13.0-t,SEED*9.0+t*0.4);
  float tuft = fbm(field) - 0.5;
  float grit = vnoise(field*4.1) - 0.5;
  float cloud = length((a-vec2(-0.054,0.035))*vec2(0.89,1.0))-0.33;
  float cap = length((b-vec2(0.055,0.01))*vec2(0.90,1.0))-0.27;
  float foot = length((q-vec2(0.0,0.12))*vec2(0.34,0.95))-0.21;
  float eddies = min(cloud,cap);
  float join = max(0.15-abs(eddies-foot),0.0);
  float flecks = vnoise(q*vec2(32.0,38.0)+SEED*5.0-t*2.0)-0.5;
  float froth = fbm(q*7.2+vec2(6.7*PLAY,-1.5*t))-0.5;
  float d = min(eddies,foot) - join*join/0.6 - (tuft*0.145 + froth*0.34 + flecks*0.06)*p_fray;
  float fade = smoothstep(0.46,0.995,t);
  d += fade*(0.26+0.12*grit) + 0.22*(1.0-rise);
  d = max(d, max(abs(uv.x),abs(uv.y))-0.94);
  float crest = 0.48 + tuft*1.4 + grit*0.21 + mix(a.y,b.y,side)*1.45 + q.y*0.32;
  float mid = mix(smoothstep(0.16,0.66,crest),step(0.41,crest),p_flat);
  float high = mix(smoothstep(0.62,1.08,crest),step(0.83,crest),p_flat);
  vec3 sand = mix(mix(c1,c0,0.46+0.54*mid),c2,high*0.57);
  float cover = mix(fillw(d,0.38)*(0.64+0.32*mid),fill(d),p_flat);
  return vec4(inked(sand,d),cover);
}`,
});
