// Sticky puddle shape for slowed/tar/ooze floor debuffs. Place with space: 'ground'.
// Every animated term reads U and completes one whole lazy cycle per period (never T or SEED), so loops are seamless.
import { defineShape } from '../core/define.ts';

export const stickyPuddle = defineShape({
  name: 'sticky-puddle',
  about:
    'A heavy, asymmetric sticky floor puddle built with metaball-merged ooze lobes: deep c2 outer meniscus, rich c0 ' +
    'viscous body and glossy c1 specular sheen. Pass solid: 1 on flat themes for crisp cel bands without dithering.',
  params: {
    /** Base radius as a share of the quad half-size; leave margin for lobes and glow. */
    radius: 0.6,
    /** How deeply lobed and uneven the puddle perimeter is: 0 is a smooth pool, 0.28 deep oozing lobes. */
    ooze: 0.16,
    /** 1 for lazy periodic ooze motion, 0 to hold still for reduced motion. */
    creep: 1,
    /** Width of the thick outer meniscus band, in uv units. */
    rim: 0.12,
    /** Strength of the wet glossy specular highlight, 0..1. */
    sheen: 1,
    /** Constant per-play angle offset in turns, 0..1. */
    phase: 0,
    /** 1 for hard-edged themes (fx.look.solid > 0): opaque cel bands and no soft outer glow. */
    solid: 0,
  },
  glsl: `
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / max(k, 1e-4);
  return min(a, b) - h * h * k * 0.25;
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float ph = p_phase * TURN;
  float t1 = TURN * U * p_creep;

  // Rotate per play so every seed has its own asymmetric sticky puddle footprint.
  vec2 q = rot2(ph) * uv;
  float r = length(q);
  float ang = atan(q.y, q.x);

  // Main heavy pool with subtle asymmetric bulge and lazy ooze breathing.
  float w2 = cos(2.0 * ang + 0.35) * (0.36 + 0.16 * sin(t1));
  float w3 = sin(3.0 * ang - 0.9) * (0.44 + 0.22 * cos(t1 + 0.8));
  float baseR = p_radius * (1.0 + p_ooze * (0.34 * w2 + 0.38 * w3));
  float d = r - baseR;

  // Four asymmetric oozing lobes at irregular angles merged via smooth minimum (true viscous metaballs).
  float oozeAmt = clamp(p_ooze / 0.28, 0.0, 1.0);
  float kBlend = mix(0.04, 0.13, oozeAmt) * p_radius;

  vec2 c1p = vec2(cos(0.35), sin(0.35)) * p_radius * (0.62 + 0.42 * oozeAmt + 0.06 * oozeAmt * sin(t1));
  vec2 c2p = vec2(cos(1.92), sin(1.92)) * p_radius * (0.58 + 0.38 * oozeAmt + 0.06 * oozeAmt * cos(t1 + 1.1));
  vec2 c3p = vec2(cos(3.38), sin(3.38)) * p_radius * (0.64 + 0.44 * oozeAmt + 0.05 * oozeAmt * sin(t1 + 2.3));
  vec2 c4p = vec2(cos(4.88), sin(4.88)) * p_radius * (0.54 + 0.34 * oozeAmt + 0.06 * oozeAmt * cos(t1 + 3.5));

  float d1 = length(q - c1p) - p_radius * (0.18 + 0.16 * oozeAmt);
  float d2 = length(q - c2p) - p_radius * (0.17 + 0.14 * oozeAmt);
  float d3 = length(q - c3p) - p_radius * (0.20 + 0.16 * oozeAmt);
  float d4 = length(q - c4p) - p_radius * (0.16 + 0.13 * oozeAmt);

  d = smin(d, d1, kBlend);
  d = smin(d, d2, kBlend);
  d = smin(d, d3, kBlend);
  d = smin(d, d4, kBlend);

  float body = fill(d);

  // Thick 3D-like meniscus shading: deep heavy c2 outer roll shading inward into rich viscous c0 body,
  // with a slow lazy internal ooze contour.
  float innerSoft = 1.0 - smoothstep(-p_rim * 2.0, -p_rim * 0.2, d);
  float innerFlat = 1.0 - fillw(-p_rim - d, max(p_rim, 0.08));
  float inner = mix(innerSoft, innerFlat, S);
  float swell = 0.5 + 0.5 * cos(r / max(p_radius, 0.1) * 6.5 - t1);
  vec3 base = mix(c2, c0, clamp(0.14 + 0.72 * inner + 0.12 * swell * (1.0 - S * 0.55), 0.0, 1.0));

  // Wet glossy specular crescent and secondary bead on the upper-left mound (unrotated light direction).
  float driftX = 0.022 * cos(t1);
  float driftY = 0.018 * sin(t1);
  vec2 sp = rot2(0.55 + 0.05 * sin(t1)) * (uv - (vec2(-0.22, 0.2) + vec2(driftX, driftY)) * p_radius);
  float dSpec = (length(sp / vec2(0.24 * p_radius, 0.075 * p_radius)) - 1.0) * 0.075 * p_radius;
  float dDot = length(uv - (vec2(0.12, 0.3) - vec2(driftX, driftY)) * p_radius) - 0.062 * p_radius;
  float spec = max(fillw(dSpec, 0.14), fillw(dDot, 0.1)) * body * p_sheen;
  // A broad reflection curls around the raised inner lip. Keep it wide
  // enough to read even when the small specular flecks fall between pixels.
  float lip = abs(d + 1.55 * p_rim) - 0.38 * p_rim;
  float shine = fillw(lip, 0.18) * smoothstep(-0.8, 0.35, uv.y - uv.x) * p_sheen;
  vec3 col = mix(base, c1, max(spec, shine) * mix(0.8, 0.92, S));

  // Subtle wet lip catch-light in soft themes plus a gentle outer halo that tapers cleanly before the quad edge.
  float rimHot = (1.0 - S) * EDGE * 0.38 * smoothstep(-p_rim * 0.85, -p_rim * 0.12, d) * (1.0 - smoothstep(-0.02, 0.02, d));
  col = mix(col, c1, rimHot * p_sheen);
  float outer = (1.0 - S) * EDGE * 0.34 * halo(max(d, 0.0), 0.14) * (1.0 - smoothstep(0.88, 1.0, length(uv)));

  float cover = max(body, outer);
  vec3 outCol = mix(c0, inked(col, d), clamp(body / max(cover, 0.0001), 0.0, 1.0));
  return vec4(outCol, cover);
}`,
});
