// A jagged crack along the ground that heats up from its middle outward: the lava vent opening.
import { defineShape } from '../core/define.ts';

/**
 * A crack along x. The quad is wide and about a unit tall: `reach` is how much of the quad's width the crack spans,
 * `width` its opening as a share of the quad's half-height, `heat` how far the glow has crept out from the middle
 * (0 is a cold dark seam, 1 white-hot along its whole length) and `wander` how crooked the seam is. Cold rock is
 * the deep shade `c2`, the heat is `c0` and the hottest middle of the seam `c1`.
 */
export const fissure = defineShape({
  name: 'ambient-crack',
  about: 'A jagged ground crack that glows hotter from its middle outward: a volcanic vent or a lava seam.',
  params: { reach: 1, width: 0.1, heat: 0, wander: 1, bloom: 1 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float ax = abs(x);
  float reach = max(p_reach, 0.05);
  float along = clamp(ax / reach, 0.0, 1.0);
  // A crooked centre line: two octaves of value noise, fixed for the whole play.
  float yc = ((vnoise(vec2(x * 3.2 + PLAY * 17.0, 1.7)) - 0.5) * 0.34
            + (vnoise(vec2(x * 9.0 + PLAY * 11.0, 4.2)) - 0.5) * 0.12) * p_wander * (1.0 - along * 0.5);
  // The seam is open in the middle and pinches shut at both ends; where it is still closed nothing is drawn.
  float open = pow(clamp(1.0 - along, 0.0, 1.0), 0.55);
  float w = p_width * open;
  float d = abs(uv.y - yc) - w;
  // Heat spreads out from the middle: a front at heat * 1.25 reach, with a flicker running along the seam.
  float flick = 0.8 + 0.2 * vnoise(vec2(x * 5.0 - T * 4.0, T * 2.0 + PLAY * 9.0));
  float lit = clamp((p_heat * 1.3 - along * 0.9) * 2.2, 0.0, 1.0) * flick;
  float inner = 1.0 - clamp(abs(uv.y - yc) / max(w, 0.003), 0.0, 1.0);
  vec3 cold = c2 * 0.4;
  vec3 hot = mix(c0, c1, inner * inner * lit);
  vec3 rgb = mix(cold, hot, lit);
  float body = fill(d) * step(0.004, w);
  float bloom = EDGE * p_bloom * lit * 0.8 * halo(max(d, 0.0), 0.5 * p_heat + 0.08) * (1.0 - along * 0.6) * (1.0 - smoothstep(0.85, 1.0, abs(uv.y))) * (1.0 - smoothstep(0.55, 0.95, ax));
  return vec4(rgb, max(body, bloom));
}`,
});
