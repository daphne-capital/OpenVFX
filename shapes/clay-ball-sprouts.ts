import { defineShape } from '../core/define.ts';

/** A rough earthen pellet. A tooth-shaped fault cuts through the crown and leaves a low cup. */
export const seedClay = defineShape({
  name: 'seed-clay',
  about: 'Pitted clay with a splitting cap and a jagged exposed lip.',
  params: { split: 0, burst: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(6.7, 3.8) * p_grain;
  float grit = vnoise(q * 19.0);
  float body = length(uv) - 0.84 + (vnoise(q * 5.0) - 0.5) * 0.075 + (grit - 0.5) * 0.026;
  float teeth = abs(fract(uv.x * 2.45 + p_grain) - 0.5);
  float lip = uv.y + 0.16 - teeth * 0.47 + 0.14 * (vnoise(q * 6.0) - 0.5);
  float crack = lip + 0.15 * p_burst;
  float gap = 0.04 * p_split + p_burst * (1.12 + 0.38 * vnoise(q * 7.0));
  float seam = min(crack + 0.04 * p_split, gap - lip);
  float cut = min(seam, 1.85 * p_split - 0.94 - uv.x);
  float d = max(body, cut);
  float sun = 0.46 + dot(uv, vec2(-0.42, 0.54)) + (grit - 0.5) * 0.19;
  float dimples = smoothstep(0.72, 0.89, grit);
  vec3 clay = mix(c1, c0, 0.22 + 0.76 * smoothstep(-0.1, 0.65, sun));
  clay *= 0.69 + 0.31 * smoothstep(0.0, 0.9, sun) - 0.23 * dimples;
  clay = mix(clay, c2, 0.35 * smoothstep(0.81, 1.06, sun));
  clay = mix(clay, c2, 0.59 * p_split * (1.0 - smoothstep(0.02, 0.085, abs(crack + 0.04 * p_split))));
  return vec4(inked(clay, d), fillw(d, 0.24));
}`,
});

/** Both blades hinge about the same node, at (0,-0.42) in the quad. */
export const seedLeaves = defineShape({
  name: 'seed-leaves',
  about: 'A pair of unfolding seed leaves with curved midribs and contrasting lower faces.',
  params: { open: 1, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.24 + vec2(0.0, 0.42);
  float side = sign(q.x);
  float a = 0.34 + p_open * (0.77 + side * p_tilt);
  vec2 axis = vec2(sin(a), cos(a));
  q.x = abs(q.x);
  float s = dot(q, axis) * (1.05 + 0.08 * side);
  float arch = s * (1.0 - s);
  float y = dot(q, vec2(-axis.y, axis.x)) - 0.42 * arch;
  float w = (0.70 + 0.32 * p_open) * arch * (0.72 + 0.53 * s);
  float d = max(abs(y) - w, max(-s, s - 1.0));
  vec3 blade = mix(c1, c0, smoothstep(-0.04, 0.03, y) * 0.72 + 0.23);
  float rib = (1.0 - smoothstep(0.009, 0.034, abs(y))) * (1.0 - smoothstep(0.38, 0.91, s));
  blade = mix(blade, c2, 0.75 * rib + 0.24 * smoothstep(0.46, 0.94, s));
  return vec4(inked(blade, d * 1.45), fillw(d, 0.15));
}`,
});
