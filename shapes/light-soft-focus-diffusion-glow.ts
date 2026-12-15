// Shapes for light.soft-focus-diffusion-glow: a warm candle-rim edge-bleed halo diffused across woven linen,
// and soft-focus gauze diffraction rays radiating cleanly in both glowing and flat art styles.
import { defineShape } from '../core/define.ts';

/**
 * A soft-focus edge-bleed diffusion halo over woven linen.
 * In soft themes (p_solid < 0.5) it bleeds a lush buttery rim haze modulated by crisp woven horizontal/vertical
 * linen threads catching the leaked light; in flat themes (p_solid >= 0.5) it renders airy concentric cel-shaded
 * diffusion rings, woven cross-weave light dashes, and a bright candle-rim core — never a heavy solid sticker.
 */
export const diffusionHalo = defineShape({
  name: 'diffusion-halo',
  about:
    'A soft-focus edge-bleed halo modulated by woven linen grain: c0 main warm bleed, c1 bright inner rim, c2 outer fabric spill.',
  params: {
    /** Outer reach of the halo inside the quad (0.55..0.92). */
    radius: 0.86,
    /** Warmth and intensity of the inner bleed (0.3..1.9). */
    warmth: 1.0,
    /** Strength of the woven linen cross-grain texture (0.15..2.0). */
    weave: 1.0,
    /** Depth of the 2 s breathing swell (0.2..2.0). */
    breath: 1.0,
    /** Constant per-play phase offset 0..1 from fx.rand. */
    phase: 0,
    /** 1 for flat themes (fx.look.solid > 0), 0 for soft-light themes. */
    solid: 0,
    /** 1 on light soft backdrops so dark core stays crisp on the rim rather than muddying the haze. */
    onLight: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float b = 0.5 - 0.5 * cos(U * tau);
  float swell = 1.0 + 0.08 * clamp(p_breath, 0.0, 2.0) * (b - 0.5);
  float rad = clamp(p_radius, 0.01, 0.96) * swell;
  if (rad < 0.02) return vec4(0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float phaseRad = p_phase * tau;

  // Fine silky woven linen cross-grain catching the leaked candlelight (high-frequency fabric threads, never a coarse grid).
  vec2 wuv = rot2(p_phase * 0.45) * uv;
  float freq = 46.0;
  float warp = 0.5 + 0.5 * cos(wuv.x * freq);
  float weft = 0.5 + 0.5 * cos(wuv.y * freq);
  float weaveGrid = 0.5 * warp + 0.5 * weft;
  float weaveCross = max(pow(warp, 3.0), pow(weft, 3.0));
  float linen = mix(1.0, 0.82 + 0.18 * weaveGrid, clamp(p_weave * 0.65, 0.0, 1.0));

  float wobble = 1.0 + 0.028 * sin(ang * 3.0 + U * tau + phaseRad) + 0.018 * cos(ang * 5.0 - U * tau);
  float rn = r / max(rad * wobble, 0.01);

  if (p_solid > 0.5) {
    // Flat / pixel themes: airy concentric diffusion rings + woven linen light-ticks + glowing candle core.
    float rimR = rad * 0.30;
    float midR = rad * 0.56;
    float outR = rad * 0.84;

    float dCore = r - rimR;
    // Mid luminous bleed ring (solid primary band with gentle breathing thickness).
    float midW = max(rad * (0.075 + 0.025 * clamp(p_warmth, 0.3, 1.9)), 0.85 * PIXEL);
    float dMidRing = abs(r - midR) - midW;

    // Outer dashed woven-linen light-scatter halo (8 crisp light arcs catching the fabric weave).
    float outW = max(rad * 0.048, 0.72 * PIXEL);
    float arcSector = tau / 8.0;
    float arcA = abs(mod(ang + phaseRad * 0.25 + arcSector * 0.5, arcSector) - arcSector * 0.5);
    float arcLen = (0.16 + 0.14 * clamp(p_weave * 0.5, 0.1, 1.0));
    float dOutArc = max(abs(r - outR) - outW, (arcA - arcLen) * outR);

    // Subtle woven thread highlights bridging inner rim and mid halo along the linen axes.
    float threadW = max(0.026 * clamp(0.6 + 0.4 * p_weave, 0.5, 1.3), 0.65 * PIXEL);
    float dAxisX = max(abs(wuv.y) - threadW, max(abs(wuv.x) - outR * 0.86, rimR * 0.8 - abs(wuv.x)));
    float dAxisY = max(abs(wuv.x) - threadW, max(abs(wuv.y) - outR * 0.86, rimR * 0.8 - abs(wuv.y)));
    float dWeave = min(dAxisX, dAxisY);

    float d = min(min(dCore, dMidRing), min(dOutArc, dWeave));
    float cov = fillw(d, 0.26);
    if (cov < 0.002) return vec4(0.0);

    float inCore = fillw(dCore, 0.22);
    float inHot = fillw(r - rimR * 0.55, 0.2);
    float inMid = fillw(dMidRing, 0.22);
    vec3 col = c2;
    col = mix(col, c0, clamp(inMid * 0.92 + inCore * 0.95, 0.0, 1.0));
    col = mix(col, c1, inHot * 0.88);
    float inkD = d * max(1.0, 0.095 / max(outW, 0.01));
    return vec4(inked(col, inkD), cov);
  }

  // Soft themes: rich buttery candle edge-bleed haze across woven linen + glowing candle rim.
  float quadGuard = 1.0 - smoothstep(0.84, 0.99, r);
  float warm = clamp(p_warmth, 0.3, 1.9);

  float outerHaze = pow(clamp(1.0 - rn, 0.0, 1.0), 1.48) * (0.58 + 0.22 * warm) * linen;
  float midBleed = pow(clamp(1.0 - rn * 1.32, 0.0, 1.0), 1.9) * (0.62 + 0.22 * warm);
  float dCandleRim = abs(r - rad * 0.25) - rad * 0.05;
  float rimGlow = max(fillw(dCandleRim, 0.16), EDGE * 0.72 * halo(max(dCandleRim, 0.0), rad * 0.26));
  float innerPool = pow(clamp(1.0 - r / max(rad * 0.36, 0.01), 0.0, 1.0), 1.55) * 0.86;

  // Subtle silky woven thread shimmer across the mid halo zone + warm radial edge-bleed falloff.
  float weaveRing = smoothstep(0.22, 0.46, rn) * (1.0 - smoothstep(0.58, 0.96, rn));
  float weaveHighlight = weaveCross * weaveRing * 0.14 * clamp(p_weave, 0.0, 1.8);

  float alpha = clamp(max(max(outerHaze + weaveHighlight, midBleed), max(rimGlow * 0.86, innerPool)) * quadGuard, 0.0, 1.0);

  vec3 col = mix(c2, c0, clamp(midBleed * 1.05 + (1.0 - rn) * 0.45 + weaveHighlight, 0.0, 1.0));
  float coreMix = mix(clamp(innerPool * 0.7 + rimGlow * 0.58, 0.0, 1.0), clamp(rimGlow * 0.34, 0.0, 0.45), step(0.5, p_onLight));
  col = mix(col, c1, coreMix);
  return vec4(col, alpha);
}`,
});

/**
 * Soft-focus lens/gauze diffraction star rays radiating symmetrically from the candle rim.
 * Painted in c0 (accent), c1 (core), c2 (secondary) so the accent colour claims a bold, luminous share across themes.
 */
export const diffusionRays = defineShape({
  name: 'diffusion-rays',
  about:
    'Soft-focus gauze diffraction star rays: silky feathered shafts in soft themes, crisp inked star petals in flat themes.',
  params: {
    /** Number of symmetrical diffraction rays (4, 6, or 8). */
    rays: 4,
    /** Radial reach of the rays inside the quad (0.35..0.94). */
    reach: 0.86,
    /** Breath swell modulation amplitude (0.2..2.0). */
    breath: 1.0,
    /** Whole turns per 2 s loop (0 keeps the gauze grid aligned). */
    spin: 0,
    /** Constant per-play orientation offset in radians. */
    angle: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** 1 on light soft backdrops so dark core stays subtle. */
    onLight: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float b = 0.5 - 0.5 * cos(U * tau);
  float reach = clamp(p_reach, 0.01, 0.96) * (0.90 + 0.14 * clamp(p_breath, 0.0, 2.0) * b);
  if (reach < 0.02) return vec4(0.0);

  float nRays = max(4.0, floor(p_rays * 0.5 + 0.5) * 2.0);
  float rot = p_angle + U * tau * floor(p_spin + 0.5);
  vec2 p = rot2(-rot) * uv;

  float r = length(p);
  float ang = atan(p.y, p.x);
  float sector = tau / nRays;
  float localA = mod(ang + sector * 0.5, sector) - sector * 0.5;
  vec2 rp = vec2(cos(localA), abs(sin(localA))) * r;

  float t = clamp(rp.x / max(reach, 0.01), 0.0, 1.0);
  // Slender silky gauze star shafts (slightly sleeker in soft themes so they harmonize with the linen haze).
  float rayW = mix(mix(0.082, 0.105, step(0.5, p_solid)), 0.01, pow(t, 0.7)) * (0.65 + 0.35 * (4.0 / nRays));
  float dRay = max(rp.y - max(rayW, 0.65 * PIXEL), rp.x - reach);
  dRay = max(dRay, -rp.x);
  float dHub = r - reach * 0.13;
  float d = min(dRay, dHub);

  if (p_solid > 0.5) {
    float cov = fillw(d, 0.24);
    if (cov < 0.002) return vec4(0.0);
    float inHub = fillw(r - reach * 0.12, 0.2);
    float tipShade = smoothstep(0.48, 0.95, t);
    vec3 col = mix(c0, c2, step(0.58, tipShade) * 0.42);
    col = mix(col, c1, inHub * 0.85);
    float inkD = d * max(1.0, 0.10 / max(rayW, 0.01));
    return vec4(inked(col, inkD), cov);
  }

  float quadGuard = 1.0 - smoothstep(0.86, 0.99, r);
  float shaft = max(fillw(dRay, 0.16), EDGE * 0.68 * halo(max(dRay, 0.0), rayW * 2.4 + 0.032));
  float lengthFade = (1.0 - smoothstep(0.62, 1.0, t)) * smoothstep(0.0, 0.06, rp.x);
  float hub = max(fillw(dHub, 0.2), EDGE * 0.68 * halo(max(dHub, 0.0), reach * 0.20));
  float alpha = clamp(max(shaft * lengthFade * 0.72, hub * 0.65) * quadGuard, 0.0, 1.0);

  vec3 col = mix(c0, c2, clamp(t * 0.5, 0.0, 0.55));
  float coreShare = mix(clamp(hub * 0.62 + (1.0 - t) * 0.26, 0.0, 0.85), clamp(hub * 0.28, 0.0, 0.35), step(0.5, p_onLight));
  col = mix(col, c1, coreShare);
  return vec4(col, alpha);
}`,
});
