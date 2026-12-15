// Shapes for a pair of binocular views: two lenses that slide together, a ring of focus ticks, and the dark round frame.
import { defineShape } from '../core/define.ts';

/**
 * Two round fields of view side by side on the x axis, `sep` either side of the middle. Where they overlap the view is
 * brighter (c0); the rest is c1; each has a rim in c2, so the overlap reads as a lens. `snap` runs from 0 (a soft,
 * out-of-focus edge) to 1 (crisp). Merged (`sep` 0), they are one round field.
 */
export const lensPair = defineShape({
  name: 'lens-pair',
  about: 'Two overlapping round fields of view with rims: bright where they overlap, soft until `snap` brings them into focus.',
  params: { sep: 0.5, radius: 0.4, snap: 1, rim: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  float da = length(uv - vec2(p_sep, 0.0)) - p_radius;
  float db = length(uv + vec2(p_sep, 0.0)) - p_radius;
  float d = min(da, db);
  float both = max(da, db);
  float rw = max(p_rim, 1.5 * PIXEL);
  float blur = 1.0 - p_snap;
  // Out of focus the edge is a wide, soft ramp; in focus it is the theme's own crisp edge.
  float w = 0.015 + 0.3 * blur * EDGE * p_radius;
  float soft = 1.0 - smoothstep(-w, w * 0.4, d);
  float cover = mix(fill(d), soft, clamp(blur * EDGE * 2.0, 0.0, 1.0));
  // Each field's rim runs just inside its edge, so inside the overlap the other field's rim crosses the view as a lens line.
  float ra = abs(da + rw * 0.5) - rw * 0.5;
  float rb = abs(db + rw * 0.5) - rw * 0.5;
  float rim = min(ra, rb);
  float ta = length(uv - vec2(p_sep, 0.0)) / p_radius;
  float tb = length(uv + vec2(p_sep, 0.0)) / p_radius;
  // Hot at the heart of each field and toward c1 at its edge; brightest where the two overlap.
  vec3 col = mix(c0, c1, smoothstep(0.15, 1.0, min(ta, tb)));
  col = mix(col, c2, 0.8 * smoothstep(0.7, 0.95, min(ta, tb)));
  col = mix(col, c0, 0.6 * smoothstep(0.0, -0.3 * p_radius, both));
  col = mix(col, c2, fillw(rim, rw) * (0.35 + 0.65 * p_snap));
  return vec4(inked(col, d), cover);
}`,
});

/** A ring of short radial ticks, like the marks round a focus wheel, turned by `turn` radians. */
export const focusTicks = defineShape({
  name: 'focus-ticks',
  about: 'A ring of short radial tick marks that can be turned: a focus wheel.',
  params: { count: 24, mid: 0.8, len: 0.14, width: 0.05, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x) - p_turn;
  float cell = 6.2831853 / max(p_count, 1.0);
  float k = floor(a / cell + 0.5);
  float off = a - k * cell;
  // Every fourth tick is longer, like the main marks of a wheel.
  float len = p_len * (1.0 + 0.6 * step(abs(mod(k, 4.0)), 0.5));
  float w = max(p_width, 1.5 * PIXEL);
  float d = max(abs(r - p_mid) - len * 0.5, abs(off * r) - w * 0.5);
  // A thin ring joins the ticks, just inside them, like the edge of the wheel.
  float dRing = abs(r - (p_mid - 0.5 * p_len - 1.5 * w)) - 0.5 * w;
  return vec4(mix(c0, c1, smoothstep(p_mid - len, p_mid + len, r)), max(fillw(d, p_width), fillw(dRing, p_width)));
}`,
});

/**
 * The dark eyepiece round the field: clear inside `hole`, black from there out to `outer`, soft on its inner edge in
 * soft styles. c0 is the colour it darkens (it is drawn at under half of that, so nearly black).
 */
export const eyeShade = defineShape({
  name: 'eye-shade',
  about: 'A dark ring: clear inside a round hole, shaded from its edge outward, like the dark rim round a binocular view.',
  params: { hole: 0.5, outer: 0.97 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float soft = 0.04 + 0.3 * EDGE * p_hole;
  float inner = mix(fill(p_hole - r), smoothstep(p_hole - soft, p_hole + soft, r), EDGE);
  return vec4(c0 * 0.45, inner * fill(r - p_outer));
}`,
});
