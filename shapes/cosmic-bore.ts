// Shapes for cosmic.asteroid-mining: a lumpy dark ore nugget and the neat hole a beam bores into it.
// Lengths are fractions of the quad's half-size (the quad is 2 high).
import { defineShape } from '../core/define.ts';

/**
 * A lumpy rock seen from the side, lit from above left, with flecks of ore. `heat` warms the rock around the bore spot
 * `(spotX, spotY)`. The outline is the same function a caller can evaluate: radius r(a) = rad * (1 + 0.12 sin(3a + 1.3)
 * + 0.07 sin(5a + 2) + 0.05 sin(8a + 1)).
 * c0 is the rock, c1 the ore flecks and c2 the glow of its heated face.
 */
export const oreNugget = defineShape({
  name: 'ore-nugget',
  about: 'A lumpy dark rock with ore flecks, lit from above left, glowing around a spot on its face. c0 rock, c1 flecks, c2 heated face.',
  params: { rad: 0.74, spotX: -0.7, spotY: 0, heat: 0.5, fleck: 0.014 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x);
  float r = length(uv);
  float edge = p_rad * (1.0 + 0.12 * sin(3.0 * a + 1.3) + 0.07 * sin(5.0 * a + 2.0) + 0.05 * sin(8.0 * a + 1.0));
  float d = r - edge;
  float lit = dot(uv / max(r, 0.001), normalize(vec2(-0.45, 0.9)));
  vec3 col = c0 * mix(0.62, 1.18, smoothstep(-0.2, 0.7, lit));
  col = mix(col, c1, 0.5 * smoothstep(0.2, 0.55, lit));
  // A facet line or two, so the rock is not one smooth ball.
  float facet = stroke(dot(uv, normalize(vec2(0.8, 0.6))) + 0.05 * sin(7.0 * uv.y), p_fleck) * step(r, edge - 0.04);
  col = mix(col, c0 * 0.5, facet * 0.6);
  // Flecks of ore: a few small blocks in cells.
  vec2 cell = floor(uv / 0.16);
  float h = hash21(cell + 2.0);
  vec2 centre = (cell + 0.5 + 0.3 * vec2(hash21(cell + 5.0) - 0.5, hash21(cell + 9.0) - 0.5)) * 0.16;
  float fleck = step(0.7, h) * fillw(length(uv - centre) - 0.03 - 0.02 * h, 0.1) * step(r, edge - 0.05);
  col = mix(col, c1, fleck);
  // The heated face round the bore.
  float near = length(uv - vec2(p_spotX, p_spotY));
  float hot = p_heat * (1.0 - smoothstep(0.1, 0.5, near));
  hot = mix(hot, step(0.5, hot) * 0.9, step(0.5, 1.0 - EDGE));
  col = mix(col, c2, clamp(hot, 0.0, 1.0));
  return vec4(inked(col, d), fillw(d, 0.12));
}`,
});

/**
 * The hole a beam bores into the nugget, seen at a slant (squashed across by `squash`): a hot lip, a dark floor and
 * `rings` steps, outermost first. Each step lights as the beam reaches it, one after the other every period, and then
 * cools while the next lights. c0 is the hot lip, c1 the lit step and c2 the dark of the hole.
 */
export const boreHole = defineShape({
  name: 'bore-hole',
  about: 'A neat bored hole with a hot lip and steps that light one after another, outermost first. c0 lip, c1 lit step, c2 the dark of the hole.',
  params: { mouth: 0.5, squash: 0.55, rings: 4, melt: 1, line: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / p_squash, uv.y);
  float r = length(q);
  float R = p_mouth;
  float dLip = r - R * 1.28;
  float depth = clamp(r / R, 0.0, 1.0);
  float n = max(p_rings, 1.0);
  float t = (1.0 - depth) * n;
  float k = min(floor(t), n - 1.0);
  float ph = fract(U - k / n + 1.0);
  float heat = 0.22 + 0.78 * smoothstep(0.0, 0.06, ph) * exp(-3.2 * ph);
  vec3 floorCol = c2 * mix(0.6, 0.14, 1.0 - depth);
  floorCol = mix(floorCol, c1, heat * 0.5 * smoothstep(0.0, 0.2, t));
  float stepLine = stroke(abs(fract(t + 0.5) - 0.5) / n * R, p_line * (0.6 + 0.8 * heat));
  float inHole = 1.0 - step(R, r);
  floorCol = mix(floorCol, mix(c1, c0, heat), stepLine * inHole * step(0.15, t));
  // The lip: hot where the beam has melted the face.
  float lipT = clamp((r - R) / (R * 0.28), 0.0, 1.0);
  vec3 lipCol = mix(c0, c1, lipT);
  vec3 col = mix(lipCol, floorCol, inHole);
  float soft = EDGE * p_melt * 0.55 * halo(max(dLip, 0.0), 0.3);
  float cover = max(fillw(dLip, 0.12), soft);
  return vec4(inked(col, dLip), cover);
}`,
});
