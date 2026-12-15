// A small product picture on a rounded tile, for interface effects.
import { defineShape } from '../core/define.ts';

/**
 * A rounded tile holding a tiny picture: a sky, a rolling hill and a sun. c0 is the frame and the sun, c1 the sky,
 * c2 the hill. half, round and frame are fractions of the quad's half-size, so the effect sizes the tile with the
 * layer's size and only decides how round it is and how thick its frame is.
 */
export const thumbnail = defineShape({
  name: 'thumbnail',
  about: 'A rounded picture tile: frame and sun c0, sky c1, hill c2. round is the corner radius and frame the border width, both as fractions of the quad half-size.',
  params: { half: 0.86, round: 0.26, frame: 0.12, hill: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  float h = p_half;
  float rr = clamp(p_round, 0.02, h * 0.95);
  vec2 q = abs(uv) - vec2(h - rr);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr;
  // The picture sits inside the frame, with its own softly rounded corners.
  float inner = h - max(p_frame, 0.04);
  float r2 = max(rr - p_frame, 0.03);
  vec2 q2 = abs(uv) - vec2(inner - r2);
  float d2 = length(max(q2, 0.0)) + min(max(q2.x, q2.y), 0.0) - r2;
  // Picture coordinates, -1..1 across the picture.
  vec2 pu = uv / inner;
  float ridge = -0.15 + p_hill * sin(pu.x * 2.3 + 0.7) - 0.18 * pu.x;
  float onHill = fillw(pu.y - ridge, 0.25);
  float sun = fillw(length(pu - vec2(0.42, 0.42)) - 0.24, 0.2);
  vec3 pic = mix(c1, c2, onHill);
  pic = mix(pic, c0, sun * (1.0 - onHill));
  vec3 col = mix(c0, pic, fillw(d2, 0.5));
  return vec4(inked(col, d), fill(d));
}`,
});
