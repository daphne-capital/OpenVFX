import { defineShape } from '../core/define.ts';

// Measure all three layers from the same moving edge so that even the last tooth
// stays seated on the tape while the loose cloth takes up the slack.
export const zipperSeam = defineShape({
  name: 'zipper-seam',
  about: 'A split cloth panel, sewn-on tapes and opposing banks of staggered teeth.',
  params: { layer: 0, slide: 0, gap: 0.44, span: 0.75, folds: 4, count: 15, gather: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float side = sign(uv.x);
  float ahead = y - p_slide;
  float loose = smoothstep(-0.34, 0.25, ahead) * (1.0 - smoothstep(0.51, 0.75, p_slide));
  float gap = p_gap * smoothstep(0.0, 1.66, ahead) * (1.0 - smoothstep(0.57, 0.75, p_slide));
  float edge = x - gap;
  float phase = p_phase + 1.25 * side;
  float wave = (y - 0.29 * edge + 0.065 * sin(5.0 * edge + phase)) * 3.6 * p_folds + phase;
  float slack = loose * p_gather;
  float outside = p_span + 0.22 * gap + slack * (0.028 * sin(wave) - 0.024);
  float hem = abs(y + slack * 0.026 * sin(9.0 * x + phase)) - 0.862;
  if (p_layer < 0.5) {
    vec2 q = vec2(x - outside, hem) + 0.078;
    float d = max(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.078, 0.111 - edge);
    float crease = sin(wave) + 0.31 * sin(wave * 2.0 + 0.65);
    float ridges = slack * (1.0 - smoothstep(0.27, 0.87, edge));
    float tension = 1.0 - smoothstep(0.0, 0.16, abs(ahead + 0.33 * edge));
    float shade = 0.34 + 0.29 * (x / p_span) + ridges * (0.41 * crease - 0.11);
    shade += 0.2 * tension - 0.22 * smoothstep(0.74, 0.86, abs(y));
    shade -= 0.27 * (1.0 - smoothstep(0.13, 0.27, edge));
    vec3 fabric = mix(c1, c0, clamp(shade, 0.0, 1.0));
    fabric *= 0.85 + 0.12 * smoothstep(-0.035, -0.012, d + 0.053) + 0.017 * sin(104.0 * (x + y));
    float binding = fillw(abs(hem + 0.055) - 0.032, 0.06);
    float piping = fillw(abs(outside - x - 0.046) - 0.017, 0.04);
    fabric = mix(fabric, c2, 0.82 * max(binding, piping));
    return vec4(inked(fabric, 2.7 * d), fillw(d, 0.15));
  }
  if (p_layer < 1.5) {
    float d = max(max(edge - 0.174, -edge), abs(y) - 0.86);
    float seam = abs(edge - 0.138);
    float stitch = abs(fract(13.0 * (y + gap * 0.11)) - 0.5) / 13.0;
    vec3 tape = mix(c0 * 0.31, c0 * 0.81, smoothstep(0.05, 0.112, edge));
    tape = mix(tape, c1, fillw(abs(edge - 0.105) - 0.013, 0.035));
    tape = mix(tape, c2, fillw(max(seam - 0.008, stitch - 0.023), 0.025));
    return vec4(tape, fillw(d, 0.08));
  }
  float pitch = 1.62 / p_count;
  float tooth = (y + 0.81) / pitch;
  vec3 metal = c0;
  float d = 1.0;
  for (int i = 0; i < 2; i++) {
    float bank = i == 0 ? -1.0 : 1.0;
    float row = fract(tooth + 0.25 * bank) - 0.5;
    float across = uv.x * bank - gap;
    float bar = max(abs(across - 0.052) - 0.051, (abs(row) - 0.174) * pitch);
    float tip = length(vec2((across + 0.003) * 0.73, row * pitch)) - 0.236 * pitch;
    float t = min(bar, tip);
    if (t < d) {
      d = t;
      metal = mix(c1, c0, 0.65 + 0.32 * sin(35.0 * across));
      metal = mix(metal, c2, smoothstep(-0.06, 0.11, row));
    }
  }
  d = max(d, abs(y) - 0.814);
  float stop = max(x - 0.104, abs(y + 0.815) - 0.039);
  if (stop < d) metal = mix(c0, c2, smoothstep(-0.82, -0.78, y));
  d = min(d, stop);
  return vec4(inked(metal, d * 10.0), fillw(d, 0.04));
}`,
});

export const zipperPull = defineShape({
  name: 'zipper-pull',
  about: 'Bevelled slider with curled shoulders, a pivot pin and a swinging slotted pull tab.',
  params: { swing: 0, gleam: 0 },
  glsl: `float zipBox(vec2 p, vec2 halfSize, float r) {
  vec2 q = abs(p) - halfSize + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 p = uv - vec2(0.0, 0.31);
  float shell = zipBox(p, vec2(0.37 + 0.16 * p.y, 0.385), 0.13);
  float lip = zipBox(p - vec2(0.0, 0.19), vec2(0.46, 0.21), 0.14);
  float d = min(shell, lip);
  vec3 col = mix(c1 * 0.5, c0, smoothstep(-0.026, -0.012, -d + 0.001) * 0.83);
  col = mix(col, c2, 0.83 * fillw(abs(d + 0.069) - 0.025, 0.06));
  col *= 0.71 + 0.29 * smoothstep(-0.06, 0.14, p.y);
  vec2 f = rot2(p_swing) * (p - vec2(0.0, 0.028));
  float tab = zipBox(f + vec2(0.0, 0.47), vec2(0.185 - 0.079 * f.y, 0.558), 0.11);
  float slot = zipBox(f + vec2(0.0, 0.713), vec2(0.128, 0.164), 0.054);
  tab = max(tab, -slot);
  float shine = 1.0 - smoothstep(0.02, 0.14, abs(f.y + 0.45 * f.x + p_gleam));
  vec3 tabColor = mix(c0, c2, 0.24 + 0.26 * cos(f.x * 13.0) + 0.45 * shine);
  tabColor = mix(c1 * 0.5, tabColor, smoothstep(0.012, 0.057, -tab));
  col = mix(col, tabColor, fillw(tab, 0.1));
  d = min(d, tab);
  float pin = zipBox(p - vec2(0.0, 0.134), vec2(0.121, 0.23), 0.095);
  col = mix(col, mix(c1, c2, smoothstep(0.02, 0.083, -pin)), fillw(pin, 0.1));
  return vec4(inked(col, d * 1.4), fillw(d, 0.11));
}`,
});
