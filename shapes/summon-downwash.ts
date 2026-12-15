// Shapes for a creature's downdraft over open ground. Use them with space: 'ground'.
import { defineShape } from '../core/define.ts';

/**
 * A ring of grass pressed flat by a downdraft: a band of blades lying outward, each a slim wedge rooted near the
 * band's inner edge with its tip at the leading edge, a little longer or shorter than its neighbours. `bend` curls
 * the blades round the ring as wind would. In soft themes a faint pressed-down pool lies under the blades.
 * c0 is the blade root, c1 its tip, c2 the pool.
 */
export const flatGrass = defineShape({
  name: 'flat-grass',
  about: 'A band of blades pressed flat outward from the centre. radius is the outer edge and width the band, as fractions of the quad half-size; rays is the number of blades round the ring; bend curls them.',
  params: { radius: 0.8, width: 0.3, rays: 28, bend: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float outer = p_radius;
  float rays = max(floor(p_rays + 0.5), 4.0);
  // The angle shifts with the radius, so every blade curves along its length.
  float turn = atan(uv.y, uv.x) / 6.2831853 + p_bend * 0.15 * (r - outer);
  float t = turn * rays;
  float cell = mod(floor(t), rays);
  float h1 = hash21(vec2(cell, 3.7 + floor(PLAY * 40.0)));
  float h2 = hash21(vec2(cell, 9.1 + floor(PLAY * 40.0)));
  float spacing = 6.2831853 * max(r, 0.05) / rays;
  float len = p_width * mix(0.55, 1.0, h1);
  float along = clamp((r - (outer - len)) / max(len, 0.001), 0.0, 1.0);
  float hw = max(spacing * 0.5 * mix(0.6, 0.95, h2) * (1.0 - 0.7 * along), 0.5 * PIXEL);
  float across = (fract(t) - 0.5 + (h2 - 0.5) * 0.4) * spacing;
  float d = max(abs(across) - hw, max(outer - len - r, r - outer));
  float inkD = d * max(1.0, 0.07 / max(hw, 0.0005));
  float blade = fill(d);
  // A faint pool of pressed grass under the blades, in soft themes only: a flat theme draws the blades alone.
  float band = fill(max(r - outer, outer - p_width - r));
  float pool = EDGE * 0.5 * band * (0.3 + 0.7 * along);
  float a = max(blade, pool);
  vec3 rgb = mix(c2, inked(mix(c0, c1, along), inkD), clamp(blade / max(a, 0.0001), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
