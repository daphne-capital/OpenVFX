// Shapes for status.sleep: a crisp letter-like Z shape (never text) and a breathing translucent sleep bubble.
import { defineShape } from '../core/define.ts';

/**
 * A bold, friendly, letter-like Z mark built from exact signed distance to three strokes. Drawn comfortably inside
 * [-0.56..+0.56] so ink outlines and soft glowing halos never touch the quad border. Uses c0 for the body, c1 for the
 * bright upper highlight and c2 for subtle lower depth.
 */
export const sleepZ = defineShape({
  name: 'sleep-z',
  about: 'A letter-like Z mark drawn as an SDF shape with c0 body, c1 highlight, c2 shade and soft glow on glowing themes.',
  params: {
    /** Stroke half-thickness in uv units, 0.08..0.14; kept slim enough that inner Z cutouts stay crisp in pixel themes. */
    thick: 0.105,
    /** Soft glow halo strength on glowing themes. */
    bloom: 1,
  },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  float soft = smoothstep(0.15, 0.5, EDGE);
  vec2 tl = vec2(-0.46, 0.48);
  vec2 tr = vec2(0.46, 0.48);
  vec2 bl = vec2(-0.46, -0.48);
  vec2 br = vec2(0.46, -0.48);

  float dTop = sdSeg(uv, tl, tr);
  float dDiag = sdSeg(uv, tr, bl);
  float dBot = sdSeg(uv, bl, br);
  float w = max(p_thick, PIXEL * 0.7);
  float d = min(dTop, min(dDiag, dBot)) - w;

  float body = fillw(d, 0.36);
  float edgeFade = (1.0 - smoothstep(0.76, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float glowA = soft * p_bloom * 0.56 * halo(max(d, 0.0), 0.26) * edgeFade;
  float a = max(body, glowA);

  // Vertical gradient across the Z: rich c2 base into c0 middle and luminous c1 crown/gleam.
  float v = smoothstep(-0.52, 0.52, uv.y);
  vec3 lowCol = mix(c2, c0, smoothstep(0.0, 0.55, v));
  vec3 col = mix(lowCol, c1, smoothstep(0.45, 1.0, v) * 0.65);
  // Inner ridge gleam along the centre line of each stroke on glowing themes.
  float inner = smoothstep(-w * 0.15, -w * 0.82, d);
  col = mix(col, c1, soft * 0.42 * inner);

  // Keep toon ink crisp and slender so the coloured Z strokes pop cleanly at game scale.
  float inkD = d * 1.45;
  vec3 outCol = mix(c0, inked(col, inkD), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, a);
}`,
});

/**
 * A soft, translucent breathing sleep bubble beside a sleeping character's head: a clean rim (c0), glossy curved
 * upper-left specular crescent (c1), tiny lower-right bounce dot, and airy interior (hollow in pixel themes so it
 * never dithers into a checkerboard). Kept comfortably inside the quad so soft glow never clips.
 */
export const sleepBubble = defineShape({
  name: 'sleep-bubble',
  about: 'A soft round sleep bubble with a c0 rim, glossy c1 highlight crescent and optional translucent fill.',
  params: {
    /** Bubble radius as a fraction of the quad half-size, leaving room outside for glow/outline. */
    radius: 0.62,
    /** Rim thickness in uv units. */
    rim: 0.09,
    /** Translucent interior tint, 0..1; keep 0 in pixel themes to avoid dithering. */
    fill: 0.22,
    /** Soft outer glow strength on glowing themes. */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float soft = smoothstep(0.15, 0.5, EDGE);
  float r = length(uv);
  float R = p_radius;
  float dOuter = r - R;
  float rimW = max(p_rim, PIXEL * 0.8);
  float dRim = abs(r - (R - rimW * 0.5)) - rimW * 0.5;

  // Glossy curved highlight crescent on the upper-left face of the bubble.
  float ang = atan(uv.y, uv.x);
  float arcR = R * 0.62;
  float dArc = max(abs(r - arcR) - 0.075 * R, abs(ang - 2.32) - 0.56);
  // Tiny secondary glint on the lower-right inner rim.
  float dDot = length(uv - vec2(0.34, -0.34) * R) - 0.085 * R;

  float rimA = fillw(dRim, 0.42);
  float specA = max(fillw(dArc, 0.22), fillw(dDot, 0.24) * 0.9);
  float bodyMask = fillw(dOuter, 0.42);
  // Soft inner fresnel tint on soft/toon themes; 0 in pixel themes.
  float fresnel = smoothstep(0.0, R, r);
  float fillA = p_fill * bodyMask * mix(0.65, 0.18 + 0.82 * fresnel * fresnel, soft);
  float edgeFade = 1.0 - smoothstep(0.8, 0.96, r);
  float glowA = soft * p_bloom * 0.48 * halo(max(dOuter, 0.0), 0.24) * edgeFade;

  float solidA = max(rimA, specA);
  float a = max(solidA, max(fillA, glowA));

  // Airy tinted interior mixed slightly toward c1 so toon bubbles stay fresh and bright rather than muddy.
  vec3 baseCol = mix(c0, c1, 0.35 + 0.2 * fresnel);
  vec3 rimCol = inked(mix(c0, c1, 0.25), dOuter * 1.25);
  vec3 col = mix(baseCol, rimCol, clamp(rimA / max(a, 1e-4), 0.0, 1.0));
  col = mix(col, c1, clamp(specA, 0.0, 0.95));
  return vec4(col, a);
}`,
});
