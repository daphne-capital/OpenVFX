import { defineShape } from '../core/define.ts';

const geometry = `
float panel(vec2 v, vec2 halfSize, float r) {
  vec2 q = abs(v) - halfSize + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float snow(vec2 v, float frame) {
  vec2 cell = floor(v * vec2(54.0, 85.0));
  return hash21(mod(cell + vec2(frame, -frame), 117.0));
}`;

export const screenSpill = defineShape({
  name: 'handheld-screen-spill',
  about: 'A fan of light opening upward from the glass, or a tube of rolling static.',
  params: { shift: 0, span: 0.3, spread: 0.6, power: 1, noise: 0, frame: 0 },
  glsl: `${geometry}
vec4 shape(vec2 uv) {
  float h = uv.y + 0.62;
  float along = min(max(h, 0.0), 1.0);
  float x = uv.x - p_shift * (1.0 - along);
  float w = p_span * 0.79 + p_spread * along * 0.85;
  float dist = abs(x) - w;
  float beam = max(dist, max(-h, h - 1.16));
  float pool = 1.0 - smoothstep(0.0, 1.16, h);
  float sides = 1.0 - smoothstep(0.18, 1.05, abs(x) / w);
  float weight = pool * (0.38 + 0.62 * sides) * p_power;
  float cover = fill(beam) * weight + EDGE * 0.25 * halo(max(0.0, beam), 0.12) * pool;
  vec3 paint = mix(c1, c0, sides);
  if (EDGE < 0.2) {
    cover = fill(beam + 0.01) * step(0.16, weight);
    paint = mix(c1 * 0.72, c2, 0.25 + 0.42 * step(0.44, weight) + 0.28 * step(0.67, weight));
  }
  float box = panel(uv, vec2(0.89, 0.92), 0.15);
  float grain = snow(uv, p_frame);
  float scan = 0.5 + 0.5 * cos(uv.y * 142.0);
  vec3 signal = mix(0.09 * c1, c2, grain * grain * (0.48 + 0.34 * scan));
  signal = mix(signal, 0.48 * c0, stroke(box + 0.035, 0.018));
  return vec4(mix(paint, inked(signal, box), p_noise), mix(min(1.0, cover), fill(box), p_noise));
}`,
});

// The portrait and the spill across it use the same jaw and eyelid contours.
const portrait = `
float oval(vec2 v, vec2 r) {
  return (length(v / r) - 1.0) * min(r.x, r.y);
}
float cheek(vec2 v) {
  float jaw = smoothstep(0.0, 0.56, -v.y);
  return oval(v, vec2(0.449 - 0.094 * jaw, 0.561));
}
float lid(vec2 v, float openEye) {
  float x = (abs(v.x) - 0.195) / 0.122;
  float y = v.y + 0.071 - 0.017 * x;
  float curve = max(0.0, 1.0 - x*x);
  return max(max(y - 0.058 * curve * openEye, -y - 0.042 * curve * openEye), 0.1 * (abs(x) - 1.0));
}`;

export const viewerFace = defineShape({
  name: 'handheld-viewer-face',
  about: 'A downward gaze beneath swept bangs, lit from below or held in a snowy video signal.',
  params: { shift: 0, power: 1, openEye: 1, noise: 0, frame: 0, fringe: 0 },
  glsl: `${geometry}${portrait}
vec4 shape(vec2 uv) {
  vec2 v = uv - vec2(0.0, 0.256 - 0.249 * p_noise);
  vec2 q = vec2(abs(v.x), v.y);
  float skin = cheek(v);
  float ear = oval(q - vec2(0.44, -0.121), vec2(0.079, 0.139));
  float crown = oval(v - vec2(-0.02, 0.094), vec2(0.516, 0.535));
  float lock = v.y - 0.204 - 0.119 * sin(5.8 * v.x + p_fringe) + 0.036 * sin(17.0 * v.x);
  float hair = max(crown, min(-lock, 0.391 - q.x - 0.24 * v.y));
  float outline = min(hair, min(skin, ear));
  float low = 1.0 - smoothstep(-0.56, 0.26, v.y);
  float falloff = 1.0 - smoothstep(0.02, 0.64, abs(v.x - p_shift));
  float bounce = low * (0.42 + 0.58 * falloff) * p_power;
  if (EDGE < 0.2) bounce = floor(bounce * 5.0) / 5.0;
  vec3 shade = 0.105 * c0;
  vec3 paint = mix(c0 * 0.48, c1, min(1.0, bounce + 0.075));
  paint = mix(paint, c2, 0.66 * smoothstep(0.46, 1.04, bounce));
  paint = mix(mix(c0, c1, low) * 0.64, paint, fillw(skin, 0.18));
  float brow = q.y - 0.046 + 1.9 * (q.x - 0.206) * (q.x - 0.206);
  float browLine = max(abs(brow) - 0.018, abs(q.x - 0.205) - 0.126);
  float eye = lid(v, p_openEye);
  float iris = length(vec2(q.x - 0.186 - sign(v.x) * p_shift * 0.15, q.y + 0.091));
  paint = mix(paint, shade, max(fillw(browLine, 0.05), fillw(eye - 0.014, 0.08)));
  paint = mix(paint, mix(shade, c2, fillw(0.055 - iris, 0.06)), fillw(eye, 0.08));
  float nose = max(abs(q.y + 0.256 - q.x * 0.38) - 0.012, q.x - 0.054);
  float mouth = max(abs(q.y + 0.367 - 1.25 * q.x * q.x) - 0.014, q.x - 0.109);
  paint = mix(paint, shade, fillw(min(mouth, nose), 0.045));
  float sweep = oval(v - vec2(-0.06, 0.04), vec2(0.47, 0.509));
  vec3 strands = c0 * (0.23 + 0.37 * stroke(sweep, 0.032) + 0.26 * stroke(sweep - 0.048, 0.012));
  paint = mix(paint, strands, fillw(hair, 0.17));
  paint = mix(paint, c0, 0.77 * stroke(outline + 0.014, 0.024));
  float trace = min(abs(outline + 0.018), min(abs(eye), min(abs(lock), min(nose, mouth))));
  float grain = snow(uv, p_frame);
  vec3 ghost = mix(c0 * (0.17 + 0.69 * grain), c2, stroke(trace, 0.034));
  return vec4(inked(mix(paint, ghost, p_noise), outline * 2.3), fillw(outline, 0.28));
}`,
});

export const glassReflections = defineShape({
  name: 'handheld-glass-reflections',
  about: 'Reflected panes in the pupils, a bright lower rim and a pair of cheekbone highlights.',
  params: { shift: 0, power: 1, openEye: 1, spread: 0.6, noise: 0 },
  glsl: `${geometry}${portrait}
vec4 shape(vec2 uv) {
  vec2 v = uv - vec2(0.0, 0.256 - 0.249 * p_noise);
  vec2 q = vec2(abs(v.x), v.y);
  float lit = clamp(p_power * (0.85 + 1.35 * sign(v.x) * p_shift), 0.24, 1.28);
  vec2 pupil = vec2(q.x - 0.184 - sign(v.x) * p_shift * 0.15, q.y + 0.087);
  float glint = max(panel(pupil, vec2(0.027, 0.019) * lit, 0.006), lid(v, p_openEye));
  float rim = max(abs(cheek(v) + 0.029) - 0.019 * lit, v.y + 0.42 - 0.38 * p_spread);
  vec2 facet = q - vec2(0.244, -0.21);
  float cheekLight = oval(vec2(facet.x, facet.y - facet.x * 0.31), vec2(0.072 + 0.051 * p_spread, 0.032) * lit);
  float lip = oval(q - vec2(0.0, -0.411), vec2(0.071, 0.013) * p_power);
  float shine = min(min(glint, lip), min(rim, cheekLight));
  vec3 paint = mix(c0, c1, fillw(cheekLight, 0.055));
  paint = mix(paint, c2, fillw(glint, 0.05));
  return vec4(paint, max(fillw(shine, 0.065), 0.4 * EDGE * halo(max(0.0, shine), 0.068)));
}`,
});

export const pocketDisplay = defineShape({
  name: 'handheld-pocket-display',
  about: 'Foreshortened illuminated glass with a pill speaker and rows of scrolling text.',
  params: { shift: 0, span: 0.3, rows: 3, power: 1, scroll: 0 },
  glsl: `${geometry}
vec4 shape(vec2 uv) {
  vec2 v = (uv - vec2(p_shift, -0.664)) / vec2(1.0, 1.22);
  v.x /= 1.0 - 0.73 * v.y;
  float frame = panel(v, vec2(p_span, 0.202), 0.054);
  float glass = panel(v - vec2(0.0, 0.018), vec2(p_span - 0.029, 0.151), 0.028);
  float speaker = panel(v - vec2(0.0, 0.143), vec2(0.057, 0.009), 0.009);
  float row = (v.y + 0.11) * p_rows / 0.224 + p_scroll;
  float textWidth = 0.44 + 0.34 * sin(floor(row) * 4.1 + 0.6);
  float text = max(0.20 * (abs(fract(row) - 0.5) - 0.122), max(-0.11 - v.y, v.y - 0.11));
  text = max(text, max(-p_span + 0.057 - v.x, v.x - textWidth * p_span));
  vec3 body = mix(c1 * 0.22, c0, stroke(frame + 0.014, 0.017));
  vec3 pane = mix(c0, c2, clamp(p_power * (0.68 + 1.27 * v.y), 0.0, 1.0));
  pane = mix(pane, c1 * 0.55, max(fillw(speaker, 0.028), 0.73 * fillw(text, 0.038)));
  vec3 paint = mix(body, pane, fillw(glass, 0.08));
  return vec4(inked(paint, frame * 2.8), max(fillw(frame, 0.12), 0.6 * EDGE * halo(max(0.0, glass), 0.082)));
}`,
});
