// Shapes for the night-city traffic effect: a pair of tail lamps and a lit crosswalk.
import { defineShape } from '../core/define.ts';

/**
 * Two round tail lamps side by side across the quad's y axis, hot in the middle, each with its own soft halo. Turn the
 * quad to the car's heading and the pair sits square across its back.
 */
export const taillamps = defineShape({
  name: 'taillamps',
  about: 'A pair of round lamps, c1 hot at the middle fading to c0 at the rim. gap is how far each sits from the centre and radius its size, as fractions of the quad half-size.',
  params: { gap: 0.3, radius: 0.12, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r1 = length(uv - vec2(0.0, p_gap));
  float r2 = length(uv + vec2(0.0, p_gap));
  float r = min(r1, r2);
  float d = r - p_radius;
  float a = max(fill(d), EDGE * 0.6 * p_bloom * halo(max(d, 0.0), 0.2));
  return vec4(inked(mix(c1, c0, smoothstep(0.0, p_radius, r)), d), a);
}`,
});

/**
 * A zebra crossing seen from above: bars that run along the road's direction (the quad's x axis), stacked across it.
 * Bars alternate c0 and c1, and light up toward c2 and lengthen with `lit`, so a crossing can answer each car that passes over it.
 */
export const zebra = defineShape({
  name: 'zebra',
  about: 'Stripes of a crossing, stacked across the quad. bars is how many, len their half-length and span the half-width of the whole crossing, as fractions of the quad half-size; lit 0..1 lights and lengthens them.',
  params: { bars: 5, len: 0.8, span: 0.8, fat: 0.5, lit: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float n = max(p_bars, 1.0);
  float pitch = 2.0 * p_span / n;
  float k = clamp(floor((uv.y + p_span) / pitch), 0.0, n - 1.0);
  float cy = (k + 0.5) * pitch - p_span;
  float h = pitch * 0.5 * p_fat;
  float L = p_len * mix(0.62, 1.0, p_lit);
  float d = max(abs(uv.x) - L, abs(uv.y - cy) - h);
  float inkD = d * max(1.0, 0.1 / max(h, 1e-4));
  float lamp = mix(0.75, 1.0, p_lit);
  float soft = step(0.2, EDGE);
  float a = max(fill(d) * mix(1.0, lamp, soft), EDGE * 0.4 * p_bloom * p_lit * halo(max(d, 0.0), 0.12));
  return vec4(inked(mix(mix(c0, c1, mod(k, 2.0)), c2, 0.55 * p_lit), inkD), a);
}`,
});
