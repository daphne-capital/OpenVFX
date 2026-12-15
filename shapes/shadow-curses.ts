// Shapes for curse and hex marks that sit on a character's skin.
import { defineShape } from '../core/define.ts';

/**
 * A hex mark: a ring, a few spokes inside it and a hot dot at the centre. c0 colours the ring, c1 the spokes and c2
 * the dot. radius, width, reach (how far the spokes go, as a share of the radius) and dot are fractions of the quad's
 * half-size; arms is the number of spokes and turn rotates the whole mark, in radians.
 */
export const curseMark = defineShape({
  name: 'curse-mark',
  about: 'A hex mark: a ring with spokes inside it and a hot dot at the centre, for curses and debuffs on the skin.',
  params: { radius: 0.7, width: 0.12, arms: 3, reach: 0.78, dot: 0.15, turn: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float sector = 6.2831853 / max(floor(p_arms + 0.5), 1.0);
  float folded = mod(atan(uv.y, uv.x) - p_turn + 0.5 * sector, sector) - 0.5 * sector;
  vec2 q = vec2(cos(folded), sin(folded)) * r;
  float w = max(p_width * 0.5, PIXEL);
  float dRing = abs(r - p_radius) - w;
  float end = p_radius * p_reach;
  float dSpoke = length(vec2(q.x - clamp(q.x, 0.0, end), q.y)) - w * 0.85;
  float dDot = r - max(p_dot, 1.5 * PIXEL);
  float d = min(dRing, min(dSpoke, dDot));
  vec3 body = c0;
  if (dSpoke <= dRing && dSpoke <= dDot) body = c1;
  if (dDot <= dRing && dDot <= dSpoke) body = c2;
  // The ink is a fixed share of the quad; scaling the distance keeps it to a sliver of a thin line.
  float inkD = d * max(1.0, 0.1 / max(w, 1e-4));
  float a = max(fill(d), EDGE * 0.5 * p_bloom * halo(max(d, 0.0), p_width * 1.6 + 0.04) * (1.0 - smoothstep(0.85, 1.0, r)));
  return vec4(inked(body, inkD), a);
}`,
});
