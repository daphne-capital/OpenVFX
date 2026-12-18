import { defineShape } from '../core/define.ts';

// A window projects two broad panes and a narrow sliver. Keep the pool separate
// from the glass so it still lights the counter when a game supplies its own prop.
export const proofingWindow = defineShape({
  name: 'proofing-window',
  about: 'Slanted window shafts taper into an elliptical patch of sun.',
  params: { slope: 0.55, span: 0.34, shift: 0, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = uv.y + 0.48;
  float x = uv.x + p_slope * h - p_shift;
  float pane = x / p_span;
  float gap = min(abs(pane + 0.38) - 0.35, abs(pane - 0.34) - 0.24);
  gap = min(gap, abs(pane - 0.81) - 0.066);
  float reach = 1.37 - 0.31 * p_slope;
  float ends = smoothstep(-0.05, 0.13, h) * (1.0 - smoothstep(reach - 0.48, reach, h));
  float feather = smoothstep(0.0, 0.14, uv.x + 0.99);
  float beam = fillw(gap * p_span, 0.27) * ends * feather;
  float poolDist = length(vec2((uv.x - p_shift) / (p_span + 0.41), (h + 0.022) / 0.135));
  float pool = fillw((poolDist - 1.0) * 0.135, 0.16);
  float lit = 1.0 - smoothstep(0.0, 0.93, poolDist);
  vec3 sun = mix(c0, c2, 0.23 + 0.47 * p_heat + 0.22 * lit);
  vec3 col = mix(c1, sun, 0.34 + 0.6 * smoothstep(-0.88, 0.85, pane));
  float a = max(pool * (0.55 + 0.42 * lit), beam * (0.32 + 0.36 * p_heat));
  if (EDGE < 0.2) a = max(pool, fillw(gap * p_span + 0.014 + 0.33 * p_span * (1.0 - ends * feather), 0.12) * step(0.08, ends));
  return vec4(col, a);
}`,
});

export const proofingLoaf = defineShape({
  name: 'proofing-loaf',
  about: 'A soft mound rising from a flat foot with stretched folds and flour freckles.',
  params: { rise: 0.5, radius: 0.47, seed: 0, heat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float height = 0.26 + 0.32 * p_rise;
  vec2 q = vec2(uv.x / (p_radius * (0.87 + 0.13 * p_rise)), (uv.y + 0.38) / height);
  q.x += 0.044 * q.y * sin(6.0 * p_seed);
  float crown = length(vec2(q.x, max(q.y, 0.0))) - 1.0;
  float foot = length(vec2(q.x, min(q.y, 0.0) * height / 0.115)) - 1.0;
  float d = max(crown, foot) * min(height, p_radius) + 0.009 * sin(10.0 * q.x + 4.0 * q.y + p_seed * 6.0);
  float lightSide = smoothstep(-0.22, 1.02, q.y - 0.54 * q.x + 0.28 * p_heat);
  float flour = vnoise(q * vec2(19.0, 13.0) + p_seed * 11.0);
  vec3 dough = mix(c1, c0, 0.34 + lightSide * 0.66);
  dough = mix(dough, c2, lightSide * (0.23 + 0.28 * p_heat) + 0.24 * smoothstep(0.71, 0.89, flour));
  float fold = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i) - 1.0;
    vec2 s = q - vec2(0.41 * k - 0.04, 0.56 - 0.13 * k * k);
    float arc = s.x - 0.35 * s.y + 0.86 * s.y * s.y;
    float cut = length(vec2(arc * 4.4, s.y)) - (0.23 - 0.04 * abs(k));
    fold = max(fold, fillw(cut * 0.12, 0.05));
  }
  dough = mix(dough, c1, 0.78 * fold);
  return vec4(inked(dough, d * 2.1), fillw(d, 0.37));
}`,
});

export const proofingBell = defineShape({
  name: 'proofing-bell',
  about: 'Clear bell jar with a button handle, rolled lip and a sliding curved reflection.',
  params: { radius: 0.63, shine: 0.5, travel: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = p_radius;
  vec2 q = vec2(uv.x, uv.y + 0.15);
  float wall = length(vec2(q.x, max(q.y, 0.0))) - r;
  float edge = stroke(wall, 0.047) * step(-0.42, uv.y);
  float button = length(vec2(q.x, q.y - r - 0.085)) - 0.081;
  float stem = max(abs(q.x) - 0.041, abs(q.y - r - 0.025) - 0.042);
  float handle = min(button, stem);
  float lipY = uv.y + 0.416 + 0.113 * sqrt(max(0.0, 1.0 - q.x * q.x / (r * r)));
  float lip = stroke(lipY, 0.048) * fillw(abs(q.x) - r, 0.04);
  float join = length(vec2(abs(q.x) - r + 0.013, uv.y + 0.423)) - 0.035;
  lip = max(lip, fillw(join, 0.05));
  float mirror = wall + 0.092 + 0.035 * p_travel;
  float stripe = stroke(mirror, 0.064 * p_shine) * step(q.x, -0.12) * smoothstep(-0.05, 0.095, q.y) * (1.0 - smoothstep(0.37, 0.46, q.y));
  float fleck = stroke(mirror + 0.072, 0.023) * step(q.x, -0.12) * smoothstep(0.06, 0.13, q.y) * (1.0 - smoothstep(0.26, 0.31, q.y));
  float glint = max(stripe, fleck);
  float spec = fillw(length(vec2(q.x + 0.023, q.y - r - 0.112)) - 0.024, 0.04);
  vec3 glass = mix(c1, c0, smoothstep(-0.58, 0.62, uv.y - uv.x));
  glass = mix(glass, c2, max(max(glint, spec), lip * smoothstep(-0.3, 0.51, uv.x)));
  float a = max(max(edge, lip), max(fillw(handle, 0.09), glint));
  return vec4(glass, a);
}`,
});
