// A line of stamping feet and the rings they send across the floor. Drawn by heal.maori.
import { defineShape } from '../core/define.ts';

/**
 * A row of up to eight sources along the quad's x axis, centred, `spacing` apart. Each source has a round pad and a
 * disc of rolling ring; only the outline of the discs' union is drawn, so neighbours join into one rolling front with a
 * scalloped edge that smooths out as it grows.
 * `ring` and `pad` switch the two on (0 or 1). radius, width, pad radius and spacing are fractions of the quad's
 * half-size. c0 is the ring's outer edge, c1 its inner edge, c2 the pad.
 */
export const stampLine = defineShape({
  name: 'stamp-line',
  about: 'A row of stamping pads with a ring rolling out of each. c0 and c1 the ring, c2 the pads.',
  params: { count: 5, spacing: 0.2, radius: 0.5, width: 0.06, padSize: 0.05, ring: 1, pad: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float discD = 1e3;
  float padD = 1e3;
  for (int i = 0; i < 8; i++) {
    float on = step(float(i) + 0.5, p_count);
    vec2 q = uv - vec2((float(i) - 0.5 * (p_count - 1.0)) * p_spacing, 0.0);
    float r = length(q);
    discD = min(discD, mix(1e3, r - p_radius, on));
    padD = min(padD, mix(1e3, r - p_padSize, on));
  }
  // The edge of the union of the discs: neighbours' rings join into one front.
  float ringD = abs(discD) - p_width * 0.5;
  float aRing = p_ring * max(fill(ringD), EDGE * 0.45 * p_bloom * halo(max(ringD, 0.0), p_width * 1.5 + 0.02));
  float aPad = p_pad * fill(padD);
  // The ink outline is a fixed share of the quad: scaling the distance keeps it to a sliver of a thin band.
  float inkR = ringD * max(1.0, 0.12 / max(p_width, 1e-4));
  vec3 ringCol = inked(mix(c1, c0, clamp(discD / max(p_width, 0.001) + 0.5, 0.0, 1.0)), inkR);
  vec3 padCol = inked(c2, padD);
  float a = max(aRing, aPad);
  return vec4(aPad > aRing ? padCol : ringCol, a);
}`,
});
