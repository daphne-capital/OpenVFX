// Shapes for ui.hit-marker: crisp 4-fold symmetric crosshair ticks, outer chevron echoes and a centre reticle pip.
// All three fold coordinates into the first octant with no loops, keep ink outlines proportional on thin UI strokes,
// and cut off cleanly on flat themes so no ghost or pixel checkerboard appears as they collapse.
import { defineShape } from '../core/define.ts';

/**
 * Four symmetric tapered strokes arranged round the centre (X at angle PI/4, + at angle 0).
 * Colouring: c1 hot inner tip/spine, c0 main stroke body, c2 outer tail band.
 */
export const hitTicks = defineShape({
  name: 'hit-ticks',
  about: 'Four symmetric crosshair strokes radiating from a central gap: c1 hot inner tip, c0 body, c2 outer cap.',
  params: {
    /** Inner distance from the centre to each stroke's tip, in uv units. */
    inner: 0.22,
    /** Outer distance from the centre to each stroke's far end, in uv units. */
    outer: 0.74,
    /** Full width of each stroke, in uv units. */
    width: 0.11,
    /** Rotation in radians: 0.7854 (45 deg) is a diagonal X, 0 an upright plus. */
    angle: 0.785398,
    /** Taper along each stroke: 0 uniform bar, 1 sharper inner point and bolder outer end. */
    taper: 0.55,
    /** Halo strength on soft themes. */
    bloom: 0.7,
    /** Set to 1 on flat themes (fx.look.solid > 0) for crisp cutoff with no halo or see-through fade. */
    flat: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(-p_angle) * uv;
  vec2 a = abs(q);
  vec2 p = a.x >= a.y ? a : a.yx;
  float len = max(p_outer - p_inner, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = p_flat > 0.5
    ? step(1.0 * px, len) * step(0.75 * px, p_width * 0.5)
    : step(0.002, len) * step(0.002, p_width);
  float t = clamp((p.x - p_inner) / max(len, 0.001), 0.0, 1.0);
  float hw = p_width * 0.5 * mix(1.0 - 0.3 * p_taper, 1.0 + 0.18 * p_taper, t);
  float bev = min(hw * 0.22, 0.014);
  float dx = max(p_inner - p.x, p.x - p_outer);
  float dy = p.y - hw;
  float d = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0) - bev;

  float body = fillw(d, max(p_width * 1.35, 0.07));
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float glowA = (1.0 - p_flat) * EDGE * 0.48 * p_bloom * halo(max(d, 0.0), p_width * 1.2 + 0.035) * edgeFade;
  float cover = max(body, glowA) * vis;

  // Graphic colour zones: hot core inner tip, primary mid-body, secondary outer cap.
  float outerBand = p_flat > 0.5 ? step(0.56, t) : smoothstep(0.48, 0.72, t);
  float innerHot = p_flat > 0.5 ? (1.0 - step(0.24, t)) : (1.0 - smoothstep(0.08, 0.38, t));
  float spine = (1.0 - p_flat) * EDGE * 0.45 * (1.0 - clamp(p.y / max(hw, 0.001), 0.0, 1.0)) * (1.0 - t * 0.55);
  vec3 base = mix(c0, c2, outerBand);
  vec3 rgb = mix(base, c1, clamp(innerHot * 0.72 + spine, 0.0, 1.0));
  float inkD = d * max(1.0, 0.14 / max(hw, 0.001));
  vec3 solidRgb = inked(rgb, inkD);
  vec3 haloRgb = mix(c0, c2, outerBand * 0.6);
  return vec4(mix(haloRgb, solidRgb, clamp(body / max(cover, 0.0001), 0.0, 1.0)), cover);
}`,
});

/**
 * Four symmetric outer V-chevrons capping the outer ends of the four diagonal ticks.
 * Colouring: c0 main chevron body (accent), c1 bright apex, c2 outer wing tips.
 */
export const hitChevrons = defineShape({
  name: 'hit-chevrons',
  about: 'Four symmetric outer chevron caps framing the four crosshair strokes.',
  params: {
    /** Inner wing-base distance along the arm axis, in uv units. */
    inner: 0.56,
    /** Outer apex distance from centre along the arm axis, in uv units. */
    outer: 0.72,
    /** Half-spread of each chevron wing perpendicular to the arm axis, in uv units. */
    flare: 0.14,
    /** Full stroke width of the chevron arms, in uv units. */
    width: 0.075,
    /** Rotation in radians, matching hitTicks. */
    angle: 0.785398,
    /** Halo strength on soft themes. */
    bloom: 0.65,
    /** Set to 1 on flat themes for crisp cutoff with no halo or see-through fade. */
    flat: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(-p_angle) * uv;
  vec2 a = abs(q);
  vec2 p = a.x >= a.y ? a : a.yx;
  vec2 segA = vec2(p_outer, 0.0);
  vec2 segB = vec2(p_inner, p_flare);
  vec2 pa = p - segA;
  vec2 ba = segB - segA;
  float segLen = length(ba);
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0);
  float hw = p_width * 0.5 * mix(1.05, 0.68, h);
  float d = length(pa - ba * h) - hw;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = p_flat > 0.5
    ? step(1.0 * px, segLen) * step(0.75 * px, p_width * 0.5)
    : step(0.002, segLen) * step(0.002, p_width);

  float body = fillw(d, max(p_width * 1.4, 0.07));
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float glowA = (1.0 - p_flat) * EDGE * 0.45 * p_bloom * halo(max(d, 0.0), p_width * 1.3 + 0.035) * edgeFade;
  float cover = max(body, glowA) * vis;

  vec3 rgb = mix(c1, c0, smoothstep(0.0, 0.32, h));
  rgb = mix(rgb, c2, smoothstep(0.7, 1.0, h) * 0.25);
  float inkD = d * max(1.0, 0.14 / max(hw, 0.001));
  vec3 solidRgb = inked(rgb, inkD);
  return vec4(mix(c0, solidRgb, clamp(body / max(cover, 0.0001), 0.0, 1.0)), cover);
}`,
});

/**
 * A crisp geometric centre diamond reticle pip, hollow when hole > 0.
 * Colouring: c1 hot centre/inner edge, c0 outer bevel.
 */
export const hitPip = defineShape({
  name: 'hit-pip',
  about: 'A sharp centre crosshair diamond pip that flashes on impact and snaps shut.',
  params: {
    /** Outer diamond radius, in uv units. */
    radius: 0.46,
    /** Inner cutout radius (0 for a solid diamond), in uv units. */
    hole: 0.16,
    /** Rotation in radians. */
    angle: 0,
    /** Halo strength on soft themes. */
    bloom: 0.7,
    /** Set to 1 on flat themes for crisp cutoff. */
    flat: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(-p_angle) * uv;
  float dm = (abs(q.x) + abs(q.y)) * 0.70710678;
  float band = max(p_radius - p_hole, 0.0);
  float d = max(dm - p_radius, p_hole - dm);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = p_flat > 0.5
    ? step(1.0 * px, band) * step(1.0 * px, p_radius)
    : step(0.002, band) * step(0.002, p_radius);

  float body = fillw(d, max(band * 1.4, 0.08));
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float glowA = (1.0 - p_flat) * EDGE * 0.5 * p_bloom * halo(max(d, 0.0), band * 1.2 + 0.04) * edgeFade;
  float cover = max(body, glowA) * vis;

  float radial = clamp((dm - p_hole) / max(band, 0.001), 0.0, 1.0);
  vec3 rgb = mix(c1, c0, smoothstep(0.15, 0.85, radial));
  float inkD = d * max(1.0, 0.14 / max(band * 0.5, 0.001));
  vec3 solidRgb = inked(rgb, inkD);
  return vec4(mix(c0, solidRgb, clamp(body / max(cover, 0.0001), 0.0, 1.0)), cover);
}`,
});
