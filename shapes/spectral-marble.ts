import { defineShape } from '../core/define.ts';

/** A glass ball with a reflected crescent, a pin light and a moving window reflection. */
export const spectralMarble = defineShape({
  name: 'spectral-marble',
  about: 'A polished sphere with a bright rim and a curved reflection that slides across the glass.',
  params: { roll: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.72;
  float r = length(q);
  float d = (r - 1.0) * 0.72;
  float z = sqrt(max(0.0, 1.0 - dot(q, q)));
  float key = clamp(dot(vec3(q, z), vec3(-0.44, 0.68, 0.58)), 0.0, 1.0);
  float lightness = 0.14 + 0.86 * key;
  if (EDGE < 0.2) lightness = floor(lightness * 3.0 + 0.5) / 3.0;
  vec3 glass = mix(c1, c0, lightness);
  float bounce = fillw(length(q - vec2(0.04, 0.16)) - 0.96, 0.18);
  glass = mix(glass, c0, (1.0 - bounce) * 0.82);
  float rim = smoothstep(0.81, 0.98, r);
  glass = mix(glass, c2, rim * 0.65);
  vec2 g = q - vec2(-0.31 + p_roll, 0.42);
  float windowLight = fillw(length(vec2(g.x + g.y * 0.48, g.y * 1.55)) - 0.27, 0.23);
  float pin = fillw(length(g - vec2(0.36, -0.08)) - 0.085, 0.09);
  glass = mix(glass, c2, max(windowLight, pin));
  float aura = EDGE * 0.46 * halo(max(0.0, d), 0.12) * (1.0 - smoothstep(0.12, 0.26, d));
  return vec4(inked(glass, d), max(fillw(d, 0.32), aura));
}`,
});
