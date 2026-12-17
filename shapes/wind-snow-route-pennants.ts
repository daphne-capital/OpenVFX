import { defineShape } from '../core/define.ts';

// Both drawings use the stake foot as (0,0) and the shaft length as one unit.
const mount = `vec2 mountPoint(vec2 uv) {
  return (uv * vec2(0.64, 0.78) + vec2(0.42, 0.56)) / max(0.001, p_rise);
}`;

export const routeStake = defineShape({
  name: 'route-stake',
  about: 'A snow probe with alternating depth bands and a rounded ferrule.',
  params: { rise: 1 },
  glsl: `${mount}
vec4 shape(vec2 uv) {
  vec2 q = mountPoint(uv);
  float w = max(0.036, PIXEL * 0.56);
  float shaft = length(vec2(q.x, q.y - clamp(q.y, -0.05, 0.99))) - w;
  float knob = length(q - vec2(0.0, 1.015)) - 1.48*w;
  float d = min(shaft, knob) * p_rise;
  float bands = step(0.52, fract(q.y * 6.0)) * step(q.y, 0.59);
  vec3 rgb = mix(c0, c1, bands);
  rgb = mix(rgb, c2, step(0.94, q.y));
  rgb = mix(rgb, c1, 0.42 * smoothstep(0.0, w, -q.x));
  return vec4(inked(rgb, d * 4.0), fillw(d, 0.065) * step(0.001, p_rise));
}`,
});

export const routePennant = defineShape({
  name: 'route-pennant',
  about: 'Swallowtail route cloth with a sewn chevron carried through travelling folds.',
  params: { rise: 1, phase: 0, cycles: 4, reach: 0.7, billow: 1, breadth: 0.32 },
  glsl: `${mount}
vec4 shape(vec2 uv) {
  vec2 q = mountPoint(uv);
  float gust = 0.5 + 0.5 * sin(6.2831853 * (U - p_phase));
  float span = p_reach * (0.94 + 0.06 * gust);
  float s = clamp(q.x / span, 0.0, 1.0);
  float wave = 6.2831853 * (s * 1.13 - U * p_cycles + p_phase);
  float curl = sin(wave) + 0.24 * sin(2.0 * wave + 1.2);
  float fold = p_billow * (0.048 + 0.046 * gust) * s;
  float mid = 0.8 + s * (0.12 * gust - 0.085) + fold * curl;
  float halfWidth = 0.5 * p_breadth * (1.0 - 0.22 * s + 0.085 * s * cos(wave));
  float v = (q.y - mid) / halfWidth;
  float fork = span * (0.74 + 0.26 * min(1.0, abs(v)));
  float d = max(max(-q.x, q.x - fork), abs(q.y - mid) - halfWidth) * p_rise;
  float chevron = abs(s - 0.49 + 0.22 * abs(v));
  float stitch = max(1.0 - smoothstep(0.056, 0.076, chevron), step(0.88, abs(v)));
  vec3 dye = mix(c0, c1, 0.31 - 0.29 * cos(wave) + 0.2 * smoothstep(0.0, 1.0, -v));
  dye = mix(dye, c2, stitch);
  dye = mix(dye, c1, 0.76 * step(s, 0.085));
  return vec4(inked(dye, d * 2.8), fillw(d, 0.16) * step(0.001, p_rise));
}`,
});

export const routeDrift = defineShape({
  name: 'route-drift',
  about: 'A sloping wind slab with a scalloped cornice and scoured layers of ice.',
  params: { depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 1.08;
  float y = uv.y * 1.08 + 0.44 * x;
  float fadeEdge = max(0.0, 1.0 - x*x);
  float crest = (0.29 + 0.09*sin(12.0*x) + 0.06*cos(21.0*x)) * fadeEdge;
  float foot = -(0.55 + 0.055*cos(10.0*x) - 0.035*sin(24.0*x)) * fadeEdge;
  float d = max(abs(x)-0.993, max(y-crest*p_depth, foot*p_depth-y));
  float h = y / max(0.001, p_depth * fadeEdge);
  float lip = h + 0.09 - 0.066*sin(9.0*x + 0.8) - 0.035*cos(17.0*x);
  vec3 rgb = mix(c1, c0, smoothstep(-0.33, -0.29, lip));
  rgb = mix(rgb, c2, smoothstep(-0.018, 0.018, lip));
  float scoop = abs(h + 0.20 + 0.09 * sin(7.0*x)) + 0.06 * cos(14.0*x);
  rgb = mix(rgb, c2, 0.72 * (1.0 - smoothstep(0.012, 0.032, scoop)));
  return vec4(inked(rgb, d*2.0), fillw(d, 0.13) * step(0.001, p_depth));
}`,
});
