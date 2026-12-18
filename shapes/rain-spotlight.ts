import { defineShape } from '../core/define.ts';

// Work in the cone's moving cross section. At its foot the half-width is
// exactly the projected radius; at its head it is the width of the lens.
export const rainShaft = defineShape({
  name: 'rain-shaft',
  about: 'A pivoting shaft of light with a narrow lens and streaks of brighter haze.',
  params: { offset: 0, foot: 0.4, lens: 0.06, iris: 1, phase: 0, haze: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (0.9 - uv.y) / 1.8;
  float y = clamp(t, 0.0, 1.0);
  float w = mix(p_lens, p_foot, y) * p_iris;
  float x = uv.x - y * p_offset;
  float q = x / max(0.001, w);
  float edge = abs(x) - w;
  float d = max(edge, max(-t, t - 1.0) * 1.8);
  float ray = abs(q - 0.37 * sin(p_phase));
  float sheen = 1.0 - smoothstep(0.0, 0.27, ray);
  float rim = 1.0 - smoothstep(0.0, 0.12, abs(abs(q) - 0.94));
  vec3 body = mix(c1, c0, 0.24 + 0.65 * (1.0 - y));
  if (EDGE < 0.2) {
    float gap = min(abs(q + 0.65) - 0.065, abs(q - 0.74) - 0.035);
    d = max(d, -gap * w);
    body = mix(c1, c0, step(abs(q - 0.13 * sin(p_phase)), 0.32 + p_haze * 0.34));
    body = mix(body, c2, 0.7 * step(0.95, abs(q)) + 0.3 * step(y, 0.18));
    return vec4(inked(body, d * 4.0), fillw(d, 0.14) * step(0.005, p_iris));
  }
  float fog = p_haze * (0.76 - 0.46 * y + 0.26 * sheen) + 0.21 * rim;
  vec3 rgb = mix(body, c2, 0.37 * sheen + 0.38 * rim + 0.24 * (1.0 - y));
  return vec4(rgb, fillw(d, 0.34) * fog * p_iris);
}`,
});

export const rainProjection = defineShape({
  name: 'rain-projection',
  about: 'A pool of reflected light cut by a spinning five-point stage mask.',
  params: { phase: 0, star: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) - p_phase;
  float sector = abs(mod(a + 0.62831853, 1.25663706) - 0.62831853);
  // Perpendicular distance to the line from a star tip to its adjacent notch.
  float cut = dot(r * vec2(cos(sector), sin(sector)) - vec2(0.8, 0.0), vec2(0.324, 0.946));
  float d = mix(r - 0.8, cut, p_star);
  float edge = stroke(d + 0.055, 0.056);
  float glint = smoothstep(0.36, 0.94, cos(2.0 * a + 0.4));
  vec3 rgb = mix(c0, c1, smoothstep(0.05, 0.76, r));
  rgb = mix(rgb, c2, edge * (0.63 + 0.37 * glint));
  float coverage = fillw(d, 0.28);
  if (EDGE < 0.2) return vec4(inked(rgb, d * 2.4), coverage);
  return vec4(rgb, max(coverage * (0.86 - 0.46 * r + 0.37 * edge), 0.32 * halo(max(d, 0.0), 0.13)));
}`,
});
