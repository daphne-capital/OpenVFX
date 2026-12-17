import { defineShape } from '../core/define.ts';

/** A slotted telescopic conductor. Work in the local frame of its centreline. */
export const aerialRod = defineShape({
  name: 'aerial-rod',
  about: 'Stepped aerial with milled notches, a reflective edge and recessed joints.',
  params: { tilt: 0.35, halfSpan: 0.8, gauge: 0.06, slots: 6, depth: 0.4, live: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 axis = vec2(sin(p_tilt), cos(p_tilt));
  float y = dot(uv, axis);
  float x = dot(uv, vec2(axis.y, -axis.x));
  float along = clamp(0.5 + 0.5 * y / p_halfSpan, 0.0, 1.0);
  float cell = abs(fract(along * p_slots) - 0.5);
  float g = p_gauge * p_live;
  float taper = 1.0 - 0.14 * floor(min(along, 0.999) * 3.0);
  float slot = 1.0 - smoothstep(0.08, 0.19, cell);
  float w = g * taper * (1.0 - p_depth * slot);
  float d = max(abs(x) - w, abs(y) - p_halfSpan);
  float facet = x / max(g * taper, 0.0001);
  vec3 paint = mix(c1, c0, 0.23 + 0.66 * (1.0 - smoothstep(-0.35, 0.25, facet)));
  paint = mix(paint, c2, 0.82 * (1.0 - smoothstep(0.07, 0.24, abs(facet + 0.48))));
  paint = mix(paint, mix(c1, c0, 0.68), slot * 0.85);
  float collar = abs(fract(along * 3.0 + 0.5) - 0.5) * p_halfSpan * 0.66667;
  float joint = max(abs(x) - 1.18 * g * taper, max(collar, abs(y) - p_halfSpan) - g * 0.36);
  paint = mix(paint, mix(c1, c2, step(0.0, x)), 1.0 - smoothstep(0.0, 0.005, joint));
  d = min(d, joint);
  return vec4(inked(paint, 4.0 * d), fillw(d, p_gauge));
}`,
});
