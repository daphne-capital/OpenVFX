// The smear a plucked string leaves: the two edges of the space it swings through, with a faint haze between them.
import { defineShape } from '../core/define.ts';

/**
 * A plucked string blurred by its own swing. `amp` is how far the string swings, as a share of the quad's half-height,
 * `len` the half-length of the string as a share of the quad's half-width, and `modes` how many half-waves it
 * vibrates in (1 is the whole string swinging, 2 has a still point in the middle). c0 draws the two edges, c1 the
 * haze between them, which only soft styles draw.
 */
export const stringBlur = defineShape({
  name: 'string-blur',
  about: 'A double edge round the path of a vibrating string, with a faint haze between: c0 the upper edge, c1 the lower edge and the haze. amp and len are shares of the quad.',
  params: { amp: 0.5, len: 0.95, edge: 0.03, soft: 0.25, modes: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = clamp((uv.x + p_len) / (2.0 * p_len), 0.0, 1.0);
  float ph = 3.14159265 * p_modes * x;
  float env = p_amp * abs(sin(ph));
  float slope = p_amp * 3.14159265 * p_modes / (2.0 * p_len) * abs(cos(ph));
  float y = abs(uv.y);
  // Distance to the edge curve, corrected for how steeply it climbs.
  float d = (y - env) * inversesqrt(1.0 + slope * slope);
  float ends = fill(abs(uv.x) - p_len);
  float line = stroke(d, p_edge) * ends;
  float haze = fill(d) * ends * EDGE * p_soft * (0.3 + 0.7 * smoothstep(0.0, 1.0, y / max(env, 0.001)));
  float bloom = EDGE * 0.4 * halo(max(abs(d) - p_edge, 0.0), 0.07) * ends;
  float a = max(line, max(haze, bloom * 0.6));
  // The upper edge is c0 and the lower c1, so the blur reads as a double edge in two colours.
  vec3 edgeCol = mix(c1, c0, step(0.0, uv.y));
  return vec4(mix(c1, edgeCol, step(max(haze, bloom * 0.6), line)), a);
}`,
});
