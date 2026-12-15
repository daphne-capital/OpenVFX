// Cosmic pitch-bend comet shapes: an aerodynamic four-point celestial comet head (`cometStarHead`) and a resonant
// string-pluck harmonic launch crest (`pluckNode`).
import { defineShape } from '../core/define.ts';

/**
 * Four-point celestial comet star head with an aerodynamic swept coma tail pointing along -x (rotate layer to match
 * velocity tangent along the pitch-bend arc).
 */
export const cometStarHead = defineShape({
  name: 'comet-star-head',
  about: 'A four-point celestial comet head with swept coma wings aligned along +x. c0 star body, c1 swept coma accent wings, c2 hot celestial core.',
  thin: '',
  params: {
    /** Overall star reach inside the quad, 0.3..0.72. */
    radius: 0.66,
    /** Swept coma trail elongation behind the star along -x, 0.2..1. */
    sweep: 0.75,
    /** Soft starlight glow on soft-edged themes. */
    bloom: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  float R = clamp(p_radius, 0.25, 0.72);
  // Crisp four-point star SDF (horizontal lance longer along flight axis +x/-x, vertical spikes sleek).
  vec2 q = abs(uv);
  float dStarX = max(q.x - R, q.y - R * 0.22 * (1.0 - clamp(q.x / max(R, 1e-4), 0.0, 1.0)));
  float dStarY = max(q.y - R * 0.82, q.x - R * 0.22 * (1.0 - clamp(q.y / max(R * 0.82, 1e-4), 0.0, 1.0)));
  float dStar = min(dStarX, dStarY);

  // Aerodynamic swept coma teardrop hugging behind the nose along -x.
  vec2 comaP = vec2((uv.x + 0.14 * R * p_sweep) / max(0.55 + 0.32 * p_sweep, 0.4), uv.y / 0.46);
  float dComa = (length(comaP) - R * 0.62) * 0.55;
  float d = min(dStar, dComa);

  float edgeFade = 1.0 - smoothstep(0.86, 0.99, max(q.x, q.y));
  float solid = fillw(d, 0.14) * edgeFade;
  float glowA = EDGE * p_bloom * 0.62 * halo(max(d, 0.0), 0.20) * edgeFade;
  float a = max(solid, glowA);

  float r = length(uv) / max(R, 1e-4);
  float onWing = smoothstep(0.28, 0.85, r) * step(dComa, dStar + 0.04);
  float coreMask = 1.0 - smoothstep(0.08, 0.46, r);
  vec3 col = mix(c0, c1, clamp(onWing * 0.85 + smoothstep(0.42, 0.9, r) * 0.45, 0.0, 1.0));
  col = mix(col, c2, clamp(coreMask * 0.95, 0.0, 1.0));

  vec3 outCol = mix(c1, inked(col, d), clamp(solid / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, a);
}`,
});

/**
 * Harmonic string-pluck launch crest: an expanding diamond-ring resonance ripple with a taut vibrating string bar
 * marking where the caster's fingertip slides off the theorbo neck.
 */
export const pluckNode = defineShape({
  name: 'pluck-node',
  about: 'A harmonic string-pluck diamond crest and vibrating string line at the comet launch point. c0 outer harmonic ring, c1 vibrating string accent, c2 bright node centre.',
  thin: '',
  params: {
    /** Outer ring expansion radius inside the quad, 0.15..0.74. */
    radius: 0.68,
    /** Ring thickness, 0..0.16. */
    width: 0.09,
    /** String vibration amplitude, 0..0.2. */
    vib: 0.08,
    /** Soft glow on soft-edged themes. */
    bloom: 0.7,
  },
  glsl: `vec4 shape(vec2 uv) {
  float R = clamp(p_radius, 0.1, 0.74);
  float w = max(p_width, 0.0);
  float cut = step(0.012, w);

  // Slightly diamond-faceted harmonic resonance ring.
  float r = mix(length(uv), (abs(uv.x) + abs(uv.y)) * 0.78, 0.28);
  float dRing = abs(r - R) - w * 0.5;

  // Taut vibrating theorbo string bar crossing through the pluck node (thick enough to read crisply in toon/pixel).
  float strY = uv.y - p_vib * sin(uv.x * 8.0 + U * 18.84955) * (1.0 - smoothstep(0.35, 0.78, abs(uv.x)));
  float dStr = max(abs(strY) - max(w * 0.55, PIXEL * 1.1), abs(uv.x) - R * 1.02);
  // Crisp diamond harmonic node pip at the fingertip pluck centre.
  float pipR = min(R * 0.48, max(w * 0.85, 0.055));
  float dPip = (abs(uv.x) + abs(uv.y)) - pipR;
  float d = min(min(dRing, dStr), dPip);

  float edgeFade = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float solid = fillw(d, 0.14) * edgeFade * cut;
  float glowA = EDGE * p_bloom * 0.52 * halo(max(d, 0.0), 0.16) * edgeFade * cut;
  float a = max(solid, glowA);

  float onStr = 1.0 - smoothstep(-0.01, 0.01, dStr - dRing);
  float centerHot = 1.0 - smoothstep(0.05, 0.26, length(uv));
  vec3 col = mix(c0, c1, clamp(onStr * 0.9, 0.0, 1.0));
  col = mix(col, c2, clamp(centerHot * 0.9, 0.0, 1.0));

  float inkD = d * max(1.0, 0.09 / max(w, 1e-4));
  vec3 outCol = mix(c1, inked(col, inkD), clamp(solid / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, a);
}`,
});
