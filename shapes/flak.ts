// Shapes for explosion.air-burst: a razor-sharp jagged flak detonation star (`flakStar`) and a delicate
// un-inked mid-air pressure wave ring (`flakRing`) that stays crisp in toon and pixel themes without turning
// into a thick ink hoop or broken pixel dots.
import { defineShape } from '../core/define.ts';

export const flakStar = defineShape({
  name: 'flak-star',
  about:
    'A razor-sharp jagged detonation star with alternating primary and secondary needle rays for an airborne flak flash.',
  params: {
    /** Outer reach of the longest rays, in quad uv units (kept under 0.82 so halo never clips the quad). */
    radius: 0.78,
    /** Number of primary needle rays around the burst. */
    rays: 6,
    /** Sharpness exponent of each ray: higher makes thinner needles. */
    sharp: 2.6,
    /** Inner core radius as a fraction of the outer radius. */
    core: 0.24,
    /** Asymmetric length variation across rays, 0..0.7. */
    jitter: 0.38,
    /** Soft outer light halo strength on glowing themes. */
    bloom: 0.8,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float turn = fract(atan(uv.y, uv.x) / 6.2831853 + PLAY);
  float n = max(3.0, floor(p_rays + 0.5));
  float seedTag = floor(PLAY * 97.0);

  // Primary jagged needle rays.
  float idxA = floor(turn * n);
  float triA = 1.0 - abs(fract(turn * n) - 0.5) * 2.0;
  float lenA = 1.0 - p_jitter * hash21(vec2(idxA, seedTag));
  float rayA = pow(max(0.0, triA), p_sharp) * lenA;

  // Offset shorter secondary spikes between the primary rays for a crisp ordnance burst silhouette.
  float turnB = fract(turn + 0.5 / n);
  float idxB = floor(turnB * n);
  float triB = 1.0 - abs(fract(turnB * n) - 0.5) * 2.0;
  float lenB = 0.68 - 0.35 * p_jitter * hash21(vec2(idxB + 19.0, seedTag));
  float rayB = pow(max(0.0, triB), p_sharp * 1.15) * lenB;

  float reach = max(p_core, mix(p_core, 1.0, max(rayA, rayB))) * p_radius;
  float d = r - reach;

  float rn = clamp(r / max(p_radius, 0.01), 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(p_core * 0.45, p_core * 1.45, rn));
  col = mix(col, c2, smoothstep(0.45, 0.92, rn));

  float body = fill(d);
  float aura = EDGE * 0.52 * p_bloom * halo(max(d, 0.0), 0.14);
  return vec4(inked(col, d), max(body, aura));
}`,
});

export const flakRing = defineShape({
  name: 'flak-ring',
  about:
    'A clean thin mid-air shockwave ring drawn without ink outlines so thin lines keep their colour in flat themes.',
  params: {
    /** Ring radius in quad uv units. */
    radius: 0.72,
    /** Half-width of the ring line in quad uv units. */
    width: 0.035,
    /** Soft outer glow strength on glowing themes. */
    bloom: 0.5,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  float w = max(p_width, 0.001);
  float line = stroke(d, w);
  float aura = EDGE * 0.42 * p_bloom * halo(max(abs(d) - w, 0.0), w * 2.4 + 0.03);
  float inside = clamp(0.5 - d / (2.0 * w), 0.0, 1.0);
  vec3 col = mix(c0, c1, inside * 0.65);
  return vec4(col, max(line, aura));
}`,
});
