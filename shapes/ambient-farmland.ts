import { defineShape } from '../core/define.ts';

/**
 * The lit band of a gust rolling over a field: a slanted, slightly wandering front with a bright crest and a tail
 * that cools behind it. Everything is in units from the middle of the quad, so the effect's own maths (where the
 * front is, how it slants and wanders) and this picture of it agree to the unit.
 */
export const gustBand = defineShape({
  name: 'gust-band',
  about: 'A lit band behind a moving front: at is the front\'s x in units, slant its tilt, wander its sway, width the band\'s length behind it, tall half its height; c0 is the tail, c1 the crest.',
  params: { at: 0, slant: 0.3, wander: 0.4, phase: 0, width: 1.6, tall: 2, mid: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 w = uv * SIZE;
  float y = w.y + p_mid;
  float front = p_at + p_slant * y + p_wander * sin(0.9 * y + p_phase);
  float behind = front - w.x;
  float len = max(p_width, 0.05);
  // Distance, in units, to the band that lies from the front back to len behind it.
  float d = max(-behind, behind - len);
  d = max(d, abs(w.y) - p_tall);
  d = max(d, abs(w.x) - (SIZE.x - 0.3));
  float k = clamp(behind / len, 0.0, 1.0);
  // A soft theme lets the tail fade; a flat one has no see-through paint, so its band stays one solid piece.
  float soft = step(0.2, EDGE);
  float a = fill(d / SIZE.y) * mix(1.0, pow(1.0 - k, 1.6), soft);
  return vec4(inked(mix(c1, c0, smoothstep(0.0, 0.45, k)), d / SIZE.y), a);
}`,
});
