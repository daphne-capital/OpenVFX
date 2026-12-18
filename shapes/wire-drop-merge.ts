import { defineShape } from '../core/define.ts';

// Each lobe is measured in its own radii. A soft union makes the capillary neck,
// and the same blend carries the reflections onto the single surviving surface.
export const hangingPair = defineShape({
  name: 'wire-drop-merge',
  about: 'Two pendant water lenses drawn together by surface tension.',
  params: { gap: 1, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.24 + p_gap, 1.24);
  float pinch = 1.0 + 0.48 * smoothstep(-0.25, 1.05, q.y);
  vec2 a = vec2((q.x + p_gap) * pinch, q.y);
  vec2 b = vec2((q.x - p_gap) * pinch, q.y);
  float da = length(a) - 1.0;
  float db = length(b) - 1.0;
  float h = clamp(0.5 + (db - da) / 0.76, 0.0, 1.0);
  float d = mix(db, da, h) - 0.38 * h * (1.0 - h);
  vec2 n = mix(b, a, h);
  float deep = smoothstep(-0.44, 0.42, n.y - 0.15 * n.x);
  vec3 body = mix(c0, c1, 0.12 + 0.82 * deep);
  float band = n.y + 0.25 - 0.25 * n.x * n.x;
  body = mix(body, c1, 0.6 * (1.0 - smoothstep(0.035, 0.14, abs(band))));
  float caustic = smoothstep(0.52, 0.87, -n.y + 0.23 * n.x);
  body = mix(body, c2, caustic * 0.86);
  body = mix(body, c1, smoothstep(-0.16, -0.045, d));
  float rim = smoothstep(-0.07, -0.015, d);
  body = mix(body, c0, rim);
  vec2 lens = vec2(n.x + 0.34 + 0.38 * (n.y - 0.42), n.y - 0.42);
  float glint = length(lens * vec2(1.55, 0.85)) - 0.23 * p_shine;
  float fleck = length(n - vec2(-0.56, 0.025)) - 0.078 * p_shine;
  body = mix(body, c2, fillw(min(glint, fleck), 0.18));
  return vec4(inked(body, d), fillw(d, 0.46));
}`,
});
