// Shapes for ambient.traps: a square-cornered flagstone seen from above, and the thin band round its edge.
import { defineShape } from '../core/define.ts';

/**
 * A rounded-square slab seen from above: c0 the stone face, c1 its lit edge, c2 a worn spot at the middle where the
 * weight came down (`press`, 0 for none). half and round are fractions of the quad's half-size; bevel is how wide the
 * lit edge is, as a share of half.
 */
export const flagstone = defineShape({
  name: 'flagstone',
  about: 'A rounded-square slab: c0 face, c1 lit edge, c2 a worn spot at the middle. half, round and bevel are fractions of the quad half-size.',
  params: { half: 0.6, round: 0.1, bevel: 0.16, press: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(p_half - p_round);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  float edge = smoothstep(-p_bevel * p_half, 0.0, d);
  float wear = (1.0 - smoothstep(0.0, 0.7 * p_half, length(uv))) * p_press;
  vec3 face = mix(mix(c0, c2, wear), c1, edge * 0.85);
  return vec4(inked(face, d), fill(d));
}`,
});

/**
 * A thin square-cornered band: a rim of light, or with shade near 1 the dark gap a sunk stone leaves. c0 outer half,
 * c1 inner half. shade multiplies the colour toward black (1 keeps it). half, round and width are fractions of the
 * quad's half-size; width is the band's thickness and is what a flat theme thins.
 */
export const flagstoneRim = defineShape({
  name: 'flagstone-rim',
  about: 'A rounded-square line: c0 outer half, c1 inner half, shade darkens both toward black. half, round and width are fractions of the quad half-size.',
  params: { half: 0.7, round: 0.1, width: 0.1, bloom: 1, shade: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(p_half - p_round);
  float s = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - p_round;
  float d = abs(s) - p_width * 0.5;
  float a = max(fill(d), EDGE * 0.55 * p_bloom * halo(max(d, 0.0), p_width * 1.6 + 0.02));
  float inkD = d * max(1.0, 0.12 / max(p_width, 1e-4));
  vec3 col = mix(c0, c1, clamp(-s / max(p_width, 0.001) + 0.5, 0.0, 1.0));
  return vec4(inked(col * (1.0 - 0.8 * p_shade), inkD), a);
}`,
});
