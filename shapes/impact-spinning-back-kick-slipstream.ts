// Shapes for the spinning back kick pivot grip mark and planted foot contact glow.
import { defineShape } from '../core/define.ts';

/**
 * A rotational heel-grip mark on the mat: a central pivot pin, a tapered heel-scuff crescent,
 * and asymmetric twisting shear grooves that mark the exact axis the body turns around.
 * All arcs use an exact continuous Euclidean SDF with no branch cuts.
 */
export const pivotGripMark = defineShape({
  name: 'pivot-grip-mark',
  about: 'Planted heel pivot pin with an asymmetric scuff crescent and twisting shear grooves on the mat.',
  params: { radius: 0.56, width: 0.095, coreR: 0.13, twist: 1.0, span: 2.1, bloom: 1.0 },
  thin: 'width',
  glsl: `float arcDist(vec2 p, float angle, float halfSpan, float rad, float w) {
  float c = cos(-angle + 1.5707963);
  float s = sin(-angle + 1.5707963);
  vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  q.x = abs(q.x);
  vec2 sc = vec2(sin(halfSpan), cos(halfSpan));
  float d = (sc.y * q.x > sc.x * q.y) ? length(q - rad * sc) : abs(length(q) - rad);
  return d - w;
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = p_width * 0.5;
  float r = length(uv);
  float spin = U * p_twist * 1.65 + SEED * 6.2831853;

  // Main planted-heel scuff crescent (primary)
  float dMain = arcDist(uv, spin, clamp(p_span * 0.5, 0.3, 2.5), p_radius, w);
  // Outer rotational shear hook + inner ball-of-foot friction notch (accent)
  float dOut = arcDist(uv, spin + 2.65, clamp(p_span * 0.36, 0.22, 1.35), min(p_radius + 0.23, 0.85), w * 0.85);
  float dIn = arcDist(uv, spin - 2.15, clamp(p_span * 0.28, 0.18, 1.05), max(p_radius - 0.2, 0.22), w * 0.72);
  float dGrooves = min(dOut, dIn);

  // Sharp pivot anchor diamond/dot at the exact turn point (core)
  float c0r = cos(-spin * 0.5);
  float s0r = sin(-spin * 0.5);
  vec2 qp = vec2(c0r * uv.x - s0r * uv.y, s0r * uv.x + c0r * uv.y);
  float dCore = (abs(qp.x) + abs(qp.y)) * 0.72 - p_coreR;

  float visBand = mix(step(0.65 * px, w), 1.0, smoothstep(0.15, 0.35, EDGE));
  float visCore = mix(step(0.65 * px, p_coreR), 1.0, smoothstep(0.15, 0.35, EDGE));

  float aMain = fill(dMain) * visBand;
  float aGrooves = fill(dGrooves) * visBand;
  float aCore = fill(dCore) * visCore;
  float solid = max(max(aMain, aGrooves), aCore);

  float dAll = min(min(dMain, dGrooves), dCore);
  float edgeFade = 1.0 - smoothstep(0.86, 1.0, r);
  float glowA = EDGE * 0.55 * p_bloom * halo(max(dAll, 0.0), p_width * 1.85 + 0.04) * edgeFade * visBand;
  float cover = max(solid, glowA);

  float inkScale = max(1.0, 0.11 / max(w, 1e-4));
  vec3 mainRgb = inked(mix(c0, c1, EDGE * 0.48 * clamp(-dMain / max(w, 1e-3), 0.0, 1.0)), dMain * inkScale);
  vec3 grooveRgb = inked(mix(c2, c1, EDGE * 0.32 * clamp(-dGrooves / max(w * 0.85, 1e-3), 0.0, 1.0)), dGrooves * inkScale);
  vec3 coreRgb = inked(mix(c1, c0, 0.2), dCore);

  vec3 solidRgb = mainRgb;
  solidRgb = mix(solidRgb, grooveRgb, step(dGrooves, dMain));
  solidRgb = mix(solidRgb, coreRgb, step(dCore, min(dMain, dGrooves)));
  vec3 bloomRgb = mix(c0, c2, step(dGrooves, dMain));
  vec3 rgb = mix(bloomRgb, solidRgb, clamp(solid / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Warm elliptical contact glow under the ball of the planted foot. Soft bloom in soft themes,
 * crisp inked two-tone pressure pad in flat themes so it reads cleanly everywhere without ghosts.
 */
export const pivotPad = defineShape({
  name: 'pivot-pad',
  about: 'Elliptical pressure pad glow under the planted ball of the foot, soft in glow themes and crisp in flat themes.',
  params: { radius: 0.68, squash: 0.62, core: 0.42, power: 1.85 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = vec2(uv.x, uv.y / max(p_squash, 0.3));
  float r = length(q);
  float rad = max(p_radius, 0.0);

  // Soft-theme warm elliptical light bloom, smoothly tapered before the quad edge.
  float x = clamp(1.0 - r / max(rad, 1e-4), 0.0, 1.0);
  float softA = pow(x, p_power) * step(1e-3, rad);
  vec3 softRgb = mix(c0, c1, smoothstep(0.2, 0.88, x));

  // Flat-theme crisp two-tone pressure pad that shrinks cleanly to zero without grey dither.
  float padR = rad * 0.62;
  float dPad = r - padR;
  float dInner = r - padR * p_core;
  float vis = step(0.8 * px, padR);
  float flatA = fill(dPad) * vis;
  vec3 flatRgb = inked(mix(c0, c1, fill(dInner)), dPad * max(1.0, 0.14 / max(padR, 1e-4)));

  float isSoft = smoothstep(0.15, 0.35, EDGE);
  return vec4(mix(flatRgb, softRgb, isSoft), mix(flatA, softA, isSoft));
}`,
});
