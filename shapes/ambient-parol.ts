// Shapes for a star lantern seen face on. Both turn by `turn` whole rib steps every layer period, so a loop is seamless.
import { defineShape } from '../core/define.ts';

/**
 * A star lantern: paper panels hot in the middle, bamboo ribs running from the centre to every point, and a bead on
 * each point. Tips point up. c0 is the paper, c1 the hot middle, c2 the ribs and beads. `paper` is how thick the
 * paper is (0 thin and bright, 1 thick and dim) and `warm` how much of the glow is the paper's own colour rather
 * than the hot one (0 a pale white light).
 */
export const parolStar = defineShape({
  name: 'parol-star',
  about: 'A star lantern face on: paper panels glowing from the middle, bamboo ribs to each point, a bead on each point. radius is the points, as a fraction of the quad half-size.',
  params: { radius: 0.85, ribs: 5, plump: 0.3, rib: 0.03, paper: 0.3, warm: 0.7, turn: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float n = max(floor(p_ribs + 0.5), 3.0);
  float an = 3.14159265 / n;
  float R = p_radius;
  float len = length(uv);
  float bn = mod(atan(uv.x, uv.y) + p_turn * U * 2.0 * an, 2.0 * an) - an;
  vec2 p = len * vec2(cos(bn), abs(sin(bn)));
  // The star's outline: points at bn = +-an, the notches between them at bn = 0.
  float m = mix(2.0, n, p_plump);
  float en = 3.14159265 / m;
  vec2 acs = vec2(cos(an), sin(an));
  vec2 ecs = vec2(cos(en), sin(en));
  vec2 q = p - R * acs;
  q += ecs * clamp(-dot(q, ecs), 0.0, R * acs.y / ecs.y);
  float dStar = length(q) * sign(q.x);
  // Bamboo rib: the band along each point's axis, from the middle to the point.
  float along = dot(p, acs);
  float perp = abs(p.x * acs.y - p.y * acs.x);
  float w = max(p_rib, 0.5 * PIXEL);
  float dRib = max(perp - w, max(-along, along - R * 0.95));
  // The bead at the end of each rib.
  float dBead = length(p - R * 0.97 * acs) - 0.07 * R - 0.5 * PIXEL;
  float dInk = min(dStar, 1.0);
  vec3 hot = mix(c1, c0, p_warm);
  float lit = (1.0 - 0.75 * p_paper) * (1.0 - smoothstep(0.0, 0.55 * R, len));
  vec3 paper = mix(c0, hot, clamp(lit * 0.9, 0.0, 1.0));
  paper = mix(paper, c2, 0.55 * smoothstep(0.35 * R, R, len));
  vec3 rgb = inked(paper, dInk);
  float body = fillw(dStar, 0.45);
  rgb = mix(rgb, c2, fillw(dRib, 0.08) * step(dStar, 0.0) * 0.9);
  float bead = fillw(dBead, 0.08);
  rgb = mix(rgb, c2, bead);
  return vec4(rgb, max(body, bead));
}`,
});

/**
 * Wedges of light escaping between the ribs: narrow, pointing out from the middle at the notches of the star, thinning
 * to a point at their far end. c0 is the far end of each wedge and c1 its root. `width` is how much of the space
 * between two ribs a wedge fills at its root, `inner` where it starts as a fraction of its length. In soft themes a
 * wedge also fades along its length; a flat theme draws it solid.
 */
export const parolWedges = defineShape({
  name: 'parol-wedges',
  about: 'Narrow wedges of light fanning out between the ribs of a star lantern. radius is the far end, as a fraction of the quad half-size.',
  params: { radius: 0.95, ribs: 5, inner: 0.15, width: 0.35, turn: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float n = max(floor(p_ribs + 0.5), 3.0);
  float an = 3.14159265 / n;
  float len = length(uv);
  float bn = mod(atan(uv.x, uv.y) + p_turn * U * 2.0 * an, 2.0 * an) - an;
  float t = clamp((len - p_inner * p_radius) / max(p_radius * (1.0 - p_inner), 0.001), 0.0, 1.0);
  float hw = max(p_width * an * (1.0 - t), 0.0);
  // The wedge's own half width in uv units, so a thin one keeps its edge and its ink in proportion.
  float d = max((abs(bn) - hw) * max(len, 0.02), max(p_inner * p_radius - len, len - p_radius));
  float ink = d * max(1.0, 0.07 / max(hw * len, 0.001));
  float body = fill(d);
  float bloomA = EDGE * p_bloom * 0.5 * halo(max(d, 0.0), 0.06) * (1.0 - t);
  float fadeA = mix(1.0, 1.0 - 0.85 * t, EDGE);
  return vec4(inked(mix(c1, c0, t), ink), max(body * fadeA, bloomA));
}`,
});
