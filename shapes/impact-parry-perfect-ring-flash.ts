// Shapes for impact.parry-perfect-ring-flash: a razor-sharp taut gong parry ring with harmonic shimmer and an
// anisotropic 4-point blade-clash glint star. Only c0, c1, c2 and INK are used so every theme and recolour holds.
import { defineShape } from '../core/define.ts';

/**
 * A taut, razor-sharp expanding parry ring that vibrates like a struck brass gong: a subtle high-frequency radial
 * tremor paired with harmonic standing-wave brightness shimmer along its inner lip. Its edge sharpens as it grows.
 * `radius` stays <= 0.72 inside the quad so shimmer and halo never clip the border.
 * Paint with color 'primary', color2 'core' (or 'primary' when own-recoloured), color3 'accent'.
 */
export const parryGongRing = defineShape({
  name: 'impact-parry-gong-ring',
  about: 'A taut expanding parry ring with subtle gong shiver whose edge sharpens as it grows and thins cleanly away.',
  params: { radius: 0.55, width: 0.08, shiver: 0.005, nodes: 12, sharp: 0.6, px: 0 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  if (p_width <= 0.0008 || p_radius <= 0.005) return vec4(c0, 0.0);
  float r = length(uv);
  float ang = atan(uv.y, uv.x + 1e-5);
  float harmonic = sin(ang * p_nodes + fract(PLAY) * 6.2831853 + U * 9.424778);
  // Taut circular gong ring: fine high-frequency tremor plus crisp standing-wave thickness and sheen shimmer.
  float rr = p_radius + harmonic * p_shiver;
  float hard = step(0.5, p_px);
  float shim = min(1.0, p_shiver * 130.0);
  float wMod = 1.0 + 0.16 * harmonic * shim;
  float w = max(p_width * wMod, hard * max(PIXEL * 1.15, 0.018));
  float d = abs(r - rr) - w * 0.5;

  // Edge sharpens as the ring expands: soft impact birth, razor-crisp peak.
  float edgeScale = mix(0.36, 0.09, clamp(p_sharp, 0.0, 1.0));
  float body = mix(fillw(d, edgeScale), step(d, 0.0), hard);

  // Hot razor specular crest along the centreline and vivid resonance lip along the inner rim.
  float dCrest = abs(r - rr) - w * 0.22;
  float crest = mix(fillw(dCrest, 0.09), step(dCrest, 0.0), hard) * body;
  float innerBias = smoothstep(-w * 0.05, max(w * 0.46, 0.005), rr - r) * body;
  float sheen = 0.55 + 0.45 * harmonic * shim;

  // Keep ink outlines proportional on thin rings so toon never turns a thinning ring solid black.
  float inkD = d * max(1.0, 0.13 / max(w, 0.005));
  vec3 base = mix(c0, c2, clamp(0.75 * innerBias * (0.72 + 0.38 * sheen), 0.0, 1.0));
  vec3 col = mix(inked(base, inkD), c1, crest * 0.88);

  // Soft harmonic bloom on soft-light themes only, kept well inside the quad.
  float soft = smoothstep(0.15, 0.4, EDGE);
  float glowA = soft * EDGE * 0.52 * halo(max(d, 0.0), min(0.14, w * 2.2 + 0.026));
  vec3 outCol = mix(mix(c0, c2, 0.35), col, body);
  return vec4(outCol, max(body, glowA));
}`,
});

/**
 * A dramatic anisotropic 4-point blade-clash glint star with long needle flares, crisp diagonal guard spurs and a
 * pinched concave star core that collapses smoothly with the needles (never leaving a boxy square behind).
 * Scaled inside 0.82 of the quad so its halo never clips the border.
 * Paint with color 'primary', color2 'core' (or 'primary' when own-recoloured), color3 'accent'.
 */
export const parryCrossStar = defineShape({
  name: 'impact-parry-cross-star',
  about: 'A dramatic four-point blade-clash parry star with long needle flares, diagonal spurs and a sharp star core.',
  params: { angle: 0.35, pinch: 1, px: 0 },
  thin: 'pinch',
  glsl: `float spikeDist(vec2 p, float len, float halfW) {
  vec2 ap = abs(p);
  float t = clamp(ap.x / max(len, 1e-4), 0.0, 1.0);
  float w = halfW * (1.0 - t) * (1.0 - 0.5 * t);
  return max(ap.x - len, ap.y - w);
}

vec4 shape(vec2 uv) {
  if (p_pinch <= 0.015) return vec4(c0, 0.0);
  vec2 p = rot2(-p_angle) * uv;
  float hard = step(0.5, p_px);
  float pw = max(p_pinch, hard * 0.32);
  float fade = smoothstep(0.02, 0.38, p_pinch);

  // Dramatic asymmetric blade-clash needles that taper cleanly into a sharp pinpoint as pinch falls.
  float lenScale = mix(0.45, 1.0, fade);
  float dH = spikeDist(p, 0.82 * lenScale, 0.088 * pw);
  float dV = spikeDist(p.yx, 0.62 * lenScale, 0.076 * pw);
  float dMain = min(dH, dV);

  // Crisp diagonal guard spurs (accent colour tier).
  vec2 dp = rot2(0.7853982) * p;
  float dD1 = spikeDist(dp, 0.42 * lenScale, 0.064 * pw);
  float dD2 = spikeDist(dp.yx, 0.42 * lenScale, 0.064 * pw);
  float dDiag = min(dD1, dD2);

  // Sharp specular core star (scales linearly with pw so it never outlives the needles as a boxy square).
  float dCore = (abs(p.x) + abs(p.y)) * 0.7071068 - 0.135 * pw * fade;

  float fMain = mix(fillw(dMain, 0.18), step(dMain, 0.0), hard);
  float fDiag = mix(fillw(dDiag, 0.18), step(dDiag, 0.0), hard);
  float fCore = mix(fillw(dCore, 0.16), step(dCore, 0.0), hard);

  float inkScale = max(1.0, 0.14 / max(0.085 * pw, 0.008));
  vec3 col = inked(c2, dDiag * inkScale);
  float a = fDiag;
  col = mix(col, inked(c0, dMain * inkScale), fMain);
  a = max(a, fMain);
  col = mix(col, inked(c1, dCore * inkScale), fCore);
  a = max(a, fCore);

  float soft = smoothstep(0.15, 0.4, EDGE);
  float dAll = min(min(dMain, dDiag), dCore);
  float glowA = soft * EDGE * 0.5 * fade * halo(max(dAll, 0.0), 0.13);
  vec3 outCol = mix(mix(c0, c2, 0.4), col, a);
  return vec4(outCol, max(a, glowA));
}`,
});
