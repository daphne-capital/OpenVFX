// Shapes for a sunlit plastered wall: the wall washed in bands, and the shadow its eaves cast over the top of it.
import { defineShape } from '../core/define.ts';

/**
 * A plastered wall seen head on, washed one band at a time from its base upward. The quad is a little larger than the
 * wall so its soft edge has room: the wall fills 0.96 of it. `front` is how many bands the sunrise has reached: a
 * band flares from the pale night tone to a bright ochre, then settles into a deeper tone as the shadow leaves it.
 */
export const ochreWall = defineShape({
  name: 'ochre-wall',
  about: 'A plastered wall washed in bands from the base up. c0 is the flare of a band (and some of the light that stays), c1 its settled deep tone, c2 its warm lit tone. front counts the bands reached.',
  params: { front: 0, bands: 6, depth: 0.6, flare: 1, shear: 0.2, keep: 1, grain: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float X = 0.96;
  vec2 q = uv / X;
  float h = (q.y + 1.0) * 0.5;
  float d = max(max(abs(uv.x) - X, abs(uv.y) - X), (h - p_keep) * 2.0 * X);
  // The light comes in at an angle: the bands lean with it, so each one is lit a little before its far end.
  float b = (h + p_shear * q.x * 0.25) * p_bands;
  float k = clamp(floor(b), 0.0, p_bands - 1.0);
  float f = clamp(b - k, 0.0, 1.0);
  float a = p_front - k - 0.18 * f;
  float warm = smoothstep(0.0, 0.35, a);
  float peak = warm * (1.0 - smoothstep(0.35, 0.95, a));
  float settle = smoothstep(0.55, 1.6, a);
  // The light still catches the upper bands: they keep some of the flare colour once settled.
  float catch = 0.2 + 0.3 * k / max(p_bands - 1.0, 1.0);
  vec3 night = c1 * 0.4;
  // The base was lit first and has settled deepest: each band up the wall keeps a little more of the lit tone.
  float lower = 1.0 - 0.65 * k / max(p_bands - 1.0, 1.0);
  vec3 day = mix(mix(c2, c0, catch), c1, settle * p_depth * lower);
  vec3 col = mix(night, day, warm);
  col = mix(col, c0, clamp(peak * p_flare, 0.0, 1.0));
  float grain = vnoise(vec2(q.x * 5.0, q.y * 7.0) + PLAY * 9.0);
  col *= 1.0 - p_grain + 2.0 * p_grain * grain;
  float seam = 1.0 - smoothstep(0.0, 0.05, f);
  col = mix(col, c1 * 0.35, seam * 0.3 * step(0.5, k));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * The shadow of the eaves: a dark overhang along the top of the wall, and below it a shadow that reaches down by
 * `len` of the wall's height and leans with the sun. `keep` is the same as the wall's.
 */
export const eaveShadow = defineShape({
  name: 'eave-shadow',
  about: 'The overhang along the top of a wall and the shadow it casts down the wall, in c0. len is how far down it reaches, as a share of the height.',
  params: { len: 0.3, strip: 0.07, shear: 0.2, keep: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float X = 0.96;
  vec2 q = uv / X;
  float h = (q.y + 1.0) * 0.5;
  float d = max(max(abs(uv.x) - X, abs(uv.y) - X), (h - p_keep) * 2.0 * X);
  float sh = h + p_shear * q.x * 0.25;
  float top = p_keep;
  float under = top - sh;
  float band = 1.0 - smoothstep(p_len - 0.05, p_len + 0.02, under);
  float strip = 1.0 - smoothstep(p_strip - 0.01, p_strip + 0.01, under);
  float soft = EDGE > 0.2 ? 0.62 : 0.9;
  float a = max(strip, band * soft * (1.0 - 0.45 * under / max(p_len, 0.02)));
  return vec4(c0, fill(d) * clamp(a, 0.0, 1.0) * step(0.001, p_len + p_strip));
}`,
});
