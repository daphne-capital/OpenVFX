import { defineShape } from '../core/define.ts';

// The waterline cuts into the underside of a frosted globe. Its collar stays
// visible before the light comes on, and can be replaced by a game's own prop.
export const poolFloat = defineShape({
  name: 'pool-float-collar',
  about: 'A shaded buoy with a raised lip riding just above the waterline.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float shell = max(length(uv - vec2(0.0, 0.07)) - 0.81, -uv.y - 0.36 + 0.16 * uv.x * uv.x);
  float foot = length(vec2(uv.x, (uv.y + 0.26) * 3.7)) - 0.91;
  float d = min(shell, foot * 0.36);
  vec3 col = mix(c0, c1, 0.38 * smoothstep(-0.2, 0.86, uv.y));
  float lip = abs(uv.y + 0.29 - 0.15 * uv.x * uv.x) - 0.051;
  col = mix(col, c2, fillw(lip, 0.09));
  float shine = length((uv - vec2(-0.4, 0.54)) * vec2(0.7, 1.2)) - 0.092;
  col = mix(col, c1, fillw(shine, 0.1));
  return vec4(inked(col, d), fillw(d, 0.34));
}`,
});

export const poolDiffuser = defineShape({
  name: 'pool-diffuser',
  about: 'A glowing frosted dome and its halo, with a fan of rays in flat artwork.',
  params: { power: 1, spread: 1, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 3.4;
  float cap = length(q - vec2(0.0, 0.07)) - 0.75;
  float d = max(cap, -q.y - 0.2 + 0.15 * q.x * q.x);
  float source = length(q - vec2(-0.09, 0.23));
  float lit = smoothstep(0.0, 0.98, p_power);
  vec3 col = mix(c0, c1, smoothstep(0.04, 0.8, source));
  float hot = 1.0 - smoothstep(0.15 * lit, 0.56 * lit + 0.02, source);
  col = mix(col, c2, hot * lit);
  float lens = fillw(d / 3.4, 0.11);
  float r = length(q) / p_spread;
  float aura = pow(max(0.0, 1.0 - r / 2.74), 2.0) * 0.88;
  if (p_flat > 0.5) {
    float angle = atan(q.y, q.x + 0.00001);
    float ray = max(abs(sin(angle * 4.0)) * r * 0.25 - 0.077, abs(r - 1.24) - 0.22);
    aura = fillw(max(ray, -q.y - 0.09) / 3.4, 0.04);
  }
  return vec4(mix(c1, col, lens), max(lens, aura));
}`,
});

// Both the rings and the broken column of light are measured from the same
// contact point. The reflection lengthens as the bulb comes up to power.
export const poolWake = defineShape({
  name: 'pool-light-wake',
  about: 'Two crescent ripples framing a wavering column of reflected light.',
  params: { phase: 0, reach: 2, reflection: 2, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(3.5, 2.15) - vec2(0.0, 1.15);
  vec2 arc = q / vec2(p_reach, p_reach * 0.32);
  float r = length(arc);
  float weight = 0.108 * p_reach / 3.5;
  float crest = stroke((r - 0.86) * p_reach / 3.5, weight);
  float echo = PIXEL > 0.0 ? 0.0 : stroke((r - 0.62) * p_reach / 3.5, 0.68 * weight);
  float side = abs(arc.x);
  float gap = smoothstep(0.16, 0.46, side + 0.29 * arc.y);
  float arcs = max(crest * gap, echo * smoothstep(0.32, 0.57, side - 0.12 * arc.y));
  vec3 water = mix(c0, c1, clamp(0.5 + 0.5 * arc.y, 0.0, 1.0));
  float depth = clamp(-q.y / max(0.01, p_reflection * p_power), 0.0, 1.0);
  float y = depth * 6.0 + 0.15 * sin(q.x * 3.7 + p_phase + depth * 11.0);
  float row = floor(y);
  float offset = sin(row * 7.8 + p_phase) * (0.06 + depth * 0.17);
  float span = (0.75 - 0.51 * depth) * (0.83 + 0.17 * cos(row * 4.3 - p_phase));
  float x = (q.x / 1.22 - offset) / span;
  float dy = (fract(y) - 0.5) / (0.35 - 0.19 * depth);
  float d = (length(vec2(x, dy)) - 1.0) * 0.025;
  float cut = max(q.y + 0.02, -q.y - p_reflection * p_power) / 2.15;
  float shine = fillw(max(d, cut), 0.026) * p_power;
  vec3 col = mix(c2, c1, smoothstep(0.08, 0.96, depth));
  col = mix(col, c0, 0.7 * (1.0 - smoothstep(0.0, 0.6, abs(x) + depth)));
  return vec4(mix(water, col, shine), max(arcs, shine));
}`,
});
