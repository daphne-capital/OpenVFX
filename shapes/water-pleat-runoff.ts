import { defineShape } from '../core/define.ts';

/** The backs of the pleats dip below the front edge of the turned hem. */
export const pleatedCloth = defineShape({
  name: 'pleated-cloth',
  about: 'Gathered cloth with alternating lit ridges, recessed channels and a stitched lower hem.',
  params: { folds: 5, flare: 0.26, bow: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = (uv.x - p_bow * (1.0 - y*y)) / (0.86 - p_flare * (0.48 + 0.5*y));
  float across = (0.5*x + 0.5) * p_folds;
  float wave = cos(6.283185 * across);
  float ridge = 0.5 + 0.5 * wave;
  float hem = y + 0.80 + 0.078 * ridge - 0.045*x*x;
  float top = 0.84 - y - 0.042*(1.0-x*x) + 0.016*wave;
  float d = max((abs(x)-1.0)*0.7, -min(hem,top));
  float face = 0.5 + 0.5*cos(6.283185 * (across + 0.11));
  float band = smoothstep(0.18,0.94,face) * smoothstep(0.0,0.34,ridge);
  vec3 base = mix(c1,c0,band);
  base = mix(base,c2,0.52 * smoothstep(0.72,1.0,ridge));
  float sheen = 0.73 + 0.19*cos(3.8*y + 1.7*x) + 0.08*ridge;
  float fold = 0.46 + 0.54*smoothstep(0.0,0.37,ridge);
  vec3 cloth = base * sheen * fold;
  float seam = min(abs(hem - 0.079),abs(top - 0.085));
  cloth *= 1.0 - 0.38*fillw(seam-0.009,0.022);
  float thread = fillw(abs(hem-0.053)-0.006,0.016) * smoothstep(0.20,0.28,abs(fract(across*5.0)-0.5));
  cloth = mix(cloth,c2,thread*0.62);
  return vec4(inked(cloth,d*2.0),fillw(d,0.12));
}`,
});

export const pleatLens = defineShape({
  name: 'pleat-lens',
  about: 'A water lens with a pinched tail, a curved window reflection and a bright lower caustic.',
  params: { pull: 0.28, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x - p_tilt*uv.y,uv.y + 0.04);
  q.x *= 1.0 + p_pull * smoothstep(-0.36,0.79,q.y);
  float r = length(q);
  float d = r - 0.76;
  float rim = smoothstep(0.54,0.76,r);
  float lens = smoothstep(-0.65,0.64,q.y + 0.33*q.x + 0.46*r*r);
  vec3 glass = mix(c0,c1,lens);
  glass = mix(glass,c1*0.48,rim);
  float caustic = fillw(abs(length(q-vec2(-0.08,0.11))-0.64)-0.085,0.08) * smoothstep(0.12,0.49,-q.y+0.32*q.x);
  float arc = fillw(abs(r-0.49)-0.122,0.12)*smoothstep(0.28,0.44,0.74*q.y-0.67*q.x);
  float dotLight = fillw(length(q-vec2(0.26,0.42))-max(PIXEL*0.52,0.084),0.09);
  float shine = max(max(arc,dotLight),caustic);
  glass = mix(glass,c2,shine);
  float windowMask = fillw(length(q-vec2(0.035,0.035))-0.41,0.1);
  float alpha = EDGE > 0.2 ? max(0.16+0.8*smoothstep(0.14,0.73,r),shine) : max(1.0-windowMask,shine);
  return vec4(inked(glass,d),alpha*fillw(d,0.26));
}`,
});
