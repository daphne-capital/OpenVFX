import { defineShape } from '../core/define.ts';

/** Three clay folds press together, with a shallow lip left where they meet. */
export const mudKnot = defineShape({
  name: 'mud-knot',
  about: 'A wet, lopsided mound with two shoulders and a rolling top fold.',
  params: { phase: 0, swell: 1, rough: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float seed = p_phase;
  float grain = vnoise(q * 7.0 + vec2(seed, 2.0 * seed));
  q.y += (grain - 0.5) * p_rough;
  q.x += 0.045 * sin(q.y * 5.0 + seed);
  vec2 a = (q - vec2(-0.06 + 0.09 * sin(seed), -0.15 + 0.32 * p_swell)) * vec2(1.14, 0.96);
  vec2 b = (q - vec2(-0.42, -0.23)) * vec2(0.94, 1.27);
  vec2 c = (q - vec2(0.37, -0.19 + 0.08 * cos(seed))) * vec2(0.87, 1.18);
  float top = length(a) - 0.57;
  float left = length(b) - 0.37;
  float right = length(c) - 0.41;
  float foot = min(left, right);
  float joint = max(0.18 - abs(foot - top), 0.0) / 0.18;
  float d = min(foot, top) - 0.045 * joint * joint;
  vec2 n = mix(left < right ? b : c, a, smoothstep(-0.09, 0.09, foot - top));
  float key = dot(n, vec2(-0.59, 0.81)) + 0.33 * q.y + 0.12 * grain;
  float shade = smoothstep(-0.27, 0.24, key);
  vec3 clay = mix(c1, c0, shade);
  float seam = (1.0 - smoothstep(0.0, 0.08, abs(top - foot))) * smoothstep(-0.32, -0.07, foot);
  clay = mix(clay, c1, 0.68 * seam);
  float sheen = fillw(abs(d + 0.135) - 0.036, 0.056) * smoothstep(0.23, 0.42, key);
  float fleck = fillw(length((a - vec2(-0.28, 0.13)) * vec2(1.4, 1.0)) - 0.045, 0.05);
  return vec4(inked(mix(clay, c2, max(sheen, fleck)), d), fillw(d, 0.22));
}`,
});
