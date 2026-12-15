// A pinball flipper: a tapered bat drawn along x, fat at the pivot and slim at the tip.
import { defineShape } from '../core/define.ts';

/**
 * A flipper bat lying along x. The pivot sits at uv x = -0.7 and the tip at +0.7, so a square quad of half-size s
 * holds a bat 1.4 s long from pivot to tip. c0 is the bat's body, c1 its rubber face (the upper edge) and c2 the
 * screw at the pivot. `pivot` and `tip` are the radii at the two ends as shares of the quad.
 */
export const flipperBat = defineShape({
  name: 'flipper-bat',
  about: 'A tapered pinball flipper along x, pivot at uv x -0.7 and tip at +0.7: c0 the body, c1 the rubber face on top, c2 the pivot screw.',
  params: { pivot: 0.26, tip: 0.11, rubber: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
  // Uneven capsule: a circle of radius r1 at the pivot, one of radius r2 at the tip and the tangent lines between.
  float h = 1.4;
  vec2 p = vec2(abs(uv.y), uv.x + 0.7);
  float b = (p_pivot - p_tip) / h;
  float a = sqrt(max(1.0 - b * b, 0.0));
  float k = dot(p, vec2(-b, a));
  float d;
  if (k < 0.0) d = length(p) - p_pivot;
  else if (k > a * h) d = length(p - vec2(0.0, h)) - p_tip;
  else d = dot(p, vec2(a, b)) - p_pivot;
  // The rubber strip rides the upper edge from the pivot's shoulder to the tip.
  float along = clamp((uv.x + 0.7) / h, 0.0, 1.0);
  float rad = mix(p_pivot, p_tip, along);
  float strip = step(0.0, uv.y) * step(rad - p_rubber * 2.0, uv.y) * step(0.12, along);
  vec3 col = mix(c0, c1, strip);
  float screw = length(uv - vec2(-0.7, 0.0)) - p_pivot * 0.34;
  col = mix(col, c2, fillw(screw, 0.15));
  return vec4(inked(col, d), fill(d));
}`,
});
