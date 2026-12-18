import { defineShape } from '../core/define.ts';

/** Evaluate the nearest rod once per fragment. All three passes share its cut and local clock. */
export const prismRodWave = defineShape({
  name: 'prism-rod-wave',
  about: 'Bevelled glass rods, a travelling spectral band and a four-point glint at each crown.',
  params: {
    rods: 9, pitch: 0.55, height: 1.5, thickness: 0.58, arch: 0.38, travel: 0.5,
    breadth: 0.18, glint: 0.36, phase: 0, reach: 2.7, calm: 0, pass: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 xy = uv * p_reach;
  float last = p_rods - 1.0;
  float i = clamp(floor(xy.x / p_pitch + 0.5 * p_rods), 0.0, last);
  float s = i / last;
  float x = xy.x - p_pitch * (i - 0.5 * last);
  float arch = sin(3.141593 * s);
  float cut = 0.965 + 0.035 * sin(i * 3.7 + p_phase);
  float open = smoothstep(0.0, 0.155, U - 0.09 * s * (1.0 - p_calm));
  float close = smoothstep(0.68, 0.96, U + 0.13 * (1.0 - s) * (1.0 - p_calm));
  float show = open * (1.0 - close);
  float h = p_height * cut * (1.0 - p_arch * (1.0 - arch)) * show;
  float w = 0.5 * p_pitch * p_thickness * sqrt(open) * (1.0 - close);
  float a = x / max(w, 0.001);
  float y = xy.y / max(h, 0.001);
  float bevel = min(w, h * 0.42);
  float d = max(abs(x) - w, abs(xy.y) - h + bevel * abs(a) * 0.74);
  float edge = d / p_reach;
  float reveal = EDGE > 0.2 ? smoothstep(0.09, 0.16, show) : step(0.12, show);
  float cover = fillw(edge, w / p_reach) * reveal;
  float side = step(0.24, a);
  float facet = step(0.0, abs(xy.y) - h + bevel * (1.3 - 0.56 * abs(a)));
  float sliver = 1.0 - smoothstep(0.04, 0.15, abs(a + 0.63));
  float face = 0.32 + 0.25 * a - 0.4 * side + 0.17 * y;
  float clock = U - (0.45 + (s - 0.5) * p_travel);
  float tilt = y * 0.078 + 0.012 * a - 0.018 * side;
  float band = (clock - tilt) / p_breadth;
  band = mix(band, 1.55 * (0.5 - s) - tilt * 3.0, p_calm);
  float pulse = 1.0 - smoothstep(0.1, 1.12, abs(band));
  pulse *= mix(1.0, sin(3.141593 * U), p_calm);
  if (p_pass < 0.5) {
    vec3 glass = mix(c0, c1, clamp(face, 0.0, 1.0));
    glass = mix(glass, c2, 0.16 * facet + 0.18 * sliver);
    glass *= 0.55 + 0.2 * facet + 0.21 * sliver + 0.24 * pulse;
    return vec4(inked(glass, edge * 4.0), cover);
  }
  if (p_pass < 1.5) {
    vec3 spectrum = mix(c0, c1, smoothstep(-0.83, -0.08, band));
    spectrum = mix(spectrum, c2, smoothstep(0.04, 0.65, band));
    spectrum *= 0.96 - 0.26 * side + 0.28 * sliver + 0.23 * facet;
    float light = EDGE > 0.2 ? pulse : smoothstep(0.26, 0.32, pulse);
    float spill = EDGE * 0.28 * pulse * halo(max(0.0, edge), 0.86 * w / p_reach + 0.001);
    return vec4(spectrum, max(cover * light, spill * show));
  }
  float peak = 1.0 - smoothstep(0.0, 0.13, abs(clock - 0.078));
  peak = mix(peak, 0.6 * sin(3.141593 * U), p_calm);
  vec2 q = abs(vec2(x, xy.y - h)) * vec2(1.0, 0.72);
  float r = p_glint * p_pitch * peak * show;
  float star = q.x + q.y + 6.0 * q.x * q.y / max(r, 0.001) - r;
  float gleam = fillw(star / p_reach, 0.05) * smoothstep(0.001, 0.025, r);
  float ray = (1.0 - smoothstep(0.006, 0.027, abs(clock - tilt))) * show;
  ray *= (1.0 - p_calm) * cover;
  if (EDGE < 0.2) ray = step(0.5, ray);
  return vec4(mix(c0, c1, 0.42 * side), max(gleam, ray) * smoothstep(0.12, 0.38, show));
}`,
});
