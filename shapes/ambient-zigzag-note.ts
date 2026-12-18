import { defineShape } from '../core/define.ts';

// Map the paper, pen strokes and turned corner through the same rolling bend.
export const zigzagNote = defineShape({
  name: 'zigzag-note',
  about: 'A flexible sheet with a clipped upper corner, a triangular turnback and lines of writing.',
  params: { layer: 0, bow: 0, fold: 0.45, lines: 3 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y -= p_bow * (q.x * q.x - 0.28);
  q.x *= 1.0 + 0.28 * p_bow * q.y;
  vec2 edge = vec2(0.82, 0.80) - q;
  float diagonal = (p_fold - edge.x - edge.y) * 0.7071;
  float page = max(max(abs(q.x) - 0.82, abs(q.y) - 0.80), diagonal);
  if (p_layer < 0.5) {
    float roll = smoothstep(-0.45, 0.84, q.x) * (0.46 + p_bow);
    vec3 face = mix(c0, c1, roll);
    float hem = min(q.y + 0.8, q.x + 0.82);
    face = mix(face, c1, fillw(hem - 0.11, 0.09));
    face = mix(face, c2, fillw(0.44 - q.y, 0.12));
    return vec4(inked(face, page), fillw(page, 0.22));
  }
  if (p_layer < 1.5) {
    float spacing = 0.96 / p_lines;
    float row = clamp(floor((0.39 - q.y) / spacing), 0.0, p_lines - 1.0);
    float pen = q.y - 0.39 + (row + 0.5) * spacing;
    pen += 0.018 * sin(29.0 * q.x + 3.0 * row) + 0.014 * sin(10.0 * q.x);
    float endX = 0.53 - 0.28 * step(p_lines - 1.5, row) + 0.06 * sin(5.0 * row);
    float firstY = 0.39 - 0.5 * spacing;
    if (row < 0.5 && firstY > 0.69 - p_fold) endX = min(endX, 0.73 - p_fold);
    float gap = 0.055 - abs(q.x + 0.13 - 0.13 * sin(4.0 * row));
    if (endX < 0.23) gap = -1.0;
    float words = max(max(-0.46 - q.x, q.x - endX), gap);
    float line = max(words, abs(pen) - max(0.055, PIXEL * 0.53));
    float margin = max(abs(q.x + 0.59) - 0.044, abs(q.y + 0.08) - 0.57);
    vec3 penColor = mix(c0, c1, step(margin, line));
    float contrast = mix(1.8, 0.54, smoothstep(0.22, 0.55, (c2.r + 2.0 * c2.g + c2.b) * 0.25));
    return vec4(penColor * contrast, fillw(min(line, margin), 0.07));
  }
  float flap = max(diagonal, max(edge.x, edge.y) - p_fold);
  float seam = max(edge.x, edge.y) - p_fold;
  vec3 paper = mix(c0, c1, smoothstep(-p_fold * 0.5, 0.0, seam));
  paper = mix(paper, c2, fillw(abs(diagonal + 0.045) - 0.025, 0.06));
  return vec4(inked(paper, flap), fillw(flap, 0.13));
}`,
});
