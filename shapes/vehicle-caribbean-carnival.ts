// The wooden template a carnival costume wire is bent round: a row of pegs marking a wing silhouette.
// Both the peg shader and the wire effect share PEGS so the wire wraps the exact peg positions.
import { defineShape } from '../core/define.ts';

/**
 * Where the pegs stand, as a share of one wing's span (x) and height (y), with the spine on x = 0.
 * The wire starts on the spine halfway between the last peg and the first, runs round all eight pegs
 * in order, and closes back on the spine.
 */
export const PEGS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.55, 0.04],
  [0.95, 0.22],
  [0.78, 0.46],
  [1, 0.68],
  [0.62, 0.89],
  [0.22, 1],
  [0, 0.82],
];

export const templatePegs = defineShape({
  name: 'template-pegs',
  about: 'Round wooden template pegs marking a wing silhouette, mirrored across the spine when mirror > 0.5.',
  params: { kx: 0.8, ky: 1.6, bx: 0, by: -0.8, rad: 0.06, mirror: 1, open: 1, scale: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 pg[8] = vec2[8](
    vec2(0.000, 0.000),
    vec2(0.550, 0.040),
    vec2(0.950, 0.220),
    vec2(0.780, 0.460),
    vec2(1.000, 0.680),
    vec2(0.620, 0.890),
    vec2(0.220, 1.000),
    vec2(0.000, 0.820)
  );
  float sx = (p_mirror > 0.5 && uv.x < 0.0) ? -1.0 : 1.0;
  float best = 100.0;
  float bestRad = 0.0;
  vec2 at = vec2(0.0);
  float minR = max(0.005, PIXEL * 0.55);
  for (int i = 0; i < 8; i++) {
    float pop = clamp((p_open * 10.0 - float(i) * 0.55) / 2.2, 0.0, 1.0);
    float easePop = 1.0 - (1.0 - pop) * (1.0 - pop);
    float r = p_rad * p_scale * easePop;
    float rDraw = max(r, PIXEL * 1.05);
    vec2 c = vec2(pg[i].x * p_kx * sx + p_bx, pg[i].y * p_ky + p_by);
    float d = r > minR ? length((uv - c) * vec2(ASPECT, 1.0)) - rDraw : 100.0;
    float pick = step(d, best);
    at = mix(at, c, pick);
    bestRad = mix(bestRad, r > minR ? rDraw : 0.0, pick);
    best = min(best, d);
  }
  vec2 rel = (uv - at) * vec2(ASPECT, 1.0);
  float dist = length(rel);
  float lit = clamp(0.5 - 0.5 * dot(normalize(rel + vec2(0.0001)), vec2(-0.7, 0.7)), 0.0, 1.0);
  // Subtle brass pin cap at the centre of each peg in c2, body shaded between c0 and c1.
  float pin = 1.0 - smoothstep(bestRad * 0.25, bestRad * 0.46, dist);
  vec3 body = mix(c0, c1, 0.32 + 0.65 * lit);
  vec3 col = mix(body, c2, pin * 0.68);
  float inkD = best * max(1.0, 0.14 / max(bestRad, 0.01));
  float a = step(minR, bestRad) * fillw(best, max(bestRad * 2.4, PIXEL * 2.0));
  return vec4(inked(col, inkD), a);
}`,
});
