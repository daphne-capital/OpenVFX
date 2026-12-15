// A ring that lights up round its circle from one or more starting dots, for a voice assistant waking on a table.
// Use it with space: 'ground'.
import { defineShape } from '../core/define.ts';

/**
 * A waking ring: a dim ring that fills with light round its circle. `sweep` is how far round from each starting dot the
 * light has climbed, 0 to 1 (a dot is lit even at 0); `seeds` starting dots are spaced evenly round the circle and each
 * lights its own share. c2 is the unlit ring, c0 the light and c1 the hot front of it. `warm` (0..1) turns the whole lit
 * ring toward the hot colour, for the moment it is complete. The light's front and its glow are read from the shape's own
 * numbers, so every theme draws it: soft themes bloom, flat themes keep a solid ring with the theme's ink.
 */
export const wakingRing = defineShape({
  name: 'waking-ring',
  about: 'A ring that lights round its circle from starting dots: unlit in c2, lit in c0, hot front in c1.',
  params: { radius: 0.8, width: 0.1, sweep: 0, seeds: 1, dot: 0.02, warm: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = abs(r - p_radius) - p_width * 0.5;
  float turn = fract(atan(uv.x, uv.y) / 6.2831853);
  float sector = fract(turn * max(p_seeds, 1.0));
  float reach = p_sweep + p_dot;
  float lit = 1.0 - smoothstep(reach - 0.012, reach, sector);
  float front = pow(clamp(1.0 - (reach - sector) / 0.25, 0.0, 1.0), 2.0) * lit;
  float heat = max(front, p_warm * 0.6);
  vec3 litRgb = mix(c0, c1, heat);
  vec3 rgb = mix(c2, litRgb, lit);
  float body = fill(d);
  // The glow fades out before the quad's edge, so a wide ring never has its light cut into flat sides.
  // Its ends along the circle taper off, so a half-lit ring has no hard wedge of glow; once the ring is whole it is even.
  float whole = smoothstep(0.9, 1.0, p_sweep);
  float taper = mix(smoothstep(0.0, 0.08, sector) * (1.0 - smoothstep(reach - 0.07, reach, sector)), 1.0, whole);
  float bloom = EDGE * p_bloom * 0.6 * lit * taper * halo(max(d, 0.0), p_width * 2.0 + 0.05) * (1.0 - smoothstep(0.85, 1.0, r));
  // The ink is a fixed share of the quad: on a thin ring it would be all ink, so thin it down with the ring.
  float inkD = d * max(1.0, 0.12 / max(p_width, 1e-4));
  // The glow is always the light's colour, so the edge of a lit stretch never leaves a dark seam in it.
  return vec4(mix(litRgb, inked(rgb, inkD), body), max(body, bloom));
}`,
});
