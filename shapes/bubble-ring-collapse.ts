import { defineShape } from '../core/define.ts';

/** Open film with a thick lower lip and two reflections from the same light source. */
export const pearlFilm = defineShape({
  name: 'pearl-film',
  about: 'A hollow soap bubble with a curved window reflection and a tinted lower edge.',
  params: { rim: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  uv *= 1.24;
  float r = length(uv);
  float low = smoothstep(-0.52, 0.62, uv.x * 0.46 - uv.y);
  float width = max(PIXEL, p_rim * (1.12 + low * 0.62));
  float d = abs(r - (0.88 - width * 0.5)) - width * 0.5;
  float rim = fillw(d, 0.32);
  float arc = max(abs(r - 0.52) - 0.11, 0.39 - dot(uv, vec2(-0.64, 0.768)));
  float dotD = length(uv - vec2(0.15, 0.49)) - 0.092;
  float gleam = fillw(min(arc, dotD), 0.14);
  float lower = fillw(max(abs(r - 0.65) - 0.055, 0.54 - dot(uv, vec2(0.6, -0.8))), 0.17);
  vec3 edge = mix(c0, c1, low);
  vec3 rgb = inked(edge, d * 1.8);
  rgb = mix(rgb, c0, lower);
  rgb = mix(rgb, c2, gleam);
  float film = EDGE * (0.09 + 0.3 * r * r) * fillw(r - 0.78, 0.25);
  float shine = EDGE * 0.34 * halo(abs(r - 0.74), 0.21);
  return vec4(rgb, max(max(rim, gleam), max(lower, max(film, shine))));
}`,
});

export const pearlGlint = defineShape({
  name: 'pearl-glint',
  about: 'Four curved rays meeting in a hot diamond.',
  params: { waist: 0.35 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.22, 1.0);
  float d = q.x + q.y + q.x * q.y / p_waist * 5.0 - 0.9;
  vec3 rgb = mix(c0, c1, smoothstep(0.06, 0.55, length(q)));
  return vec4(inked(rgb, d), max(fill(d), EDGE * 0.6 * halo(length(q), 0.74)));
}`,
});
