import { defineShape } from '../core/define.ts';

// Each tile sees the same bowl coordinates. Neighbours cut opposite sides of
// the same chipped edge, so the stripe and the scallops meet without a jump.
export const bowlSherd = defineShape({
  name: 'bowl-sherd',
  about: 'A chipped section of a footed bowl with a painted scallop band and a rolled lip.',
  params: { cx: 0, cy: 0, left: -2, right: 2, row: 1, weld: 0, band: 1, gleam: -2, chip: 0 },
  glsl: `float splitAt(float y, float x) {
    float h = y + p_chip + x * 2.8;
    return x + 0.105 * sin(x * 9.0 + 1.0) * y
      + 0.095 * abs(fract(h * 2.6) - 0.5) - 0.025
      + 0.073 * abs(fract(h * 5.1) - 0.5) - 0.02;
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(0.53, 0.42) + vec2(p_cx, p_cy);
    float x = q.x, y = q.y;
    float join = -0.025 + 0.23 * (abs(fract(1.54 * x + p_chip) - 0.5) - 0.25)
      + 0.106 * (abs(fract(3.7 * x - p_chip) - 0.5) - 0.25);
    float cut = max((join - y) * p_row, max(splitAt(y, p_left) - x, x - splitAt(y, p_right)));
    float mouth = (length(vec2(x, (y - 0.31) * 4.05)) - 0.94) * 0.25;
    float shell = max(y - 0.31, length(vec2(x, (y - 0.355) * 1.095)) - 0.939);
    float foot = max(abs(x) - 0.345, abs(y + 0.485 - 0.30 * x*x) - 0.076);
    float edge = min(foot, min(mouth, shell));
    float d = max(edge, cut - 0.018 * p_weld);
    float lat = y - 0.242 * x*x;
    float light = clamp(0.88 - 0.8 * x*x - 0.37 * x + 0.66 * y, 0.0, 1.0);
    vec3 paint = mix(c1 * 0.57, c0, light);
    float band = (lat + 0.033) / p_band;
    float arc = length(vec2((fract(3.25 * x + 0.5) - 0.5) * 0.308, band));
    float pattern = max(stroke(band, 0.034), stroke(band + 0.19, 0.021));
    pattern = max(pattern, max(stroke(arc - 0.126, 0.035), fillw(arc - 0.053, 0.08)) * step(band, 0.0));
    paint = mix(paint, c2 * (0.85 + 0.15 * light), pattern);
    float base = 1.0 - smoothstep(-0.31, -0.2, lat);
    paint = mix(paint, c1 * (0.72 + 0.28 * light), base);
    if (foot < shell) paint = mix(c1 * 0.72, c2, stroke(y + 0.50 - 0.30 * x*x, 0.035));
    float inner = (length(vec2(x, (y - 0.31) * 4.6)) - 0.865) * 0.22;
    vec3 well = c1 * (0.6 + 0.4 * smoothstep(0.13, 0.5, y + 0.08 * x));
    well = mix(well, c0, 0.22 * fillw(abs(inner + 0.05) - 0.009, 0.04));
    paint = mix(paint, mix(c2, well, fillw(inner, 0.08)), fillw(mouth, 0.15));
    float reflection = abs(x + 0.46 - y * 0.42);
    paint += c0 * 0.33 * fillw(reflection - 0.051, 0.07) * smoothstep(-0.4, 0.05, y);
    paint = mix(paint, c2, (1.0 - p_weld) * fillw(-cut - 0.023, 0.06));
    paint += c2 * 0.55 * (1.0 - smoothstep(0.01, 0.15, abs(x - 0.27 * y - p_gleam)));
    float outline = max(edge, cut - 0.052 * p_weld);
    return vec4(inked(paint, outline * 2.8), fillw(d * 2.0, 0.22));
  }`,
});

export const porcelainGlint = defineShape({
  name: 'porcelain-glint',
  about: 'A tapered four-point glint on a newly joined edge.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = abs(uv);
    float d = (sqrt(p.x * 1.4) + sqrt(p.y)) - 0.96;
    return vec4(mix(c0, c1, smoothstep(0.0, 0.65, length(p))), fillw(d, 0.18));
  }`,
});
