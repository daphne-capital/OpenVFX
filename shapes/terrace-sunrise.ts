import { defineShape } from '../core/define.ts';

/** All passes use the same bank contours so the moving reflection fits the flooded shelves. */
export const terraceSunrise = defineShape({
  name: 'terrace-sunrise',
  about: 'A low sun above stepped pools, with a separate advancing reflection on the lip of each bank.',
  params: { pass: 0, rows: 5, bend: 1, depth: 1, sun: 0.24, x: 0, rise: 0, front: 0, phase: 0, breadth: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 sky = uv - vec2(p_x, 0.19 + p_rise);
  float r = length(sky);
  if (p_pass < 0.5) {
    float d = r - p_sun;
    float disc = d;
    vec3 face = mix(c0, c1, smoothstep(-0.75, 0.85, sky.y / p_sun));
    return vec4(inked(face, disc * 2.5), fillw(disc, 0.25));
  }
  if (p_pass < 1.5) {
    float a = atan(sky.y, sky.x + 0.00001);
    float ray = pow(max(0.0, cos(a * 14.0 + 0.2)), 3.0);
    float reach = p_sun * (1.22 + 0.52 * ray);
    float d = max(max(r - reach, p_sun * 1.09 - r), 0.23 - uv.y);
    float haze = halo(max(0.0, r - p_sun), p_sun * 0.74) * smoothstep(0.2, 0.28, uv.y);
    return vec4(mix(c0, c1, ray), max(fillw(d, 0.13), EDGE * haze * 0.48));
  }

  float stepY = 1.02 * p_depth / p_rows;
  float area = 1.0;
  float pool = 1.0;
  vec3 soil = c0;
  vec3 reflected = c0;
  for (int i = 0; i < 7; i++) {
    float row = float(i);
    float hidden = step(p_rows, row);
    float t = min(1.0, row / (p_rows - 1.0));
    float centre = 0.095 * sin(4.7 * t + p_phase) + 0.09 * (t - 0.5);
    float span = 0.47 + 0.38 * sin(0.28 + 2.1 * t);
    float x = (uv.x - centre) / span;
    float bank = 0.25 - row * stepY + p_bend * (0.066 * sin(4.4 * uv.x + 3.8 * t + p_phase)
      + 0.037 * sin(8.4 * uv.x - 2.2 * t) + 0.078 * x * x);
    float y = bank - uv.y;
    float curl = pow(min(abs(x), 1.0), 6.0);
    float endCap = mix((abs(x) - 1.0) * span, 1.0, hidden);
    float thickness = t < 1.0 ? 1.78 - 1.24 * curl : 1.20 - 0.68 * curl;
    float wall = max(endCap, max(-y + curl * stepY * 0.32, y - stepY * thickness));
    area = min(area, wall);
    if (wall < 0.015) {
      float ledge = 1.0 - smoothstep(0.44, 0.52, y / stepY);
      float rock = 0.36 + 0.16 * cos(x * 5.0 + row) + 0.16 * y / stepY;
      soil = mix(c0 * rock, mix(c1, c2, 0.3 + 0.2 * x) * 0.7, ledge);
    }
    // A wider, later swath on each lower pool, starting below the sun.
    float lag = abs(uv.x - p_x) * 0.36;
    float age = p_front - t - lag;
    float light = smoothstep(-0.20, 0.04, age);
    float flare = 1.0 - smoothstep(0.02, 0.42, abs(age));
    float halfBand = stepY * p_breadth * (0.38 + 0.18 * flare) * light;
    float edge = max(endCap + 0.02, abs(y - stepY * (0.26 + 0.15 * curl)) - halfBand * (1.0 - curl) + 0.05 * (1.0 - light));
    if (edge < pool) {
      pool = edge;
      float gleam = 1.0 - smoothstep(0.02, 0.22 + 0.15 * t, abs(uv.x - p_x + 0.04 * sin(17.0 * x + row)));
      float lip = smoothstep(0.15, 0.26, y / stepY);
      float ripple = smoothstep(0.66, 0.92, sin(36.0 * x + row)) * (1.0 - smoothstep(0.02, 0.08, abs(y / stepY - 0.32)));
      reflected = mix(mix(c1, c0, 0.48 + 0.52 * lip), c2, max(ripple, gleam * (0.38 + 0.62 * flare)));
    }
  }
  if (p_pass < 2.5) return vec4(inked(soil, area * 2.0), fillw(area, 0.16));
  return vec4(reflected, fillw(pool, 0.09));
}`,
});
