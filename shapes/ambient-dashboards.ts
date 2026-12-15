// Shapes for the dashboard columns effect (ambient.dashboards): a row of bars on a baseline, and the chart's rules.
import { defineShape } from '../core/define.ts';

/**
 * A row of up to eight columns standing on a baseline. Each column's height is its own parameter (h0 to h7, a share of
 * the plot height), so the effect times every column itself. The plot fills 0.9 of the quad's width and runs from
 * -0.8 to 0.8 of its half-height, so a column never touches the quad's edge. c0 is the foot of a column, c1 its top
 * and c2 the column marked as the tallest, which turns that colour as `lit` goes from 0 to 1.
 */
export const chartColumns = defineShape({
  name: 'chart-columns',
  about: 'Up to eight rounded columns on a baseline, each with its own height h0..h7 (0..1); `peak` names the tallest and `lit` turns it to c2.',
  params: { count: 6, gap: 0.3, round: 0.4, peak: 0, lit: 0, h0: 0, h1: 0, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0, h7: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float hs[8] = float[8](p_h0, p_h1, p_h2, p_h3, p_h4, p_h5, p_h6, p_h7);
  vec2 p = uv * SIZE;
  float n = clamp(p_count, 1.0, 8.0);
  float plotW = 1.8 * SIZE.x;
  float cellW = plotW / n;
  float base = -0.8 * SIZE.y;
  float plotH = 1.6 * SIZE.y;
  float cell = floor((p.x + 0.9 * SIZE.x) / cellW);
  float dMin = 1e3;
  vec3 rgb = c0;
  for (int k = -1; k <= 1; k++) {
    float i = cell + float(k);
    float valid = step(0.0, i) * step(i, n - 1.0);
    float h = hs[int(clamp(i, 0.0, 7.0))] * valid;
    float hh = h * plotH;
    float halfW = 0.5 * cellW * (1.0 - p_gap);
    float r = min(p_round * halfW, min(halfW, 0.5 * hh));
    vec2 ctr = vec2(-0.9 * SIZE.x + (i + 0.5) * cellW, base + 0.5 * hh);
    vec2 q = abs(p - ctr) - vec2(halfW - r, 0.5 * hh - r);
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    // A column too low to read is left out, so none ends as a dot.
    d += (1.0 - smoothstep(0.008, 0.03, h)) * 1e3;
    if (d < dMin) {
      dMin = d;
      float t = clamp((p.y - base) / plotH, 0.0, 1.0);
      float top = step(abs(i - p_peak), 0.5) * p_lit;
      rgb = mix(mix(c0, c1, t), c2, top);
    }
  }
  float du = dMin / SIZE.y;
  float a = max(fill(du), EDGE * 0.35 * halo(max(du, 0.0), 0.05));
  return vec4(inked(rgb, du), a);
}`,
});

/**
 * The rules of a chart: a baseline and a few lines across it. `rule` is the baseline's width in units (0 for none),
 * `lines` the number of lines above it, evenly spaced up the plot, and `reach` how far from the left they are drawn
 * (0 to 1). Their colour is c0.
 */
export const chartRules = defineShape({
  name: 'chart-rules',
  about: 'A baseline and evenly spaced lines across a chart: rule is the baseline width in units, lines how many above it, reach how far they are drawn from the left.',
  params: { rule: 0.06, lines: 3, width: 0.025, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float base = -0.8 * SIZE.y;
  float plotH = 1.6 * SIZE.y;
  float n = max(p_lines, 0.0);
  // Along the line: from the left end of the plot to where reach has drawn it.
  float from = -0.9 * SIZE.x;
  float to = from + 1.8 * SIZE.x * p_reach;
  float along = max(from - p.x, p.x - to) / SIZE.y;
  float dBase = abs(p.y - base) / SIZE.y;
  float cover = stroke(max(dBase, along), 0.5 * p_rule / SIZE.y) * step(0.001, p_rule);
  if (n > 0.5) {
    float k = clamp(floor((p.y - base) / (plotH / (n + 1.0)) + 0.5), 1.0, n);
    float dLine = abs(p.y - (base + k * plotH / (n + 1.0))) / SIZE.y;
    cover = max(cover, stroke(max(dLine, along), 0.5 * p_width / SIZE.y) * step(0.001, p_width));
  }
  return vec4(c0, cover);
}`,
});
