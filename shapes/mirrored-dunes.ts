import { defineShape } from '../core/define.ts';

/** Fold one crescent across its spine, then repeat it in the neighbouring sectors. */
export const duneFan = defineShape({
  name: 'mirrored-dune-fan',
  about: 'Crescent sand ridges with tapered horns, fluted windward slopes and a steep slip face.',
  params: {
    sectors: 8, rows: 3.5, span: 0.88, curl: 0.38, breadth: 0.8, lip: 0.1,
    phase: 0, seed: 0, turn: 0, layer: 0, relief: 0.5,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float halfArc = 3.14159265 / p_sectors;
  float angle = atan(uv.y, uv.x + 0.00001) - p_turn;
  float arc = abs(mod(angle + halfArc, 2.0 * halfArc) - halfArc);
  float x = arc / (halfArc * p_span);
  float flank = min(x, 1.0);
  vec2 sand = vec2(flank * 2.6, r * 8.0 + p_seed);
  float ripple = vnoise(sand) - 0.5;
  // The horns lead the middle. Each successive ridge emerges at the eye and
  // narrows again before reaching the far edge, without a circular hard cut.
  float bend = p_curl * flank * flank * smoothstep(0.06, 0.44, r)
    * (1.0 + 0.24 * sin(r * 10.0 + p_seed));
  float wave = (r - 0.08) * p_rows - bend - 0.105 * ripple - p_phase;
  float across = fract(wave + 0.59) - 0.59;
  float shore = 0.89 - 0.12 * flank * flank + 0.052 * ripple;
  float envelope = smoothstep(0.095, 0.23, r) * (1.0 - smoothstep(shore - 0.13, shore + 0.012, r));
  float breadth = p_breadth * (1.0 - pow(flank, 2.4)) * envelope;
  float inside = max((x - 1.0) * r * halfArc, max(0.055 - r, r - 0.955));
  float lo = -0.52 * breadth;
  float hi = 0.32 * breadth;
  float grit = hash21(floor(vec2(arc * r, r) * 155.0) + p_seed);
  float slope = clamp(-across / max(breadth * 0.52, 0.001), 0.0, 1.0);
  vec3 paint = mix(c0, c1, 0.22 + 0.62 * smoothstep(0.0, 0.35, across));
  paint *= 0.56 + 0.23 * flank + 0.13 * grit;
  if (p_layer > 0.5) {
    hi = 0.01 * breadth;
    float comb = sin(92.0 * across + ripple * 4.5);
    paint = mix(c0, c1, slope * slope * 0.75);
    paint = mix(paint, c2, 0.16 * (1.0 - slope));
    paint *= 0.98 - 0.26 * slope + p_relief * (0.18 * (grit - 0.5) + 0.1 * comb);
  }
  if (p_layer > 1.5) {
    lo = -p_lip * breadth * (0.85 + 0.45 * ripple);
    hi = 0.035 * breadth;
    paint = mix(c0, c1, smoothstep(0.25, 0.95, flank) * 0.64 + grit * 0.28);
  }
  float dist = max(inside, max(lo - across, across - hi) / p_rows);
  float coverage = fillw(dist, 0.075) * smoothstep(0.001, 0.045, breadth);
  if (p_layer < 0.5) {
    float bed = max(max(0.095 - r, r - shore), (x - 0.94) * r * halfArc);
    float lee = smoothstep(0.0, 0.16, dist);
    paint = mix(paint, c1 * (0.52 + grit * 0.14), lee);
    dist = min(dist, bed);
    coverage = max(coverage, fillw(bed, 0.13));
    paint = inked(paint, dist * 4.0);
  }
  return vec4(paint, coverage);
}`,
});
