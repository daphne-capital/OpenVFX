import { defineShape } from '../core/define.ts';

export const patchwork = defineShape({
  name: 'silver-patchwork',
  about: 'A flexible sheet of staggered, stitched metal patches with a travelling reflection.',
  params: { curl: 0.1, phase: 0, sheen: 0, panels: 3, neutral: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // Unroll the trailing edge before laying out the seams. The nose stays in contact.
  float lift = p_curl * smoothstep(-0.18, 0.86, -uv.x);
  vec2 q = uv;
  q.y -= lift * (1.0 + 0.62 * sin(p_phase + 6.0 * uv.x)) + 0.045 * uv.x;
  q.x -= 0.24 * q.y;
  q.y /= 1.0 - 0.10 * q.x;
  vec2 edge = abs(q) - vec2(0.755, 0.452);
  float d = length(max(edge, vec2(0.0))) + min(max(edge.x, edge.y), 0.0) - 0.035;
  vec2 st = clamp(q / vec2(1.58, 0.974) + 0.5, 0.0, 0.999);
  float row = floor(st.y * 3.0);
  float across = p_panels + mod(row, 2.0);
  vec2 grid = st * vec2(across, 3.0);
  vec2 cell = fract(grid);
  float id = hash21(floor(grid) + vec2(PLAY * 7.0, 2.0));
  vec2 seam = min(cell, 1.0 - cell) * vec2(1.58 / across, 0.325);
  float joint = min(seam.x, seam.y);
  float stripe = q.x + q.y * (0.24 + 0.52 * id) - p_sheen + 0.32 * id;
  float gleam = 1.0 - smoothstep(0.02, 0.24, abs(stripe));
  float tone = 0.18 + 0.53 * id + 0.17 * cell.y + 0.14 * sin(7.0 * stripe);
  vec3 base = mix(c1, c0, 0.68);
  vec3 metal = mix(base, c2, 0.58);
  vec3 silver = sqrt(max(metal, vec3(0.0)));
  metal = mix(metal, vec3((silver.r + silver.g + silver.b) / 3.0), p_neutral);
  vec3 face = metal * (0.39 + tone * 0.89);
  vec3 shine = mix(c2, metal * 1.46, p_neutral);
  face = mix(face, shine, 0.73 * gleam + 0.19 * smoothstep(0.75, 0.99, cell.y));
  float rim = 1.0 - smoothstep(0.012, 0.029, joint);
  float stitch = step(0.45, fract((seam.x < seam.y ? q.y : q.x) * 12.0));
  face = mix(face, metal * 0.26, rim);
  face = mix(face, c2, stitch * (1.0 - smoothstep(0.004, 0.012, joint)));
  face *= 1.0 - 0.53 * smoothstep(-0.042, -0.01, d);
  return vec4(inked(face, d), fillw(d, 0.23));
}`,
});

export const scuffedSand = defineShape({
  name: 'scuffed-sand',
  about: 'Wind-rippled sand with a pair of bright raised lips around the pressed track.',
  params: { front: 0, track: 0.22, grain: 30, erosion: 0, start: -0.6, phase: 0, layer: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y -= 0.038 * sin(q.x * 4.0 + p_phase);
  float speck = hash21(floor(q * p_grain) + PLAY * 6.0);
  float noise = vnoise(q * vec2(7.0, 13.0) + PLAY * 8.0);
  float dunes = sin(q.y * 49.0 + q.x * 6.0 + 3.1 * noise);
  float edge = length(q * vec2(1.08, 2.42)) - 0.9 + (noise - 0.5) * 0.34 + (speck - 0.5) * 0.10;
  float press = smoothstep(p_start - 0.09, p_start + 0.06, q.x) * (1.0 - smoothstep(p_front - 0.05, p_front + 0.03, q.x));
  float rut = abs(q.y) - p_track + 0.016 * (noise - 0.5);
  float inside = press * (1.0 - smoothstep(-0.018, 0.0, rut));
  float ridge = press * (1.0 - smoothstep(0.0, 0.042, abs(rut - 0.012)));
  float grooves = sin(92.0 * q.y + noise * 1.7);
  vec3 sand = mix(c0, c1, 0.13 + 0.14 * noise);
  sand *= 0.68 + 0.26 * speck + 0.16 * smoothstep(0.52, 0.95, dunes);
  float d = max(edge * 0.4, p_erosion - 0.66 * noise - 0.34 * speck);
  if (p_layer > 1.5) {
    sand = mix(c0, c1, 0.18) * (1.04 + 0.23 * speck);
    d = max(d, 0.05 * (0.4 - ridge));
  } else if (p_layer > 0.5) {
    sand = mix(c0, c1, 0.28) * (0.56 + 0.1 * grooves + 0.15 * speck);
    d = max(d, 0.05 * (0.4 - inside));
  }
  return vec4(inked(sand, d * 3.0), fillw(d, 0.09));
}`,
});
