import { defineShape } from '../core/define.ts';

// All three passes use the same paper coordinates, including the turned corner.
const leaf = `
  vec2 q = rot2(p_tilt) * (uv - vec2(0.17, -0.02));
  q.x += 0.018 * sin(6.0 * q.y + PLAY);
  q.y += 0.028 * (q.x * q.x - 0.12) + 0.009 * sin(9.0 * q.x);
  float corner = q.x + q.y - 1.31 + p_fold;
  float edge = max(max(abs(q.x) - 0.56, abs(q.y) - 0.75), 0.707 * corner);
  float turn = smoothstep(-p_fold - 0.005, -p_fold + 0.005, corner) * step(0.56 - p_fold, q.x) * step(0.75 - p_fold, q.y);
`;
const paper = { tilt: 0.12, fold: 0.18 };

export const letter = defineShape({
  name: 'candlelit-letter', about: 'An uneven leaf of laid paper with a triangular dog-ear and a raised lower lip.',
  params: paper,
  glsl: `vec4 shape(vec2 uv) {
  ${leaf}
  float fibre = vnoise(q * vec2(34.0, 87.0) + PLAY) - 0.5;
  float lip = smoothstep(0.67, 0.74, -q.y);
  vec3 sheet = mix(c0, c1, 0.12 + 0.56 * smoothstep(-0.54, 0.38, q.y - 0.5 * q.x) + 0.1 * fibre);
  // The lower margin sits in shadow; the turned edge catches the ambient light.
  sheet = mix(sheet, c2, 0.12 + 0.65 * smoothstep(-0.2, 0.54, q.x + 0.7 * q.y));
  sheet *= 0.64 + 0.12 * fibre + 0.11 * lip;
  sheet = mix(sheet, c2, 0.65 * turn + 0.28 * lip);
  sheet *= 1.0 - 0.36 * halo(abs(corner + p_fold), 0.045);
  return vec4(inked(sheet, edge * 2.4), fillw(edge, 0.16));
}`,
});

export const wash = defineShape({
  name: 'candlelit-wash', about: 'A moving pool of light grazing the page, brightest on the edge facing the wick.',
  params: { ...paper, reach: 1, heat: 1, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  ${leaf}
  vec2 ray = uv - vec2(-0.48 + p_lean, 0.19 + 0.38 * p_lean);
  float r = length(ray * vec2(0.89, 1.04)) / (p_reach * (0.46 + 0.54 * p_heat));
  float light = (1.0 - smoothstep(0.06, 1.07, r)) * p_heat;
  float grain = vnoise(uv * vec2(48.0, 96.0) + PLAY);
  vec3 lit = mix(mix(c1, c0, 0.65) * 0.78, c0, smoothstep(0.15, 0.74, light));
  lit = mix(lit, c2, 0.56 * smoothstep(0.64, 1.08, light));
  lit *= (0.79 + 0.2 * grain) * (1.0 - 0.42 * turn);
  float cover = EDGE > 0.2 ? smoothstep(0.0, 0.78, light) : step(0.24, light);
  return vec4(lit, fillw(edge + 0.014, 0.09) * cover);
}`,
});

export const script = defineShape({
  name: 'candlelit-script', about: 'Rows of linked pen strokes, with a short salutation and a trailing signature.',
  params: { ...paper, rows: 8, weight: 0.012 },
  glsl: `vec4 shape(vec2 uv) {
  ${leaf}
  float row = (0.54 - q.y) * p_rows / 1.06 + 0.5;
  float i = floor(row);
  float h = hash21(vec2(i, PLAY));
  float x = q.x + 0.415 - 0.02 * h;
  float width = i < 0.5 ? 0.32 : 0.69 + 0.15 * h;
  if (i == 1.0) { width -= 0.46 * p_fold; }
  if (i > p_rows - 1.5) { x -= 0.41; width = 0.31; }
  float y = (fract(row) - 0.5) * 1.06 / p_rows;
  float s = (x - y * 0.35) * (100.0 + h * 32.0);
  float pen = 0.013 * sin(s) + 0.008 * sin(0.36 * s + i) + 0.005 * sin(23.0 * x);
  float d = max(abs(y - pen) - max(0.5 * PIXEL, p_weight), max(-x, x - width));
  float gap = step(0.021, mod(x + h, 0.14 + 0.09 * h));
  float a = fillw(d, 0.022) * gap * step(0.0, i) * step(i, p_rows - 1.0);
  return vec4(mix(c0, c1, h) * 0.22, a);
}`,
});

export const taper = defineShape({
  name: 'page-taper', about: 'A short wax taper with a curled wick, melted rim, hanging drips and a shallow holder.',
  params: { girth: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv - vec2(-0.595, 0.07);
  float x = p.x / p_girth;
  float dish = (length(vec2(p.x * 0.42, p.y + 0.575)) - 0.094);
  float wax = max(abs(p.x) - p_girth, max(p.y - 0.025 * cos(x * 3.14), -0.56 - p.y + 0.033 * x * x));
  float wick = max(abs(p.x + 0.022 * sin(p.y * 12.0)) - 0.012, abs(p.y - 0.057) - 0.058);
  float d = min(dish, min(wax, wick));
  vec3 body = mix(c0, c1, clamp(0.56 - 0.48 * x + p.y * 0.65, 0.0, 1.0));
  float melt = p.y + 0.065 + 0.18 * halo(abs(x - 0.38), 0.21) + 0.095 * halo(abs(x + 0.67), 0.17);
  body = mix(body, c2, 0.62 * smoothstep(-0.012, 0.004, melt));
  vec3 metal = mix(c0 * 0.46, c1, smoothstep(-0.07, -0.02, dish));
  vec3 paint = wax < 0.0 ? body : (wick < 0.0 ? c0 * 0.18 : metal);
  return vec4(inked(paint, d * 2.7), fillw(d, 0.09));
}`,
});

export const wickLight = defineShape({
  name: 'page-wick-light', about: 'A wind-bent flame with a hot inner tongue and a soft halo.',
  params: { height: 0.4, lean: 0, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv - vec2(-0.614, 0.15);
  float h = p.y / (p_height * (0.53 + 0.47 * p_heat));
  float t = clamp(h, 0.0, 1.0);
  float x = p.x - p_lean * t * t + 0.024 * sin(6.28 * t) * p_lean;
  float w = 0.144 * sqrt(max(0.0, t)) * (1.0 - t) * 1.75;
  float d = max(abs(x) - w, max(-h, h - 1.0) * p_height);
  float heart = length(vec2(x * 1.65, (h - 0.3) * 0.32));
  vec3 fire = mix(c0, mix(c0, c1, 0.34), smoothstep(0.0, 0.068, -d));
  fire = mix(fire, c2, 1.0 - smoothstep(0.055, 0.085, heart));
  float bloom = 0.45 * EDGE * halo(length(p - vec2(0.0, 0.13)), 0.32);
  return vec4(inked(fire, d * 3.4), max(fillw(d, 0.11), bloom));
}`,
});
