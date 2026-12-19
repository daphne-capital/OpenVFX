import { defineShape } from '../core/define.ts';

/** A swept horn with a fluted leading face and growth rings just above the root. */
export const dorsalHorn = defineShape({
  name: 'dorsal-horn',
  about: 'A curved, ridged spine tapering to a backward hook.',
  params: { rake: 0.5, rise: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = (uv.y + 0.68) / (1.5 * max(0.001, p_rise));
  float t = clamp(h, 0.0, 1.0);
  float axis = -0.16 + p_rake * t * t;
  float halfSpan = 0.69 * (1.0 - t) * (1.0 - 0.23 * t);
  float x = uv.x - axis;
  float base = -h * 1.5 - 0.18 + 0.34 * x * x;
  float d = max(0.004 - p_rise, max(base, max(abs(x) - halfSpan, (h - 1.0) * 1.5)));
  float rib = x + 0.29 * halfSpan;
  float ring = t + 0.14 * abs(rib) + 0.05 * x;
  float cut = 1.0 - smoothstep(0.012, 0.026, abs(ring - 0.24));
  vec3 face = mix(c1, c0, 0.19 + 0.53 * t);
  face = mix(face, c0, 1.0 - smoothstep(-0.025, 0.025, rib));
  face = mix(face, c2, 0.82 * (1.0 - smoothstep(0.014, 0.058, abs(rib))) + 0.17 * t);
  face = mix(face, c1, max(cut * 0.7, 1.0 - smoothstep(0.01, 0.14, ring)));
  return vec4(inked(face, d), fill(d));
}`,
});
