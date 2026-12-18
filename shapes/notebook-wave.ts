import { defineShape } from '../core/define.ts';

// All four passes use the same inverse bend, including the cuts in the paper.
export const notebookWave = defineShape({
  name: 'notebook-wave',
  about: 'Punched loose-leaf paper with a travelling bend, ruled lines, a margin and a dog-ear.',
  params: { layer: 0, phase: 0, lift: 0.14, waves: 1.2, rows: 8, margin: 0.25, fold: 0.21, weight: 0.009 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - 0.115 * uv.y;
  float along = clamp((x + 0.8) / 1.6, 0.0, 1.0);
  float t = along * p_waves * 6.2831853 - p_phase;
  float bend = p_lift * (0.34 + 0.66 * along);
  float y = uv.y - bend * (sin(t) + 0.14 * sin(2.0*t)) - 0.065*x;
  y /= 1.0 + 0.08 * x + 0.26 * bend * cos(t);
  vec2 q = vec2(x, y);
  vec2 corner = vec2(0.8, 0.58) - q;
  float cut = (p_fold - corner.x - corner.y) * 0.7071;
  float page = max(max(abs(x) - 0.8, abs(y) - 0.58), cut);
  float eye = length(vec2(x + 0.713, y - clamp(floor(y / 0.405 + 0.5), -1.0, 1.0) * 0.405)) - 0.039;
  float edge = max(page, -eye);
  float cover = fillw(edge, 0.15);
  float flap = max(max(corner.x, corner.y) - p_fold, cut);
  float slope = cos(t) + 0.28 * cos(2.0*t);
  float shade = smoothstep(-0.7, 1.15, slope) * bend * 3.3;
  if (p_layer < 0.5) {
    vec3 stock = mix(c0, c1, 0.09 + shade);
    float trough = smoothstep(-0.18, 1.0, -sin(t)) * (0.26 + 1.5 * bend);
    float binding = 0.56 * fillw(x + 0.8 - p_margin, 0.04);
    stock = mix(stock, c2, max(binding, trough));
    stock = mix(stock, c2, 0.7 * (1.0 - fillw(edge + 0.022, 0.05)));
    return vec4(inked(stock, edge * 2.4), cover);
  }
  if (p_layer < 1.5) {
    float gap = 0.88 / (p_rows - 1.0);
    float n = clamp(floor((y + 0.465) / gap + 0.5), 0.0, p_rows - 1.0);
    float line = abs(y + 0.465 - gap*n);
    float ruled = stroke(line, 2.0 * p_weight) * fillw(abs(x - 0.04) - 0.687, 0.04);
    float border = 1.0 - fillw(edge + 0.024, 0.055);
    return vec4(mix(c0, c1, 0.08 + 0.24 * shade) * 0.82, max(ruled, border) * cover);
  }
  if (p_layer < 2.5) {
    float dx = x + 0.8 - p_margin;
    float rule = max(stroke(abs(dx), 3.2*p_weight), stroke(abs(dx - 0.029 - 1.9*p_weight), 1.3*p_weight));
    return vec4(mix(c0, c1, shade), rule * cover);
  }
  float seam = min(corner.x, corner.y);
  vec3 back = mix(c0, c1, 0.55 * smoothstep(0.0, p_fold * 0.75, seam));
  back = mix(back, c2, 1.0 - fillw(flap + 0.018, 0.04));
  return vec4(back, fillw(flap, 0.1) * cover);
}`,
});
