import { defineShape } from '../core/define.ts';

/**
 * Asymmetric heel push-off recoil crescent and outer scuff ripple on the mat.
 * Designed for ground space with generous UV margins so halos never clip the quad border.
 * c0 is the main heel crescent, c1 the hot push rim, c2 the outer recoil ripple.
 */
export const heelSpringMat = defineShape({
  name: 'heel-spring-mat',
  about: 'An asymmetric heel push-off crescent and trailing mat recoil ripple.',
  params: { radius: 0.56, width: 0.13, shift: 0.09, ripple: 0.72, spin: 0 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float c = cos(p_spin);
  float s = sin(p_spin);
  vec2 q = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);

  // Main heel recoil arc, offset slightly along the push direction for athletic asymmetry.
  vec2 qMain = q - vec2(0.0, -p_shift * 0.35);
  float rMain = length(qMain);
  float ang = rMain > 1e-4 ? atan(qMain.y, qMain.x) : 0.0;
  // Slightly heavier along the heel press edge while staying uniform enough to snap cleanly in pixel themes.
  float baseHalf = p_width * 0.5;
  float weight = 0.84 + 0.16 * cos(ang + 1.5707963);
  float halfW = baseHalf * weight;
  if (EDGE < 0.2) {
    halfW = max(halfW, 0.8 * px);
  }
  float dMain = abs(rMain - p_radius) - halfW;

  // Secondary outer scuff ripple expanding ahead of the main recoil ring.
  float rRip = length(q);
  float ripW = p_width * 0.34;
  float dRip = abs(rRip - p_ripple) - ripW;

  // Flat themes cut cleanly using uniform widths so the whole ring vanishes cohesively with no C-scrap or ghost.
  float flatMaskMain = EDGE < 0.2 ? step(0.8 * px, baseHalf) : 1.0;
  float flatMaskRip = EDGE < 0.2 ? step(0.8 * px, ripW) : 1.0;

  // Soft edge guard prevents halo glow from ever touching the quad border (flat themes stay fully opaque).
  float edgeFade = EDGE < 0.2 ? 1.0 : 1.0 - smoothstep(0.86, 0.98, max(abs(uv.x), abs(uv.y)));

  float aMain = max(
    fill(dMain),
    EDGE * 0.52 * halo(max(dMain, 0.0), halfW * 1.8 + 0.025)
  ) * flatMaskMain * edgeFade;

  float ripOpacity = EDGE < 0.2 ? 1.0 : 0.88;
  float aRip = max(
    fill(dRip) * ripOpacity,
    EDGE * 0.42 * halo(max(dRip, 0.0), ripW * 1.8 + 0.02)
  ) * flatMaskRip * edgeFade;

  // Scale ink distance on thin bands so toon outlines stay crisp instead of turning all-ink.
  float inkMain = dMain * max(1.0, 0.1 / max(halfW, 1e-4));
  float inkRip = dRip * max(1.0, 0.1 / max(ripW, 1e-4));

  float coreMix = smoothstep(halfW, -halfW * 0.3, abs(rMain - p_radius));
  vec3 colMain = inked(mix(c0, c1, coreMix * 0.75), inkMain);
  vec3 colRip = inked(mix(c2, c0, 0.25), inkRip);

  float a = max(aMain, aRip);
  float m = aMain / max(aMain + aRip * 0.85, 1e-4);
  vec3 rgb = mix(colRip, colMain, clamp(m, 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Upward pleated light fan flicking up from under the performer's back heel at takeoff.
 * Generous UV margins keep halos well inside the quad.
 * c0 is the main fan tint, c1 the hot heel root, c2 the outer glittering ray tips.
 */
export const glitterFanBurst = defineShape({
  name: 'glitter-fan-burst',
  about: 'An upward pleated fan of bright rays flicking from under a heel at takeoff.',
  params: { reach: 1.15, inner: 0.16, spread: 0.85, ribs: 9, tilt: 0, width: 1 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 pivot = vec2(0.0, -0.62);
  vec2 q = uv - pivot;
  float r = length(q);
  float ang = r > 1e-4 ? atan(q.x, q.y) : 0.0;
  float aRel = ang - p_tilt;

  float halfSpan = max(p_spread * 0.5, 0.18);
  // Smooth pleated rays radiating through the fan sector with a clean rounded valley floor.
  float freq = max(p_ribs, 3.0) * 3.14159265 / max(halfSpan, 0.18);
  float pleat = 0.5 + 0.5 * cos(aRel * freq);
  float alt = 0.5 + 0.5 * cos(aRel * freq * 0.5 + SEED * 6.2831853);
  float env = cos(clamp(aRel / max(halfSpan, 0.18), -1.0, 1.0) * 1.1);
  float rayLen = p_reach * (0.52 + 0.34 * pow(pleat, 1.35) + 0.14 * alt) * (0.68 + 0.32 * max(env, 0.0));

  // Inner cutoff chases outer edge as width falls toward 0 so flat themes wipe away cleanly.
  float band = max(rayLen - p_inner, 0.0) * clamp(p_width, 0.0, 1.0);
  float rLo = rayLen - band;
  float dRad = max(rLo - r, r - rayLen);
  float dAng = (abs(aRel) - halfSpan) * r;
  float d = max(dRad, dAng);

  float flatMask = EDGE < 0.2 ? step(0.8 * px, band * 0.5) : 1.0;
  float edgeFade = EDGE < 0.2 ? 1.0 : 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float a = max(
    fill(d),
    EDGE * 0.52 * halo(max(d, 0.0), 0.1 * clamp(p_width, 0.0, 1.0) + 0.02)
  ) * flatMask * edgeFade;

  float radialT = clamp((r - rLo) / max(rayLen - rLo, 1e-4), 0.0, 1.0);
  vec3 fanCol = mix(c1, mix(c0, c2, smoothstep(0.32, 0.92, radialT)), smoothstep(0.0, 0.5, radialT));
  float inkD = d * max(1.0, 0.1 / max(band * 0.5, 1e-4));
  return vec4(inked(fanCol, inkD), a);
}`,
});
