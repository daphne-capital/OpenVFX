// Shapes for weather.breeze-ribbon-wands: a four-point wand-tip star and a ground-plane swirling breeze eddy.
import { defineShape } from '../core/define.ts';

/** Four-point curved star riding the leading tip of each silk ribbon. */
export const wandKnot = defineShape({
  name: 'wand-knot',
  about: 'A four-pointed breezy star with a hot centre, shading from c1 at the core through c0 to c2 at the tips.',
  params: { radius: 0.58, pinch: 0.30, spin: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_spin) * uv;
  float r = length(q);
  float ang = atan(q.y, q.x);
  float lobe = 0.5 + 0.5 * cos(4.0 * ang);
  float edge = p_radius * mix(p_pinch, 1.0, lobe * lobe * lobe);
  float d = r - edge;
  float tipMix = smoothstep(p_radius * p_pinch * 0.9, p_radius * 0.95, r);
  float coreMix = 1.0 - smoothstep(p_radius * p_pinch * 0.3, p_radius * p_pinch * 1.25, r);
  vec3 col = mix(c0, c2, tipMix);
  col = mix(col, c1, coreMix);
  float a = max(fill(d), EDGE * 0.72 * halo(max(d, 0.0), 0.16));
  return vec4(inked(col, d), a);
}`,
});

/** Swirling crescent wind arcs on the ground plane beneath the figure-eight ribbons. */
export const breezeEddy = defineShape({
  name: 'breeze-eddy',
  about: 'Delicate tapered breeze crescents orbiting in two subtle rings: c0 outer arcs, c1 inner arcs, c2 highlights.',
  params: { radius: 0.84, width: 0.065, arcs: 3, spin: 0, inner: 0.62, span: 0.54 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = rot2(p_spin) * uv;
  float r = length(q);
  float ang = atan(q.y, q.x);
  float count = max(floor(p_arcs + 0.5), 1.0);
  float sector = 6.2831853 / count;
  float halfA = sector * 0.5 * clamp(p_span, 0.15, 0.82);

  // Outer sleek wind-wisp arcs (tapered asymmetrically like a gust: fuller head, fine tail)
  float loc1 = mod(ang + 6.2831853, sector) / sector;
  float da1 = abs(loc1 - 0.5) * sector;
  float ca1 = min(da1, halfA);
  float prog1 = clamp((loc1 - (0.5 - 0.5 * p_span)) / max(p_span, 0.05), 0.0, 1.0);
  float taper1 = sin(3.14159265 * prog1);
  float w1 = p_width * (0.18 + 0.82 * pow(max(taper1, 0.0), 0.75));
  float d1 = length(vec2(cos(da1), sin(da1)) * r - vec2(cos(ca1), sin(ca1)) * p_radius) - w1 * 0.5;

  // Inner subtle companion wisps, staggered by half a sector
  float ang2 = ang + sector * 0.5;
  float loc2 = mod(ang2 + 6.2831853, sector) / sector;
  float da2 = abs(loc2 - 0.5) * sector;
  float ca2 = min(da2, halfA * 0.82);
  float prog2 = clamp((loc2 - (0.5 - 0.41 * p_span)) / max(p_span * 0.82, 0.05), 0.0, 1.0);
  float taper2 = sin(3.14159265 * prog2);
  float w2 = p_width * 0.78 * (0.18 + 0.82 * pow(max(taper2, 0.0), 0.75));
  float rIn = p_radius * p_inner;
  float d2 = length(vec2(cos(da2), sin(da2)) * r - vec2(cos(ca2), sin(ca2)) * rIn) - w2 * 0.5;

  float d = min(d1, d2);
  float isInner = step(d2, d1);
  vec3 col1 = mix(c0, c2, prog1 * 0.45);
  vec3 col2 = mix(c1, c2, prog2 * 0.38);
  vec3 col = mix(col1, col2, isInner);

  float minW = p_width * 0.5;
  float keep = EDGE < 0.2 ? step(0.75 * px, minW) : 1.0;
  float a = max(fillw(d, max(p_width, 0.06)), EDGE * 0.42 * halo(max(d, 0.0), p_width * 1.4 + 0.025)) * keep;
  float inkD = d * max(1.0, 0.14 / max(minW, 0.001));
  return vec4(inked(col, inkD), a);
}`,
});
