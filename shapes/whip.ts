// Whip crack shape: a razor-sharp 8-point supersonic snap star (4 long needle spikes + 4 short diagonal spikes).
// All colours come from c0, c1, c2 (never hard-coded values).
import { defineShape } from '../core/define.ts';

/**
 * A crisp supersonic whip-crack flash star: four razor-pointed concave needles alternating with four
 * shorter diagonal needles around a hot core (c1), shading cleanly into c0 (accent).
 * Cuts cleanly to zero when shrunk below ~1.5 pixels so flat and pixel themes leave no stray dot.
 */
export const whipStar = defineShape({
  name: 'whip-star',
  about: 'A razor-sharp crossed sonic crack star: c1 hot centre, c0 needle spikes, c2 inner rim.',
  params: {
    /** Outer reach of the long needles in quad UV units (keep <= 0.85 so rays and halo stay inside the quad). */
    radius: 0.84,
    /** Core radius fraction of p_radius. */
    core: 0.18,
    /** Concave sharpness of the star spikes (higher is thinner, more needle-like). */
    pinch: 3.0,
    /** Soft-theme halo strength (0..1). */
    bloom: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // Sharp triangle-wave spikes (non-zero slope at every tip -> true pointed needles, never rounded petals).
  float tMain = 1.0 - abs(fract(ang * 0.63661977 + 0.5) * 2.0 - 1.0);
  float tDiag = 1.0 - abs(fract((ang + 0.78539816) * 0.63661977 + 0.5) * 2.0 - 1.0);
  float mainRay = pow(tMain, p_pinch);
  float diagRay = 0.58 * pow(tDiag, p_pinch * 0.9);
  float rayReach = max(mainRay, diagRay);

  float edgeR = p_radius * (p_core + (1.0 - p_core) * rayReach);
  float d = r - edgeR;

  float vis = step(max(1.5 * px, 0.02), p_radius);
  float bodyA = fill(d) * vis;
  float edgeFade = 1.0 - smoothstep(0.84, 0.97, r);
  float haloA = EDGE * 0.48 * p_bloom * halo(max(d, 0.0), 0.13) * vis * edgeFade;
  float a = max(bodyA, haloA);

  float rn = clamp(r / max(p_radius, 0.001), 0.0, 1.0);
  // Crisp c1 core transitioning directly to c0 accent needles (no muddy cross-role blend at tips).
  vec3 col = mix(c1, c0, smoothstep(0.10, 0.42, rn));
  col = mix(col, c2, smoothstep(0.18, 0.34, rn) * (1.0 - smoothstep(0.34, 0.52, rn)) * 0.35);

  // Keep toon ink outlines sleek along narrow needle tips.
  float inkD = d * max(1.0, 0.16 / max(p_radius * 0.26, 0.001));
  return vec4(inked(col, inkD), a);
}`,
});
