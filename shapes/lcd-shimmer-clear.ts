import { defineShape } from '../core/define.ts';

export const lcdMatrix = defineShape({
  name: 'lcd-shimmer-matrix',
  about: 'Fixed triplets of display electrodes with rippling polarisation and a travelling recovery edge.',
  params: { rows: 32, gap: 0.15, bands: 3, tilt: 0.32, phase: 0, travel: 0, front: 0, softness: 0.15, layer: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // A stepped display needs three samples for the filters and one for the gutter.
  float pitch = 2.0 / p_rows;
  if (PIXEL > 0.0) {
    pitch = PIXEL * max(4.0, floor(pitch / PIXEL + 0.5));
  }
  vec2 resolution = vec2(ASPECT, 1.0) * (2.0 / pitch);
  vec2 grid = (uv * 0.5 + 0.5) * resolution + vec2(0.5 * p_gap);
  vec2 cell = floor(grid);
  vec2 centre = (cell + 0.5) / resolution;
  vec2 local = fract(grid) - 0.5;
  float edge = max(abs(local.x), abs(local.y)) - 0.5 * (1.0 - p_gap);
  float aperture = fillw(edge * pitch, pitch * 0.38);
  float lane = (local.x + 0.5) * 3.0;
  float strip = fillw((abs(fract(lane) - 0.5) - 0.43) * pitch / 3.0, pitch * 0.12);
  vec3 dye = lane < 1.0 ? c0 : (lane < 2.0 ? c1 : c2);
  float wave = sin(5.4 * centre.y + p_phase + 1.9 * centre.x);
  float path = centre.x + p_tilt * (centre.y - 0.5) + 0.055 * wave;
  float delta = path - p_front;
  float remains = smoothstep(-p_softness, p_softness, delta);
  float crest = 0.5 + 0.5 * cos(6.2831853 * (path * p_bands - p_travel) + p_phase + 0.7 * wave);
  float ripple = crest * crest;
  float light = aperture * (0.34 + 0.66 * strip);
  if (p_layer < 0.5) {
    float persistence = smoothstep(-0.55 - p_softness, p_softness, delta);
    return vec4(dye, light * mix(persistence, remains, 0.52) * (0.58 + 0.42 * ripple));
  }
  if (p_layer < 1.5) {
    vec3 sheen = mix(c1, c0, crest);
    return vec4(mix(sheen, c2, ripple * ripple), remains * ripple * (0.25 + 0.75 * light));
  }
  float wake = halo(abs(delta), p_softness * 0.62);
  float flick = hash21(mod(cell, 97.0) + p_phase);
  vec3 spark = mix(mix(c1, c0, 0.65), c2, flick * flick);
  return vec4(spark, wake * light * (0.25 + 0.75 * flick));
}`,
});
