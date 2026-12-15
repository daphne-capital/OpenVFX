// Body-hugging colour-cycling outline and travelling perimeter shimmer shapes for invincibility status.
import { defineShape } from '../core/define.ts';

/**
 * Shared upright body-hugging contour distance. Gently wider near the shoulders and subtly rippled in phase
 * with the colour cycle so it reads as a living aura around a character rather than a geometric pill or dome,
 * while staying strictly periodic so loops close with 0% seam.
 */
const CONTOUR_GLSL = `float invContour(vec2 uv, float rad, float halfH, float ph, float ripple) {
  float ang = atan(uv.y, uv.x);
  float torso = 1.0 + 0.08 * smoothstep(-0.32, 0.36, uv.y);
  float wave = ripple * (0.018 * sin(ang * 4.0 - ph * 6.2831853) + 0.011 * sin(ang * 7.0 + ph * 12.5663706));
  float r = rad * torso + wave;
  return length(vec2(uv.x, uv.y - clamp(uv.y, -halfH, halfH))) - r;
}`;

/**
 * Half of a seamless four-role colour-cycling body outline.
 * Draw twice with `half: 0` (c0=gold, c1=accent, c2=primary) and `half: 1` (c0=primary, c1=good, c2=gold):
 * at every instant only one half renders, handing off on exact matching colours at phase 0.0 and 0.5 with zero
 * alpha overlap in flat themes. Animate `slow` from 1 downward on `close.p` to decelerate cycling cleanly on stop.
 */
export const invincibleOutline = defineShape({
  name: 'invincible-outline',
  about: 'A thin bright body-hugging outline cycling smoothly through theme colour roles.',
  params: {
    rad: 0.35,
    halfH: 0.25,
    width: 0.078,
    cycles: 3,
    slow: 1,
    phase: 0,
    half: 0,
    open: 0,
    ripple: 1,
    bloom: 1,
  },
  glsl: `${CONTOUR_GLSL}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float edgeMask = (1.0 - smoothstep(0.84, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.97, abs(uv.y)));

  float ph = fract(p_cycles * U + p_slow + p_phase);
  float inHalf = p_half < 0.5 ? step(ph, 0.5) : 1.0 - step(ph, 0.5);
  float localT = p_half < 0.5 ? ph * 2.0 : (ph - 0.5) * 2.0;
  vec3 col = localT < 0.5
    ? mix(c0, c1, localT * 2.0)
    : mix(c1, c2, (localT - 0.5) * 2.0);

  // Spring on once in flat styles. Keep the whole perimeter at least one
  // art pixel wide instead of dropping the silhouette on small hosts.
  float t = p_open > 0.0 ? clamp(T / max(p_open, 0.001), 0.0, 1.0) - 1.0 : 0.0;
  float grow = 1.0 + 0.75 * t * t * (2.70158 * t + 1.70158);
  float dCap = invContour(uv / grow, p_rad, p_halfH, ph, p_ripple) * grow;
  float w = p_width * 0.5 * grow + min(px * 0.48, 0.1);
  float vis = inHalf * step(0.0001, p_width);
  float dRim = abs(dCap) - w;

  float body = stroke(dCap, max(w, 0.75 * PIXEL)) * vis * edgeMask;
  // Soft hugging halo on glowing themes only, strictly inside the quad so it never lights the whole screen.
  float glowA = EDGE * p_bloom * 0.68 * halo(max(dRim, 0.0), w * 2.2 + 0.095) * vis * edgeMask;
  // Faint inner rim sheen hugging the body edge without filling the interior like a shield bubble.
  float inner = EDGE * p_bloom * 0.22 * halo(max(-dCap, 0.0), 0.14) * step(dCap, 0.0) * vis * edgeMask;

  float a = max(body, max(glowA, inner));
  float inkD = dRim * max(1.0, 0.14 / max(w, 1e-4));
  vec3 bodyRgb = inked(col, inkD);
  vec3 rgb = mix(col, bodyRgb, clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});

/**
 * A bright highlight shimmer travelling around the body-hugging outline.
 * Drawn as its own part so games can restyle, dim or switch off the travelling shimmer independently.
 */
export const invincibleShimmer = defineShape({
  name: 'invincible-shimmer',
  about: 'A faint bright shimmer wave running continuously along the invincibility body outline.',
  params: {
    rad: 0.35,
    halfH: 0.25,
    width: 0.06,
    cycles: 3,
    slow: 1,
    phase: 0,
    ripple: 1,
    strength: 1,
    bloom: 1,
  },
  glsl: `${CONTOUR_GLSL}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float edgeMask = (1.0 - smoothstep(0.84, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.97, abs(uv.y)));

  float ph = fract(p_cycles * U + p_slow + p_phase);
  float dCap = invContour(uv, p_rad, p_halfH, ph, p_ripple);
  float ang = atan(uv.y, uv.x) / 6.2831853 + 0.5;
  float wave = 0.5 + 0.5 * cos(6.2831853 * (ang * 2.0 - ph));
  float crest = pow(wave, 3.0);

  // In flat themes turn the shimmer into crisp sliding bright arcs (no translucent grey smudge).
  float wFlat = p_width * 0.62 * smoothstep(0.42, 0.94, crest) * min(p_strength, 1.5);
  float flatA = stroke(dCap, wFlat + min(0.58 * px, 0.13)) * step(0.0001, wFlat);

  // In soft themes draw a silky glowing sheen gliding around the outline.
  float wSoft = p_width * 0.6;
  float softA = (stroke(dCap, wSoft) * 0.85 + 0.62 * halo(max(abs(dCap) - wSoft, 0.0), 0.09)) * crest * 0.82 * p_strength;

  float useSoft = smoothstep(0.15, 0.35, EDGE);
  float a = mix(flatA, softA, useSoft) * step(0.0001, p_strength) * edgeMask;
  vec3 rgb = mix(c1, c0, clamp(crest * 1.15, 0.0, 1.0));
  return vec4(rgb, clamp(a, 0.0, 1.0));
}`,
});
