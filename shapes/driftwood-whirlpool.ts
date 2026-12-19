import { defineShape } from '../core/define.ts';

/** Three curling shelves of water. The broken lip lets the scene show through between arms. */
export const undertow = defineShape({
  name: 'driftwood-undertow',
  about: 'Spiral sheets of water folding into a shaded throat.',
  params: { phase: 0, curl: 5, eye: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001);
  float bend = a + p_phase - p_curl * (r + 0.045 * sin(4.0*a + 3.0*p_phase + 7.0*r));
  float swell = sin(3.0*bend + 0.5*sin(5.0*a + 6.0*r + 3.0*p_phase));
  float lip = 0.78 + 0.12*swell + 0.027*cos(7.0*bend + 2.0*p_phase);
  float depth = smoothstep(p_eye*0.42, p_eye+0.17, r);
  float high = smoothstep(-0.35, 0.95, swell);
  vec3 water = mix(c1, c0, 0.19 + 0.65*high);
  water = mix(c1*0.23, water, depth);
  float froth = sin(17.0*a + 23.0*r + 19.0*p_phase) + 0.6*cos(27.0*bend - 4.0*p_phase);
  float lace = smoothstep(0.47, 0.92, sin(6.0*bend + 2.7*r + 0.7*sin(9.0*bend)) + 0.28*froth);
  water = mix(water, c2, depth*lace*(0.27 + 0.65*high));
  float d = r - lip - 0.012*froth*smoothstep(0.57, 0.87, r);
  return vec4(inked(water, d*1.8), fillw(d, 0.25));
}`,
});

/** Grain bends around a knot; the long splits at the ends follow the grain. */
export const snappedBoard = defineShape({
  name: 'driftwood-board',
  about: 'A split length of timber with a knot, an exposed side and torn fibres.',
  params: { knot: 0.12, split: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y + 0.045*sin(5.0*x + p_knot);
  float tooth = abs(fract(1.7*y + p_knot) - 0.5)*2.0;
  float end = 0.94 - p_split*tooth - 0.06*y;
  float back = 0.85 - 0.14*abs(sin(4.0*y + 9.0*p_knot));
  float d = max(max(x-end, -x-back), abs(y) - 0.78 + 0.08*x);
  float seam = abs(y-0.26+0.05*x) - 0.12*max(0.0, x-0.12);
  d = max(d, -seam);
  float k = length(vec2((x-p_knot)*2.9, y-0.12));
  float fibre = sin(13.0*y + 0.9*sin(6.0*x) + 3.0*exp(-3.0*k));
  float ring = abs(k-0.25);
  vec3 face = c0*(0.39 + 0.3*smoothstep(-0.8, 0.7, fibre));
  face = mix(face, c1*0.17, max(1.0-smoothstep(0.04, 0.1, ring), 1.0-smoothstep(-0.43,-0.38,y)));
  face = mix(face, c2, 0.62*smoothstep(0.51,0.64,y));
  return vec4(inked(face, d*0.6), fillw(d, 0.14));
}`,
});
