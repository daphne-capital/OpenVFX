import { defineShape } from '../core/define.ts';

// A crimped strain relief, latch and two exposed contacts, facing right.
export const cableFerrule = defineShape({
  name: 'cable-ferrule',
  about: 'A keyed cable plug with ribbed insulation and two contact blades.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, abs(uv.y));
  float boot = max(abs(q.x + 0.61) - 0.32, q.y - 0.29 - 0.21 * (q.x + 0.9));
  float shell = max(max(abs(q.x - 0.01) - 0.43, q.y - 0.51), abs(q.x - 0.01) + q.y - 0.83);
  float latch = max(abs(uv.x - 0.08) - 0.2, abs(uv.y - 0.53) - 0.1);
  float pins = max(abs(q.x - 0.64) - 0.28, abs(q.y - 0.21) - 0.1);
  float d = min(min(boot, shell), min(latch, pins));
  float ribs = step(0.0, cos(32.0 * (q.x + 0.53)));
  vec3 col = mix(c1, c0, 0.65 * ribs);
  if (shell < 0.0) {
    col = mix(c0, c1, smoothstep(0.10, 0.48, -uv.y));
    if (abs(uv.x - 0.27) < 0.065 || abs(uv.y - 0.22) < 0.06) col = c2;
  } else if (pins < 0.0 || latch < 0.0) col = c2;
  return vec4(inked(col, d), fillw(d, 0.25));
}`,
});

export const cableSight = defineShape({
  name: 'cable-sight',
  about: 'Four quarter arcs and radial registration ticks around a hollow diamond.',
  params: { gap: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float along = max(a.x, a.y), across = min(a.x, a.y);
  float arcs = max(abs(length(uv) - 0.68) - 0.085, p_gap - across);
  float ticks = max(abs(along - 0.7) - 0.24, across - 0.061);
  float key = abs(a.x + a.y - 0.27) * 0.7071 - 0.069;
  float d = min(min(arcs, ticks), key);
  vec3 col = arcs < ticks ? c0 : c1;
  if (key < min(arcs, ticks)) col = c2;
  return vec4(inked(col, d * 2.3), fillw(d, 0.2));
}`,
});
