// Consecrated ground area ring with four cardinal ticks for holy area spells. Use with space: 'ground'.
import { defineShape } from '../core/define.ts';

/**
 * A clean consecrated ground boundary: c0 outer ring and soft pool, c1 inner rim highlight, c2 four cardinal ticks.
 * Thinning `width` and `ticks` to 0 removes it cleanly on flat and pixel themes with no translucent ghosts.
 */
export const holyArea = defineShape({
  name: 'holy-area',
  about: 'A ground area ring with four cardinal ticks for holy spells: c0 ring and pool, c1 inner highlight, c2 cardinal ticks.',
  params: { radius: 0.85, width: 0.055, ticks: 0.12, pool: 0.22, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float w = p_width * 0.5;
  float dr = r - p_radius;
  float dRing = abs(dr) - w;

  // Four cardinal ticks sitting across the boundary at +/-x and +/-y.
  vec2 aq = abs(uv);
  float major = max(aq.x, aq.y);
  float minor = min(aq.x, aq.y);
  float tHalf = p_ticks * 0.5;
  float tThick = max(w * 0.9, 0.0001);
  float dTick = max(abs(major - p_radius) - tHalf, minor - tThick);

  float ringGate = step(0.7 * px, w);
  float tickGate = step(0.7 * px, tHalf) * ringGate;
  float ringA = stroke(dr, max(w, 0.75 * PIXEL)) * ringGate;
  float tickA = fillw(dTick, max(p_ticks, 0.05)) * tickGate;
  float solidA = max(ringA, tickA);

  float edgeFade = 1.0 - smoothstep(0.9, 1.0, r);
  float glowA = EDGE * p_bloom * 0.35 * halo(max(dRing, 0.0), p_width * 2.0 + 0.04) * edgeFade * ringGate;
  float rise = smoothstep(0.0, max(p_radius, 0.01), r);
  float poolA = EDGE * p_pool * fill(r - p_radius) * (0.2 + 0.8 * rise * rise);
  float cov = max(solidA, max(glowA, poolA));

  // Proportional ink so thin rings never turn all-ink on toon.
  float inkD = dRing * max(1.0, 0.12 / max(w, 0.0001));
  vec3 ringRgb = inked(mix(c1, c0, step(0.0, dr)), inkD);
  vec3 tickRgb = inked(c2, dTick * max(1.0, 0.12 / max(tThick, 0.0001)));
  vec3 solidRgb = mix(ringRgb, tickRgb, step(dTick, dRing) * tickGate);
  vec3 softRgb = mix(c0, c1, 0.35);
  vec3 finalRgb = mix(softRgb, solidRgb, clamp(solidA / max(cov, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, cov);
}`,
});
