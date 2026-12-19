import { defineShape } from '../core/define.ts';

/** The three plates use the same paper grain, even when a game switches one off. */
export const petalStain = defineShape({
  name: 'petal-stain',
  about: 'A notched petal contact print with capillary edges and radiating veins.',
  params: { breadth: 0.58, cleft: 0.16, pool: 0.07, veins: 7, grain: 0.5, bend: 0.06, phase: 1, dry: 0, plate: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 paper = uv + vec2(p_phase, 3.7 * p_phase);
  float pulp = vnoise(paper * 8.0);
  float speck = vnoise(paper * 39.0);
  float tooth = 0.62 * pulp + 0.38 * speck;
  float y = uv.y / 0.83;
  float offset = p_bend * (1.0 - y*y);
  float x = (uv.x - offset) / p_breadth;
  float notch = p_cleft * max(0.0, 1.0 - abs(x - 0.06) * 3.1) * smoothstep(0.35, 0.76, y);
  float side = x / max(0.22, 0.78 + 0.39 * y);
  float d = (length(vec2(side, y + notch)) - 1.0) * 0.52;
  d += (tooth - 0.5) * (0.025 + p_grain * 0.105);
  float t = clamp(y * 0.5 + 0.5, 0.0, 1.0);
  float density = 0.55 * tooth + 0.26 * vnoise(paper * 3.5) + 0.19 * (1.0 - t);
  float rim = 1.0 - smoothstep(0.0, p_pool * 1.7, abs(d));
  float load = density * 0.68 + 0.19 * rim + 0.08;
  float edge = d;
  vec3 pigment = mix(c0, c1, smoothstep(0.28, 0.96, 0.55 * pulp + 0.14 * speck + 0.42 * (1.0 - t)));
  pigment = mix(pigment, c2, 0.65 * smoothstep(0.48, 0.96, t + 0.22 * (pulp - 0.5)));
  if (p_plate > 0.5 && p_plate < 1.5) {
    // The wet front deposits more colour at the boundary than in the interior.
    edge = max(d - 0.022, -d - p_pool * (0.48 + pulp));
    load = 0.2 + density * 0.65 + 0.14 * rim;
    pigment = mix(c0, c1, smoothstep(0.18, 0.83, pulp));
  }
  if (p_plate > 1.5) {
    // The fan starts tight at the heel, then curves out into the two lobes.
    float span = 0.025 + t * (1.13 - 0.46 * t);
    float lanes = floor(p_veins * 0.5);
    float s = (x + 0.018 * (pulp - 0.5)) * lanes / span;
    float vein = floor(s + 0.5);
    float width = (0.028 - 0.017 * t) * (1.0 - 0.35 * abs(vein) / lanes);
    float line = abs(s - vein) * span * p_breadth / lanes - max(width, PIXEL * 0.38);
    edge = max(max(line, d + 0.04), max(abs(vein) - lanes - 0.1, t - 0.92 + abs(vein) * 0.04));
    load = 0.3 + density * 0.7 - t * 0.09;
    pigment = mix(c0, c1, smoothstep(0.12, 0.88, t));
  }
  float spread = EDGE > 0.2 ? 0.31 : 0.035;
  float fade = smoothstep(-spread, spread, load - p_dry);
  float coverage = fillw(edge, p_plate > 1.5 ? 0.045 : 0.18);
  if (EDGE > 0.2) fade *= (1.0 - 0.65 * p_dry) * (0.92 + p_grain * 0.52 * (speck - 0.65));
  return vec4(p_plate < 1.5 ? inked(pigment, (d - 0.022) * 2.5) : pigment, coverage * clamp(fade, 0.0, 1.0));
}`,
});
