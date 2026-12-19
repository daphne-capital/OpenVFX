import { defineShape } from '../core/define.ts';

// A skewed projection leaves a view of both the road surface and its corrugated edge.
// Invert that projection before drawing the print, so every stripe bends with its leaf.
export const streetFold = defineShape({
  name: 'street-fold', about: 'A paper road with mountain and valley folds, pavement tiles and painted crossings.',
  params: { count: 3, depth: 0.31, span: 0.76, rise: 0.34, travel: 0, seed: 1, curb: 0.24, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y + 0.2;
    float x = uv.x - 0.15 * y;
    float s = clamp(0.5 + 0.5 * x / p_span, 0.0, 0.99999);
    float cell = s * p_count;
    float index = floor(cell);
    float f = fract(cell);
    float hinge = 1.0 - abs(f * 2.0 - 1.0);
    float lag = 0.48 * index / (p_count - 1.0);
    float bend = smoothstep(lag, lag + 0.52, p_travel);
    float settle = smoothstep(0.0, 1.0, p_travel);
    float v = y - p_rise * (hinge * bend - 0.37 * settle);
    float edge = abs(v) - p_depth;
    float endCap = abs(x) - p_span;
    float slope = p_rise * bend * p_count / p_span;
    float d = max(edge * inversesqrt(1.0 + slope * slope), endCap);
    float lane = p_depth * (1.0 - p_curb);
    float side = abs(v) - lane;
    float shade = bend * step(0.5, f);
    float lightness = 1.0 - 0.46 * shade + 0.09 * bend * hinge;
    float leaf = p_span / p_count;
    float ridge = (1.0 - hinge) * leaf;
    float valley = hinge * leaf;
    if (p_pass < 0.5) {
      vec3 asphalt = mix(c1, c0, 0.14 + 0.23 * (v / lane + 1.0)) * 0.72;
      float tile = abs(fract(s * 16.0) - 0.5);
      vec3 walk = mix(c0, c2, 0.68 + 0.26 * step(0.5, fract(s * 8.0)));
      walk *= 1.0 - 0.25 * smoothstep(0.42, 0.5, tile);
      vec3 col = mix(asphalt, walk, fillw(-side, 0.08));
      col *= lightness * (1.0 - bend * 0.32 * exp(-valley * 16.0));
      col = mix(col, c1 * 0.36, fillw(-edge - 0.015, 0.04));
      return vec4(inked(col, d * 3.5), fillw(d, 0.12));
    }
    if (p_pass < 1.5) {
      float stripe = max(abs(v) - 0.023, (abs(fract(s * 9.0) - 0.5) - 0.32) * p_span / 4.5);
      float crossing = abs(s - 0.215) - 0.055;
      float bars = (abs(fract(2.5 * v / lane + 0.5) - 0.5) - 0.30) * lane / 2.5;
      float zebra = max(max(bars, side + 0.018), crossing * 2.0 * p_span);
      float paint = min(max(stripe, (-crossing - 0.034) * p_span), zebra);
      float trim = abs(side + 0.014) - 0.009;
      vec3 pigment = mix(c0, c1, 0.4 * step(trim, paint));
      return vec4(pigment * lightness, fillw(max(d, min(trim, paint)), 0.048));
    }
    float peak = ridge - (0.002 + 0.009 * bend);
    float seam = valley - (0.002 + 0.006 * settle);
    float line = min(peak, seam);
    vec3 tint = mix(c1 * 0.36, c0, step(peak, seam));
    return vec4(tint, fillw(max(d, line), 0.035) * smoothstep(-0.06, 0.22, p_travel));
  }`,
});

export const streetFront = defineShape({
  name: 'street-front', about: 'Seeded cut-paper gables, windows and doors on the far curb of a folding street.',
  params: { count: 3, depth: 0.31, span: 0.76, rise: 0.34, travel: 0, seed: 1, height: 0.38 },
  glsl: `vec4 shape(vec2 uv) {
    float settle = smoothstep(0.0, 1.0, p_travel);
    float base = p_depth - 0.37 * p_rise * settle;
    float x = uv.x - 0.15 * base;
    float row = p_count + 2.0;
    float unit = p_span / row;
    float s = (x + p_span) / (2.0 * unit);
    float i = clamp(floor(s), 0.0, row - 1.0);
    float hinge = (i + 0.5) / row * p_count;
    float lag = 0.48 * floor(hinge) / (p_count - 1.0);
    float lift = 0.62 * p_rise * smoothstep(lag, lag + 0.52, p_travel);
    float y = uv.y + 0.2 - base - lift;
    float local = (s - i - 0.5) * 2.0;
    float h = p_height * (0.67 + 0.33 * hash21(vec2(i, p_seed)));
    float roof = h * (1.0 - 0.26 * abs(local));
    float d = max(max((abs(local) - 0.93) * unit, y - roof), -y - lift - 0.03);
    float pane = abs(abs(local) - 0.45) - 0.17;
    float windows = max(pane * unit, abs(y - 0.53 * h) - 0.094 * h);
    float door = max((abs(local) - 0.22) * unit, y - 0.32 * h);
    vec3 wall = mix(c0, c2, 0.17 + 0.62 * mod(i, 2.0));
    vec3 col = mix(wall, c1 * 0.56, fillw(min(door, windows), 0.05));
    col = mix(col, mix(c2, c1, 0.28), fillw(roof - y - 0.05, 0.09));
    return vec4(inked(col, d * 3.2), fillw(d, 0.12));
  }`,
});
