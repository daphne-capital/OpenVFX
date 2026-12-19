import { defineShape } from '../core/define.ts';

// All coats use the same polar coordinates. Only the near edge carries runs down the outside wall.
export const rimCoat = defineShape({
  name: 'drying-rim-coat',
  about: 'A rolled lip with pinned syrup, a retreating meniscus and a granular tide mark.',
  params: { layer: 0, phase: 1, dry: 0, band: 0.15, depth: 0.55, run: 0.16, count: 5, grain: 1, tint: 0, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(1.0, p_depth);
  float r = length(q);
  vec2 n = q / max(r, 0.001);
  float face = dot(n, vec2(-0.56, 0.83));
  float lip = 0.77;
  if (p_layer < 0.5) {
    float wall = length(vec2(uv.x, (uv.y + 0.09 * p_open) / p_depth));
    float bevel = abs(r - lip) - 0.101 * p_open;
    float edge = max(wall - lip - 0.10 * p_open, lip - r);
    float d = min(bevel, edge);
    vec3 enamel = mix(c0, c1, 0.33 + 0.23 * face);
    enamel = mix(enamel, c2, 0.54 * smoothstep(0.035, 0.009 + 0.035, 0.07 - abs(r - lip - 0.058)));
    vec3 col = mix(c0 * 0.53, enamel, 1.0 - smoothstep(-0.01, 0.005, bevel));
    return vec4(inked(col, d * 2.9), fillw(d, 0.13));
  }
  vec2 key = vec2(p_phase, 2.3 * p_phase);
  float tide = vnoise(n * 4.5 + key);
  float tooth = vnoise(n * 17.0 - key);
  float grains = vnoise(uv * 56.0 + key);
  float dry = smoothstep(0.0, 1.0, p_dry * 1.50 - 0.32 * tide - 0.18 * tooth);
  float outer = lip + 0.036 + 0.063 * (tide - 0.5) + 0.024 * (tooth - 0.5);
  float width = p_band * (0.61 + 0.69 * tide + 0.26 * tooth);
  float rough = (grains - 0.5) * p_grain * 0.048;
  float mark = outer - r;
  float base = width * (0.69 + 0.34 * tooth + 0.13 * tide) * p_open;
  float wetWidth = p_band * (0.75 + 0.65 * tide + 0.055 * tooth);
  float film = mix(wetWidth * 1.55, width * 0.28, dry) * p_open;
  vec3 honey = c0;
  vec3 low = mix(0.40 * c0, c1, p_tint);
  vec3 high = mix(0.78 * c0 + 0.22 * c2, c2, p_tint);
  if (p_layer < 1.5) {
    float d = max(-mark, mark - base - rough * dry);
    float fleck = smoothstep(0.37, 0.69, grains + 0.25 * (tooth - 0.5));
    float pits = smoothstep(0.62, 0.79, grains) * smoothstep(0.22, 0.64, tooth);
    d = max(d, (pits * dry * p_grain - 0.83) * 0.13);
    vec3 pigment = mix(low, honey, 0.48 + 0.48 * fleck);
    pigment = mix(pigment, high, smoothstep(0.54, 0.86, grains) * dry * p_tint);
    return vec4(inked(pigment, d * 5.0), fillw(d, 0.045));
  }
  if (p_layer < 2.5) {
    float d = max(0.012 - mark, mark - film);
    d = max(d, (dry - 0.91) * 0.35);
    float x = mark / max(film, 0.001);
    vec3 syrup = mix(low, honey, smoothstep(0.05, 0.42, x));
    syrup = mix(syrup, high, smoothstep(0.45, 0.83, x) * (0.58 + 0.32 * face));
    syrup = mix(syrup, low, smoothstep(0.86, 1.0, x));
    return vec4(inked(syrup, d * 3.8), fillw(d, 0.09));
  }
  if (p_layer < 3.5) {
    float shine = abs(mark - 0.73 * film) - 0.016 * (1.0 - dry) * p_open;
    shine = max(shine, 0.09 * (0.58 + dry - abs(face) * 0.65 - tooth * 0.57));
    float bead = abs(mark - 0.28 * film) - 0.009 * p_open;
    bead = max(bead, 0.10 * (0.68 + dry - tide));
    return vec4(c0, fillw(min(shine, bead), 0.025));
  }
  float dist = 2.0;
  float wet = 0.0;
  float glint = 0.0;
  for (int i = 0; i < 8; i++) {
    float j = float(i);
    if (j < p_count) {
      float h = hash21(vec2(j * 4.71 + 2.5, p_phase + sin(j * 3.6)));
      float a = (j + 0.14 + 0.72 * h) / p_count * 2.34 - 1.17;
      vec2 root = vec2(0.785 * sin(a), -0.785 * p_depth * cos(a));
      float set = smoothstep(0.15, 0.96, p_dry + 0.19 * h);
      float len = p_run * (0.35 + 0.65 * h) * (1.0 - 0.29 * set) * p_open;
      float w = p_band * (0.15 + 0.12 * h) * (1.0 - 0.39 * set) * p_open;
      vec2 v = uv - root;
      v.x -= 0.12 * sin(a) * min(-v.y, len);
      float stem = length(vec2(v.x, v.y + clamp(-v.y, 0.0, len))) - w * 0.75;
      v.y += len;
      float drop = length(v) - w * (1.23 - 0.24 * set);
      float d = min(stem, drop) - 0.009 * max(0.0, 1.0 - abs(stem - drop) / 0.025);
      if (d < dist) {
        dist = d + rough * 0.26 * set;
        wet = (1.0 - set) * (0.8 - 0.14 * v.x / max(w, 0.001)) + 0.26 * grains;
        glint = (1.0 - set) * fillw(length(v - w * vec2(-0.32, 0.27)) - w * 0.36, 0.016);
      }
    }
  }
  vec3 resin = mix(mix(low, honey, clamp(wet, 0.0, 1.0)), high, glint);
  return vec4(inked(resin, dist * 4.0), fillw(dist, 0.04));
}`,
});
