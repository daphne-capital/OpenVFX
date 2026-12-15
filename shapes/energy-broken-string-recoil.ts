// Acoustic twang ring shape for energy.broken-string-recoil: a standing-wave harmonic ring with an inner overtone.
import { defineShape } from '../core/define.ts';

/**
 * A vibrating acoustic shock ring: a primary harmonic ring modulated by standing-wave ripples around its rim,
 * paired with a thinner counter-phased inner overtone ring. Works cleanly in both soft-light and flat themes:
 * on flat themes (EDGE < 0.2) it draws solid, inked rings that vanish crisply once thinned below ~1.5 pixels.
 */
export const twangRing = defineShape({
  name: 'twang-ring',
  about: 'A vibrating acoustic shock ring with harmonic standing-wave ripples and an inner overtone ring.',
  params: {
    radius: 0.72,
    width: 0.1,
    ripples: 6,
    rippleAmp: 0.045,
    phase: 0,
    overtone: 0.58,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float wave = sin(ang * p_ripples + p_phase) * p_rippleAmp;

  float r1 = p_radius + wave;
  float w1 = p_width * 0.5;
  float dr1 = r - r1;
  float d1 = abs(dr1) - w1;

  float hasInner = step(0.05, p_overtone);
  float r2 = p_radius * p_overtone - wave * 0.65;
  float w2 = p_width * 0.34;
  float dr2 = r - r2;
  float d2 = mix(10.0, abs(dr2) - w2, hasInner);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float a1 = 0.0;
  float a2 = 0.0;
  if (EDGE < 0.2) {
    float minFlat = max(0.015, 1.15 * px);
    a1 = stroke(dr1, max(w1, 0.9 * PIXEL)) * step(minFlat, w1);
    a2 = hasInner * stroke(dr2, max(w2, 0.9 * PIXEL)) * step(minFlat * 0.85, w2);
  } else {
    a1 = max(fill(d1), EDGE * 0.52 * p_bloom * halo(max(d1, 0.0), p_width * 1.45 + 0.02));
    a2 = hasInner * max(fill(d2), EDGE * 0.46 * p_bloom * halo(max(d2, 0.0), p_width * 1.1 + 0.015)) * 0.92;
  }

  float a = max(a1, a2);
  float innerPick = step(d2, d1) * hasInner;

  vec3 outerCol = mix(c0, c2, clamp(0.5 - abs(dr1) / max(w1, 0.001) * 0.5, 0.0, 1.0));
  vec3 innerCol = mix(c1, c2, clamp(0.45 - abs(dr2) / max(w2, 0.001) * 0.45, 0.0, 1.0));
  vec3 baseCol = mix(outerCol, innerCol, innerPick);

  float d = min(d1, d2);
  float wUse = mix(w1, w2, innerPick);
  float inkD = d * max(1.0, 0.12 / max(wUse, 1e-4));
  return vec4(inked(baseCol, inkD), a);
}`,
});
