import { defineShape } from '../core/define.ts';

export const wallEnamel = defineShape({
  name: 'wall-enamel',
  about: 'Overlapping roller tracks level into a mirror finish behind a drying front.',
  params: { layer: 0, breadth: 0.8, passes: 4, nap: 1, runs: 0.22, shine: 1, tilt: 0.31, cure: 0, offset: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / p_breadth, uv.y);
  float pitch = 2.0 / p_passes;
  float lane = clamp(floor((q.x + 1.0) / pitch), 0.0, p_passes - 1.0);
  float local = q.x + 1.0 - (lane + 0.5) * pitch;
  float seed = p_offset + lane;
  float start = hash21(vec2(seed, 1.8));
  float endRoll = hash21(vec2(seed, 4.1));
  float tooth = vnoise(vec2(uv.x * 86.0, p_offset + uv.y * 4.0)) - 0.5;
  float grain = vnoise(uv * vec2(58.0, 41.0) + p_offset) - 0.5;
  float comb = vnoise(vec2(uv.x * 36.0, uv.y * 2.7 + p_offset)) - 0.5;
  float notch = smoothstep(0.37, 0.51, abs(local) / pitch);
  float top = 0.65 + 0.19 * start + 0.052 * tooth - 0.046 * notch;
  float bottom = -0.43 - 0.16 * endRoll + 0.044 * tooth + 0.04 * notch;
  float edge = abs(uv.x) - p_breadth + grain * 0.028;
  float d = max(edge, max(uv.y - top, bottom - uv.y));
  // Paint clings to one side of each pass, with a bulb at the foot of the run.
  float x = local - pitch * 0.53 * (start - 0.5);
  float r = min(pitch * 0.15, 0.04 + 0.019 * endRoll);
  float foot = -0.43 - 0.16 * endRoll - p_runs * (0.28 + 0.72 * start);
  float bead = length(vec2(x, uv.y - foot));
  float stem = length(vec2(x, uv.y - clamp(uv.y, foot, -0.33)));
  d = min(d, min(stem - r * 0.74, bead - r));
  float front = 0.48 + 0.25 * q.x - 0.29 * q.y + comb * 0.09 + grain * 0.06;
  float dry = smoothstep(front - 0.1, front + 0.1, 1.28 * p_cure - 0.14);
  float track = 0.29 * comb + 0.38 * grain + 0.18 * tooth;
  float stripe = q.x - p_tilt * uv.y + 0.025 * comb + (1.0 - dry) * track * p_nap;
  if (p_layer < 0.5) {
    float shade = 0.5 + (0.48 - uv.y) * 0.16 + 0.16 * notch + 0.18 * (start - 0.5);
    shade += track * p_nap * (1.0 - 0.92 * dry) + dry * (0.21 * stripe - 0.13);
    vec3 pigment = mix(c0, c1, clamp(shade, 0.0, 1.0));
    pigment = mix(pigment, c2, 0.22 + 0.15 * tooth - dry * 0.16);
    return vec4(inked(pigment, d * 2.9), fillw(d, 0.15));
  }
  float inside = fillw(d + 0.018, 0.09);
  if (p_layer < 1.5) {
    float strobe = abs(stripe + 0.13 + 0.8 * (1.0 - p_cure));
    float band = halo(strobe, 0.54 * p_shine);
    float edgeLight = 1.0 - smoothstep(0.008, 0.04, abs(d + 0.04));
    float shine = max(band * 0.78, edgeLight * 0.56);
    vec3 gloss = mix(c1, c0, 0.3 + 0.7 * band);
    float cover = inside * dry * shine;
    if (EDGE < 0.2) cover = step(0.39, cover);
    return vec4(mix(gloss, c2, edgeLight * 0.65), cover);
  }
  // The reflected panes have a narrow unlit mullion and a tilted sill.
  vec2 pane = vec2(stripe + 0.26, uv.y - 0.24 - q.x * 0.12);
  pane.x /= p_shine;
  float frame = max(abs(pane.x) - 0.32, abs(pane.y) - 0.35);
  float bar = min(abs(pane.x + 0.1) - 0.024, abs(pane.y - 0.11) - 0.022);
  float glass = fillw(max(frame, -bar), 0.17);
  float line = fillw(max(abs(pane.x - 0.43) - 0.034, abs(pane.y) - 0.35), 0.06);
  float bright = smoothstep(-0.41, 0.31, pane.y);
  vec3 sky = mix(c1, c0, 0.33 + 0.57 * bright);
  float rim = max(line, 1.0 - smoothstep(0.01, 0.064, abs(pane.y - 0.19 + 0.16 * pane.x)));
  float cover = inside * dry * max(glass, line) * (0.65 + 0.35 * bright);
  if (EDGE < 0.2) cover = step(0.45, cover);
  return vec4(mix(sky, c2 * 1.55, rim), cover);
}`,
});
