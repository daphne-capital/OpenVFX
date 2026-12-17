import { defineShape } from '../core/define.ts';

export const twistWrap = defineShape({
  name: 'candy-twist-wrap',
  about: 'A striped bonbon inside a glossy sleeve with a pinched fan of foil at each end.',
  params: { stripes: 3, flare: 0.32, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  vec2 b = q - vec2(0.18, 0.065);
  float sweet = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0) - 0.31;
  float fan = clamp((q.x - 0.46) / 0.46, 0.0, 1.0);
  float h = mix(0.083, p_flare, fan);
  float pleat = uv.y / h;
  float teeth = abs(fract(pleat * 2.0 + 0.5) - 0.5);
  float endFold = max(max(q.x - 0.94 + 0.105 * teeth, 0.39 - q.x), q.y - h);
  float d = min(sweet, endFold);
  float fold = cos(pleat * 9.42 + sign(uv.x) * 0.7);
  vec3 foil = mix(c1, c0, smoothstep(-0.8, 0.65, fold));
  foil = mix(foil, c2, smoothstep(0.7, 1.0, fold) * fan);
  foil *= 0.62 + 0.38 * smoothstep(0.0, 0.45, fan);
  // Bow the stripes over the front, where the cellophane rounds the sweet.
  float stripe = fract((uv.x - 0.37 * uv.y + uv.x * uv.y * uv.y * 1.4) * p_stripes + 0.5);
  vec3 paint = mix(c0, c1, smoothstep(0.27, 0.32, stripe));
  paint = mix(paint, c2, smoothstep(0.66, 0.71, stripe));
  paint *= 0.62 + 0.38 * smoothstep(-0.36, 0.06, uv.y);
  float rim = smoothstep(-0.1, -0.035, sweet);
  paint *= 1.0 - rim * 0.25;
  float gleam = abs(uv.y - 0.217 + 0.56 * uv.x * uv.x);
  float gloss = (1.0 - smoothstep(0.022, 0.045, gleam)) * (1.0 - smoothstep(0.22, 0.34, q.x));
  float sweep = 1.0 - smoothstep(0.01, 0.105, abs(uv.x - 0.38 * uv.y - p_shine));
  paint = mix(paint, c2, max(0.8 * gloss, 0.58 * sweep));
  vec3 rgb = mix(foil, paint, fillw(sweet, 0.15));
  return vec4(inked(rgb, d), fillw(d, 0.25));
}`,
});

export const sugarStar = defineShape({
  name: 'candy-sugar-star',
  about: 'A four-point star with a hot centre and a prismatic fringe on the tips.',
  params: { prism: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.18, 1.0);
  float d = q.x + q.y + 4.4 * q.x * q.y - 0.94;
  float wave = fract(p_phase + uv.x * 0.33 + uv.y * 0.23) * 3.0;
  vec3 tint = mix(c0, c0.gbr, clamp(wave, 0.0, 1.0));
  tint = mix(tint, c0.brg, clamp(wave - 1.0, 0.0, 1.0));
  tint = mix(tint, c0, clamp(wave - 2.0, 0.0, 1.0));
  vec3 edge = mix(mix(c0, c1, smoothstep(-0.5, 0.5, uv.x)), tint, p_prism);
  vec3 rgb = mix(edge, c2, 1.0 - smoothstep(0.08, 0.38, length(q)));
  return vec4(inked(rgb, d), max(fill(d), EDGE * 0.42 * halo(length(q), 0.8)));
}`,
});
