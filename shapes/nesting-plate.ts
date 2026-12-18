import { defineShape } from '../core/define.ts';

/** A shallow dish viewed just above the lip. The underside curves into a short foot. */
export const nestingPlate = defineShape({
  name: 'nesting-plate',
  about: 'A glazed saucer with a recessed well, rolled rim and painted band around the foot.',
  params: { band: 0.075, shine: -0.38, shrink: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // The quad stops shrinking before a plate becomes thinner than a screen pixel.
  vec2 point = uv * 1.25 / max(p_shrink, 0.001);
  float x = point.x / 0.93;
  float y = point.y;
  float r = length(vec2(x, (y - 0.26) / 0.57));
  float lip = (r - 1.0) * 0.63;
  float bowl = -0.74 + 0.89 * pow(abs(x), 4.0);
  float foot = max(abs(x) - 0.47, abs(y + 0.73) - 0.13);
  float side = max(max(bowl - y, abs(x) - 0.995), y - 0.24);
  float d = min(lip, min(side, foot));

  // The reflection bends with the glaze, but the stripe follows the moulded edge.
  float gleam = abs(x - p_shine + 0.13 * y);
  float stripe = abs(y - bowl - 0.17) - p_band;
  vec3 wall = mix(c1, c0, 0.25 + 0.62 * smoothstep(0.02, 0.45, y - bowl));
  float detail = 1.0 - step(0.001, PIXEL);
  wall = mix(wall, c2, detail * fillw(stripe, 0.07));
  wall = mix(wall, c1, fillw(foot, 0.09));
  wall = mix(wall, c2, detail * 0.76 * fillw(gleam - 0.047, 0.06));
  vec3 well = mix(c0, c1, 0.32 + smoothstep(0.26, 0.69, r) * (0.41 + 0.28 * y));
  well = mix(well, c2, detail * fillw(abs(r - 0.71) - p_band * 0.48, 0.04));
  vec3 face = mix(well, c0, smoothstep(0.73, 0.80, r));
  face = mix(face, c2, fillw(abs(r - 0.91) - 0.05, 0.05));
  face = mix(mix(c1, c0, step(0.65, r)), face, detail);
  wall = mix(mix(c1, c2, step(0.33 - p_band, y - bowl)), wall, detail);
  vec3 paint = mix(wall, face, fillw(lip, 0.12));
  return vec4(inked(paint, d), fillw(d, 0.18));
}`,
});
