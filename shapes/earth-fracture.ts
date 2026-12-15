// A conchoidal fracture seen on the surface of glassy stone: curved ripple lines crossing it in arcs, centred on the
// strike at the middle of the quad and spreading toward +x (a directional effect points along +x).
import { defineShape } from '../core/define.ts';

/**
 * Concentric arcs spreading out from the strike. `radius` is where the leading arc is (a share of the quad's
 * half-size), each arc behind it sits `spacing` closer in and a little thinner, `count` arcs (0 to 6), `cone` the half
 * angle the arcs cover around +x in radians (3.14 is a full circle), `width` the leading arc's width. The arcs are
 * c0 at the leading arc, c1 half way in and c2 at the innermost, and the width is what a flat theme thins away to end it.
 */
export const fractureRipples = defineShape({
  name: 'fracture-ripples',
  about: 'Curved ripple arcs spreading from a strike toward +x: c0 the leading arc, c1 the middle ones, c2 the inner ones.',
  params: { radius: 0.5, spacing: 0.12, count: 4, cone: 1.1, width: 0.045, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float phi = atan(uv.y, uv.x);
  float best = 9.0;
  float which = 0.0;
  for (int i = 0; i < 6; i++) {
    if (float(i) < p_count - 0.5) {
      float ri = p_radius - float(i) * p_spacing;
      // The inner arcs are thinner, the outer ones cover a little more of the cone.
      float wi = p_width * (1.0 - 0.1 * float(i));
      float cone = p_cone * (1.0 - 0.07 * float(i));
      if (ri > 0.02 && wi > 0.0) {
        float ring = abs(r - ri) - wi * 0.5;
        // The ends of an arc taper: its width falls to nothing at the edge of the cone.
        float along = clamp(1.0 - abs(phi) / max(cone, 0.01), 0.0, 1.0);
        float d = ring + (1.0 - sqrt(along)) * wi * 0.5 + 0.0;
        d = max(d, (abs(phi) - cone) * ri);
        if (d < best) { best = d; which = float(i); }
      }
    }
  }
  float share = which / max(p_count - 1.0, 1.0);
  float body = fillw(best, 0.04);
  float bloom = EDGE * p_bloom * 0.35 * halo(max(best, 0.0), 0.05);
  vec3 mixed = share < 0.5 ? mix(c0, c1, share * 2.0) : mix(c1, c2, (share - 0.5) * 2.0);
  vec3 col = inked(mixed, best * max(1.0, 0.1 / max(p_width, 1e-4)));
  return vec4(col, max(body, bloom));
}`,
});
