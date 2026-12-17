import { defineShape } from '../core/define.ts';

export const wetMetalGlare = defineShape({
  name: 'wet-metal-glare',
  about: 'Brushed bevel, specular strip, individual beads and star reflection on one surface.',
  params: { pass: 0, grain: 1, band: 0.2, rows: 3, bead: 0.3, x: 0, rays: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_pass > 2.5) {
    vec2 a = abs(uv - vec2(p_x, 0.0));
    a.y *= 1.12;
    float star = a.x + a.y + 2.7 * sqrt(a.x * a.y) - p_rays;
    float mask = fillw(star * 0.33, 0.1) * smoothstep(0.0, 0.06, p_rays);
    float bloom = EDGE * halo(length(a), 0.36 * p_rays + 0.001);
    return vec4(mix(c1, c2, 1.0 - smoothstep(0.0, 0.32, length(a))), max(mask, bloom));
  }

  vec2 box = abs(uv) - vec2(0.91, 0.36);
  float rim = max(max(box.x, box.y), (box.x + box.y + 0.1) * 0.707);
  float brush = vnoise(vec2(uv.x * 2.0 + p_grain, uv.y * 126.0));
  float lane = uv.x - uv.y * 0.48 - p_x;
  if (p_pass < 0.5) {
    float polish = smoothstep(-0.22, 0.25, uv.y) * 0.35 + 0.22 * brush;
    vec3 metal = mix(c0, c1, polish) * (0.47 + 0.52 * brush);
    metal *= 1.0 - 0.58 * smoothstep(0.02, 0.08, uv.y);
    if (rim > -0.052) metal = uv.y > 0.0 ? c2 : c0;
    return vec4(inked(metal, rim * 2.0), fillw(rim, 0.14));
  }
  if (p_pass < 1.5) {
    float line = abs(lane) / p_band;
    float cut = min(line - 1.0, abs(line - 1.46) - 0.17) + (brush - 0.5) * 0.28;
    vec3 beam = mix(c0, c1, 1.0 - smoothstep(0.18, 0.9, line));
    beam = mix(beam, c2, 1.0 - smoothstep(0.06, 0.34, line));
    return vec4(beam, fillw(max(cut * p_band, rim), 0.13));
  }

  // Fixed beads refract a moving light. Each one carries an inverted lower crescent.
  vec2 grid = uv * p_rows / 0.72 + p_grain;
  vec2 cell = floor(grid);
  float seed = hash21(cell);
  vec2 shift = vec2(hash21(cell + 9.0), hash21(cell + 23.0)) - 0.5;
  float r = p_bead * (0.43 + 0.57 * seed);
  vec2 q = fract(grid) - 0.5 - shift * (0.98 - 2.0 * r);
  vec2 centre = abs(uv - q * 0.72 / p_rows);
  float clearance = min(min(0.86 - centre.x, 0.31 - centre.y), (1.1 - centre.x - centre.y) * 0.707);
  r = min(r, max(0.001, clearance * p_rows / 0.72));
  float d = length(q) - r;
  vec2 n = q / r;
  float lit = 1.0 - smoothstep(0.0, 0.57, abs(lane));
  float shine = 1.0 - smoothstep(0.14, 0.44, length(n - vec2(-0.24, 0.4)));
  float arc = smoothstep(0.4, 0.8, length(n + vec2(0.0, 0.22))) * smoothstep(0.0, 0.54, -n.y);
  vec3 water = mix(c0 * 0.38, c1, clamp(arc + 0.38 * lit, 0.0, 1.0));
  water = mix(water, c2, max(shine, arc * lit));
  return vec4(inked(water, d), fillw(d * 0.72 / p_rows, 0.05) * step(0.06, r));
}`,
});
