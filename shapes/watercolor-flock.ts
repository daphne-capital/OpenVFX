import { defineShape } from '../core/define.ts';

export const wetSky = defineShape({
  name: 'wet-sky',
  about: 'Overlapping washes with pigment drying along the wet edges and tooth showing through the paper.',
  params: { spread: 1, tooth: 1, soak: 0, pool: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.0, 0.13 * uv.x);
  vec2 paper = q * vec2(3.2, 4.8) + vec2(PLAY * 13.0, PLAY * 5.0);
  float fibre = hash21(mod(floor(uv * 179.0), 63.0)) - 0.5;
  float wet = fbm(paper + p_soak * 0.3) - 0.5;
  float bloom = fbm(paper * 2.12 + wet + 5.0) - 0.5;
  float ridges = vnoise(uv * 55.0 + PLAY * 4.0) - 0.5;
  float bleed = p_tooth * (0.32 * wet + 0.16 * bloom + 0.048 * ridges + 0.018 * fibre);
  vec2 page = vec2(q.x, q.y / p_spread);
  float d = length(page * vec2(0.96, 1.24)) - 0.77 + bleed;
  d = max(d, max(abs(uv.x), abs(uv.y)) - 0.96);
  // Two strokes bleed towards one another, leaving a light channel through the middle.
  float top = page.y - 0.21 + 0.31 * page.x + bleed * 1.65 + 0.2 * bloom;
  float base = -page.y - 0.16 - 0.17 * page.x - bleed + 0.19 * wet;
  float stain = smoothstep(-0.24, 0.36, top + 0.24 * wet);
  float bank = smoothstep(-0.23, 0.34, base + 0.34 * bloom);
  float tide = min(abs(top), abs(base));
  // Uneven backruns form where fresh water pushes through a drying stroke.
  float run = length((page + vec2(0.36, 0.44)) * vec2(0.64, 1.36)) - 0.36 + bleed * 0.8;
  float wick = smoothstep(-0.14, 0.16, bloom - wet * 0.45);
  float pigment = halo(tide, 0.032) + 0.6 * halo(abs(d + 0.05), 0.026)
    + wick * (halo(abs(run), 0.021) + 0.6 * halo(abs(run - 0.048), 0.009));
  vec3 paint = mix(c0, c1, clamp(0.34 + 0.68 * stain + 0.54 * wet, 0.0, 1.0));
  paint = mix(paint, c2, clamp(0.13 + 0.78 * bank + 0.42 * bloom, 0.0, 1.0));
  float dilution = clamp(0.48 - 0.36 * (bank + stain) + 0.52 * wet + 0.22 * bloom, 0.0, 0.68);
  vec3 paperLight = vec3(max(paint.r, max(paint.g, paint.b)));
  paint = mix(paint, paperLight, dilution);
  paint *= clamp(0.97 + p_tooth * (0.07 * fibre + 0.085 * ridges) - p_pool * (0.17 * pigment + 0.23 * bank + 0.18 * stain), 0.28, 1.0);
  float cover = fillw(d, 0.38);
  if (EDGE > 0.2) cover *= 0.97 - 0.54 * smoothstep(-0.17, 0.01, d) + 0.035 * fibre;
  return vec4(inked(paint, d * 6.0), cover);
}`,
});

export const inkSwift = defineShape({
  name: 'ink-swift',
  about: 'A banking swift seen from below, with swept primaries, a pointed bill and split tail.',
  params: { lift: 0.5, bank: 0, shade: 0.06 },
  glsl: `float quill(vec2 pt, vec2 a, vec2 b, float root, float tip) {
  vec2 line = b - a;
  float t = clamp(dot(pt - a, line) / dot(line, line), 0.0, 1.0);
  return length(pt - a - t * line) - mix(root, tip, t);
}
vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float t = clamp(x / 0.92, 0.0, 1.0);
  float bend = 4.0 * t * (1.0 - t);
  float reach = p_lift * 0.57 + p_bank * sign(uv.x);
  float arch = 0.04 + reach * t + bend * (0.21 - 0.12 * reach) - 0.12 * t * t;
  float width = (1.0 - t) * (0.095 + 0.13 * bend);
  float wing = max(abs(uv.y - arch) - width, x - 0.92);
  vec2 pt = vec2(uv.x - 0.28 * uv.y, uv.y);
  float chest = length(pt * vec2(1.0, 0.43)) - 0.115;
  float head = length(pt - vec2(0.025, 0.2)) - 0.083;
  float bill = quill(pt, vec2(0.04, 0.23), vec2(0.16, 0.28), 0.04, 0.002);
  float tail = quill(vec2(abs(pt.x), pt.y), vec2(0.02,-0.14), vec2(0.155,-0.45), 0.073, 0.006);
  float d = min(min(wing, tail), min(chest, min(head, bill)));
  return vec4(inked(c0 * p_shade, d * 2.2), fillw(d, 0.18));
}`,
});
