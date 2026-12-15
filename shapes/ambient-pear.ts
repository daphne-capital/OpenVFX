import { defineShape } from '../core/define.ts';

/**
 * A ripening fruit seen from the side, shaped like a pear: a round body under a narrower neck. Its skin is `c0`, a
 * bruise spreading from one soft spot is `c1` and the speckles and the sheen are `c2`. The outline sags and puckers as
 * `wrinkle` grows, and fine creases cross the skin, deepest over the bruise.
 */
export const ambientPear = defineShape({
  name: 'ambient-pear',
  about: 'A pear-shaped fruit with a brown bruise spreading from one soft spot and a skin that puckers into loose wrinkles.',
  params: { spread: 0.5, wrinkle: 0.5, sag: 0.3, folds: 7, spot: 0.35 },
  glsl: `float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec4 shape(vec2 uv) {
  // The whole fruit slumps as it softens: lower, wider and leaning a little.
  vec2 q = uv;
  q.y += 0.12 * p_sag;
  q.x -= 0.1 * p_sag * (q.y + 0.2);
  q.x /= 1.0 + 0.22 * p_sag;
  q.y /= 1.0 - 0.18 * p_sag;
  float ang = atan(q.y + 0.1, q.x);
  // Loose skin: the outline puckers in and out, more as it dries.
  float pucker = (vnoise(vec2(ang * 2.2 + PLAY * 9.0, 1.7)) - 0.5) * 0.09 + sin(ang * 6.0 + PLAY * 20.0) * 0.012;
  float body = length(q - vec2(0.0, -0.3)) - 0.56;
  float neck = length((q - vec2(0.04, 0.38)) * vec2(1.0, 0.85)) - 0.29;
  float d = smin(body, neck, 0.34) + pucker * p_wrinkle;
  // The soft spot and the bruise round it. Its edge is ragged, and it reaches out as \`spread\` grows.
  vec2 sp = vec2(p_spot * 0.8, -0.38);
  float dist = length((q - sp) * vec2(1.0, 1.1));
  float rag = (vnoise(q * 4.0 + PLAY * 13.0) - 0.5) * 0.22;
  float reach = 0.05 + p_spread * 1.05;
  float b = 1.0 - smoothstep(reach - 0.08, reach + 0.04, dist + rag);
  // Creases across the skin, wandering, deepest over the bruise.
  float warp = (vnoise(q * 3.0 + PLAY * 7.0) - 0.5) * 0.9;
  float lines = abs(fract((q.y * 0.55 + q.x * 0.25 + warp) * p_folds * 0.5) - 0.5);
  float crease = (1.0 - smoothstep(0.0, max(0.11, PIXEL * 1.5), lines)) * p_wrinkle * (0.35 + 0.65 * b);
  crease *= step(d, -0.06);
  // Sheen on the lit side, and a few pale speckles of sugar in the skin.
  float sheen = (1.0 - smoothstep(0.0, 0.4, length((q - vec2(-0.24, -0.1)) * vec2(1.2, 0.8)))) * (1.0 - b) * (1.0 - 0.5 * p_wrinkle);
  vec2 cell = floor(q * 9.0);
  vec2 f = fract(q * 9.0) - 0.5;
  float speck = step(0.55, hash21(cell + floor(PLAY * 50.0))) * (1.0 - smoothstep(0.14, 0.26, length(f))) * (1.0 - b);
  vec3 col = mix(c0, c1, b);
  col = mix(col, mix(c1, c2, 0.15 + 0.6 * b), crease * 0.85);
  col = mix(col, c2, speck * 0.9);
  col = mix(col, mix(c2, c0, 0.2), sheen * 0.85);
  return vec4(inked(col, d), fill(d));
}`,
});
