import { defineShape } from '../core/index.ts';

export const matWeave = defineShape({
  name: 'woven-mat-shadows',
  about: 'Over-under reeds, a stitched selvedge and the projection of a swaying slatted screen.',
  params: { pass: 0, count: 4.2, tilt: 0.47, shade: 0.46, drift: 0.23, reeds: 21, hem: 0.085, split: 0, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float phase = U * 6.2831853;
  float sway = sin(phase) + 0.15 * sin(2.0 * phase + 0.6);
  vec2 q = vec2(uv.x - 0.095 * uv.y, uv.y + 0.12 * uv.x);
  float row = floor((q.y + 0.56) * p_reeds * 0.85);
  float fray = hash21(vec2(row, PLAY * 23.0)) - 0.5;
  // The tear starts at the near binding and travels a row at a time.
  float rip = smoothstep(0.18, 0.41, U - q.y * 0.22) * (1.0 - smoothstep(0.72, 0.99, U));
  float spread = p_split * mix(rip, 0.78, p_calm);
  float gap = spread * (0.205 - 0.075 * q.y);
  float x = (abs(q.x) - gap) / (1.0 - spread * 0.22);
  vec2 local = vec2(sign(q.x) * x, q.y);
  vec2 edge = vec2(0.83, 0.56) - abs(local);
  float rim = min(edge.x, edge.y);
  float strand = abs(fract((q.y + 0.56) * p_reeds * 1.7 + 0.13 * sin(q.x * 61.0)) - 0.5);
  float loose = smoothstep(0.23, 0.49, strand) * (0.025 + 0.026 * sign(q.x) * fray);
  float seam = mix(1.0, abs(q.x) - gap - spread * (0.095 * fray * sign(q.x) - loose), smoothstep(0.0, 0.025, spread));
  float d = -min(rim, seam);
  float tassel = (q.y + 0.56) * p_reeds * 1.2;
  float tuft = abs(fract(tassel + 0.08 * sin(36.0 * x)) - 0.5);
  float ends = max(max(-edge.x - 0.064 - 0.037 * fray, 0.014 - edge.y), (tuft - 0.3) / (p_reeds * 1.2));
  float silhouette = min(d, max(ends, edge.x));
  vec2 grid = (local + vec2(0.83, 0.56)) * vec2(0.60241, 0.85) * p_reeds;
  vec2 id = floor(grid);
  vec2 cell = fract(grid) - 0.5;
  float over = mod(id.x + id.y, 2.0);
  float across = mix(cell.x, cell.y, over);
  float along = mix(cell.y, cell.x, over);
  float reed = 1.0 - smoothstep(0.31, 0.5, abs(across));
  float arch = 1.0 - 2.5 * across * across - 0.75 * along * along;
  float gleam = 0.5 + 0.5 * cos(18.85 * across + 0.4 * along);
  float fibre = (0.6 + 0.4 * reed) * (0.61 + 0.3 * arch + 0.09 * gleam);
  float trim = max(0.0, rim) / p_hem;
  float stitch = mix(grid.x, grid.y, step(edge.x, edge.y));
  float twist = abs(fract(stitch * 1.45 + trim * 0.65) - 0.5);
  float cord = 1.0 - smoothstep(0.12, 0.21, twist);
  if (p_pass < 0.5) {
    vec3 straw = mix(c0, c2, 0.06 + 0.88 * over);
    float highlight = 0.12 + 0.35 * gleam * reed + 0.08 * arch;
    straw = mix(straw, c1, highlight);
    vec3 bundle = mix(c0, c1, 0.58 - tuft);
    return vec4(mix(inked(straw * fibre, d), bundle, step(edge.x, 0.0)), fillw(silhouette, 0.06));
  }
  if (p_pass < 1.5) {
    float piping = 1.0 - smoothstep(0.035, 0.09, abs(trim - 0.78));
    vec3 thread = mix(c0, c1, 0.62 * cord);
    thread = mix(thread, c2, 0.8 * piping);
    return vec4(inked(thread, d), fillw(max(d, rim - p_hem), 0.08));
  }
  // Project in floor coordinates so the two halves slide through the same light.
  float plane = uv.x + p_tilt * uv.y + p_drift * sway;
  float band = abs(fract(plane * p_count / 1.66 + PLAY) - 0.5) - 0.5 * p_shade;
  float bar = band * 1.66 / p_count;
  float relief = mix(fibre, 0.64 + 0.27 * cord, 1.0 - step(p_hem, rim));
  vec3 shade = mix(c0, mix(c1, c2, over), 0.32 + 0.16 * arch);
  shade *= (0.48 + 0.19 * smoothstep(-0.04, 0.0, bar)) * relief * (0.93 + 0.13 * gleam);
  return vec4(inked(shade, d), fillw(max(d, bar), 0.13));
}`,
});
