// A pair of eyes lit by a beam: the flat disc of eyeshine with a hot core and a slit pupil, and lids that can close.
import { defineShape } from '../core/define.ts';

/**
 * Two eyes side by side, drawn as discs of reflected light with a narrow dark slit for the pupil. radius, gap and slit
 * are fractions of the quad's half-size (gap is half the distance between the eye centres, slit the pupil's width as a
 * share of the eye's radius). lid 0 is wide open, 0.9 nearly shut. c0 the eyeshine, c1 its hot centre; c2 a thin
 * ring round the rim.
 */
export const eyeshine = defineShape({
  name: 'eyeshine',
  about: 'A pair of glowing eyes with slit pupils and lids, for creatures caught in a light.',
  params: { radius: 0.2, gap: 0.4, slit: 0.3, lid: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float open = max(1.0 - p_lid, 0.06);
  vec2 q = vec2(abs(uv.x) - p_gap, uv.y);
  float r = length(vec2(q.x, q.y / open));
  float d = (r - p_radius) * max(open, 0.3);
  // The slit: a tall narrow ellipse, never narrower than an art pixel in pixel themes.
  float sw = max(p_slit * p_radius, 0.8 * PIXEL);
  float dp = (length(vec2(q.x / sw, q.y / (0.85 * p_radius * open))) - 1.0) * sw;
  float lit = max(d, -dp);
  float body = fillw(lit, p_radius * 1.5);
  float bloom = EDGE * p_bloom * 0.7 * halo(max(d, 0.0), p_radius * 2.2) * (1.0 - smoothstep(0.75, 1.0, length(uv)));
  float hot = 1.0 - clamp(r / max(p_radius, 1e-4), 0.0, 1.0);
  vec3 col = mix(c0, c1, hot * hot);
  col = mix(col, c2, (1.0 - smoothstep(0.0, 0.08, -d)) * step(d, 0.0));
  return vec4(inked(col, lit), max(body, bloom * step(0.0, d)));
}`,
});
