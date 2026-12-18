import { defineShape } from '../core/define.ts';

// The same skew and foreshortening are used by the stationery and the wetting front.
const project = `vec2 pageSpace(vec2 uv) {
  float y = (uv.y + 0.14 * uv.x) / 0.78;
  return vec2((uv.x - y * 0.125) / (0.74 - 0.09 * y), y);
}`;

export const mistPaper = defineShape({
  name: 'mist-paper',
  about: 'A sheet in perspective, with a turned corner, a cut edge and faint ruling.',
  params: { fold: 0.38 },
  glsl: `${project}
vec4 shape(vec2 uv) {
  vec2 q = pageSpace(uv);
  float corner = q.x + q.y - (2.0 - p_fold);
  float d = max(max(abs(q.x), abs(q.y)) - 1.0, corner * 0.71);
  float paper = vnoise(q * vec2(32.0, 68.0) + PLAY);
  float rule = abs(fract((q.y + 0.83) * 4.4) - 0.5) / 4.4;
  float lines = stroke(rule, 0.018) * (1.0 - smoothstep(0.85, 0.87, abs(q.x))) * (1.0 - smoothstep(0.71, 0.73, abs(q.y)));
  float margin = stroke(abs(q.x + 0.68), 0.017);
  float wet = smoothstep(0.10, 0.59, U) * (1.0 - smoothstep(0.73, 0.98, U));
  float stain = smoothstep(-0.75, 0.66, q.y + 0.2 * sin(q.x * 5.2) + 0.2 * paper);
  vec3 wash = mix(c1, c2, 0.48 + 0.32 * q.x);
  vec3 rgb = mix(c0, wash, 0.38 + 0.11 * paper + 0.28 * wet * stain);
  rgb = mix(rgb, c1, 0.48 * lines);
  rgb = mix(rgb, c2, 0.82 * margin);
  rgb = mix(rgb, c1, 0.72 * smoothstep(0.90, 0.93, -q.y));
  float flap = min(q.x, q.y) - 1.0 + p_fold;
  rgb = mix(rgb, c1, 0.45 * fillw(-flap - 0.046, 0.15));
  rgb = mix(rgb, mix(c1, c0, 0.24), fillw(-flap, 0.15));
  return vec4(inked(rgb, d), fillw(d, 0.25));
}`,
});

export const paperDew = defineShape({
  name: 'paper-dew',
  about: 'Staggered pinheads of water plump up, then wick out along the paper grain.',
  params: { count: 6, radius: 0.32, wet: 1 },
  glsl: `${project}
vec4 shape(vec2 uv) {
  vec2 q = pageSpace(uv);
  vec2 grid = q * vec2(p_count, p_count * 0.72) * 0.5 + PLAY * 3.0;
  grid.y += 0.15 * sin(4.8 * q.x + PLAY * 6.28);
  grid.x += hash21(vec2(floor(grid.y), PLAY)) + 0.12 * sin(5.2 * q.y);
  vec2 cell = floor(grid);
  float h = hash21(cell + 8.0 * PLAY);
  vec2 delta = fract(grid) - 0.5 + 0.38 * (vec2(h, hash21(cell + 3.9)) - 0.5);
  float t = smoothstep(0.04 + 0.38 * h, 0.38 + 0.38 * h, U);
  float r = p_radius * (0.58 + 0.42 * hash21(cell - 2.7)) * t * p_wet;
  float grain = vnoise(q * vec2(38.0, 66.0));
  float d = length(delta * vec2(1.0, 1.18)) - r * (0.78 + 0.40 * grain);
  float inset = max(abs(q.x) - 0.86, abs(q.y) - 0.81);
  d = max(d, max(inset, q.x + q.y - 1.28));
  float bead = length(delta - vec2(0.03, 0.0) * t) - r * (0.85 - 0.54 * t);
  float shine = length(delta - vec2(-0.04, 0.045) * t) - r * 0.16;
  vec3 rgb = mix(c0, c1, 0.32 + 0.4 * grain);
  rgb = mix(rgb, c1, fillw(bead, 0.12));
  rgb = mix(rgb, c2, fillw(shine, 0.04));
  float a = fillw(d, 0.12) * smoothstep(0.0, 0.04, r);
  return vec4(rgb, a);
}`,
});

export const paperVeil = defineShape({
  name: 'paper-veil',
  about: 'A low undulating bank breaks into filaments as the page takes up moisture.',
  params: { depth: 0.42, phase: 0, curl: 1, travel: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float t = U * p_travel;
  float seed = p_phase + PLAY * 6.28;
  float path = 0.15 * sin(5.5 * x + seed + 3.0 * t) + 0.09 * sin(10.0 * x - seed - t * 4.0);
  float y = uv.y - path * p_curl;
  vec2 coord = vec2(3.1 * x - t + seed, 1.5 * y + t);
  float n = fbm(coord + vec2(y, x) * 0.55);
  float dome = max(0.0, 1.0 - 1.18 * x * x);
  float d = abs(y + 0.23 * (n - 0.5)) + 0.07 - p_depth * (0.08 + 1.68 * n) * dome;
  float rim = smoothstep(-0.26, 0.04, d);
  vec3 rgb = mix(c0, c1, clamp(0.35 + 0.52 * y + 0.25 * n, 0.0, 1.0));
  rgb = mix(rgb, c2, rim * 0.54);
  float soft = fillw(d, 0.65) * (0.28 + 0.68 * n) + 0.18 * halo(max(d, 0.0), 0.16);
  float edge = 1.0 - smoothstep(0.83, 0.98, abs(x));
  if (EDGE > 0.2) return vec4(rgb, soft * edge);
  return vec4(rgb, fillw(max(d, abs(x) - 0.91), 0.24));
}`,
});
