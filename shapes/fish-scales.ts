import { defineShape } from '../core/define.ts';

export const fishScale = defineShape({
  name: 'fish-scale',
  about: 'Scalloped plate with concentric growth bands and a moving pearlescent reflection.',
  params: { shine: 0, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y + 0.08);
  float radius = length(q);
  float d = max(radius - 0.81, -q.x - 0.48 + 0.48 * q.y * q.y);
  float facing = clamp(0.42 + 0.55 * q.x - 0.44 * q.y, 0.0, 1.0);
  float bands = cos(29.0 * radius) * smoothstep(0.1, 0.5, radius);
  float rim = smoothstep(0.58, 0.71, radius);
  float beam = 1.0 - smoothstep(0.0, 0.36, abs(q.y + 0.54 * q.x - p_lean));
  vec3 enamel = mix(c1, c0, clamp(facing + 0.11 * bands, 0.0, 1.0));
  vec3 sheen = mix(enamel, c2, min(1.0, 0.54 * rim + p_shine * (0.25 + 0.7 * beam)));
  sheen = mix(sheen, c1, 0.8 * smoothstep(0.72, 0.8, radius));
  return vec4(inked(sheen, d), fill(d * 2.4));
}`,
});

export const scaleGlint = defineShape({
  name: 'scale-glint',
  about: 'A small cross of light reflected off a curved edge.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float d = (q.x + q.y + 7.0 * q.x * q.y - 0.72) * 0.48;
  float a = max(fill(d), EDGE * halo(length(q), 0.64));
  return vec4(c0, a * (1.0 - smoothstep(0.66, 0.87, length(q))));
}`,
});
