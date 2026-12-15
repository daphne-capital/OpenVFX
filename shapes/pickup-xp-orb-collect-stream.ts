// Shapes for pickup.xp-orb-collect-stream: a radial split-open bloom where a defeated foe releases XP orbs
// (`orbBloom`) and a faceted absorption chime crest where the stream lands (`xpCollectCrest`).
import { defineShape } from '../core/define.ts';

export const orbBloom = defineShape({
  name: 'orb-bloom',
  about:
    'A radial split-open bloom star that bursts outward when XP orbs scatter: c0 bright petals, c1 inner halo ring, and c2 crisp accent tips.',
  params: {
    /** Outer reach of the bloom petals, strictly inside 0.72 so soft halo never clips the quad. */
    radius: 0.68,
    /** Number of radial petals, rounded to a whole number. */
    petals: 8,
    /** Inner hollow opening ratio as the bloom splits open (0 closed .. 0.65 wide open). */
    hollow: 0.25,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float rad = clamp(p_radius, 0.2, 0.72);
  float n = max(4.0, floor(p_petals + 0.5));
  float hol = clamp(p_hollow, 0.0, 0.68) * rad;

  float r = length(uv);
  float ang = atan(uv.y, uv.x) + SEED * 6.2831853;
  float lobe = 0.5 + 0.5 * cos(ang * n);
  float edgeR = rad * mix(0.56, 1.0, pow(lobe, 1.35));

  // Hollowed petal ring SDF: splits open from the centre as orbs burst free.
  float dOuter = r - edgeR;
  float dInner = hol - r;
  float d = max(dOuter, dInner);

  // Colour bands: c1 deeper inner ring, c0 bright petal body, c2 luminous outer petal tips.
  float tipMask = smoothstep(0.55, 0.92, lobe) * smoothstep(rad * 0.48, rad * 0.78, r);
  float innerRim = 1.0 - smoothstep(hol, hol + rad * 0.24, r);
  vec3 col = mix(c0, c1, innerRim * 0.85);
  col = mix(col, c2, tipMask * 0.9);

  float softGlow = smoothstep(0.18, 0.5, EDGE);
  float a = max(fill(d), softGlow * 0.42 * halo(max(d, 0.0), 0.1));

  return vec4(inked(col, d), a);
}
`,
});

export const xpCollectCrest = defineShape({
  name: 'xp-collect-crest',
  about:
    'A faceted four-point absorption crest that chimes when an XP orb stream lands: c0 diamond core, c1 outer ring accent, and c2 bright cross rays.',
  params: {
    /** Outer reach of the four-point star, inside 0.72 for clean quad margin. */
    radius: 0.68,
    /** Ring expansion radius around the diamond star. */
    ring: 0.52,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float rad = clamp(p_radius, 0.2, 0.72);
  float ringR = clamp(p_ring, 0.18, 0.66);

  // Crisp four-point concave diamond star.
  vec2 a = abs(uv);
  float starR = pow(pow(max(a.x, 1e-4), 0.62) + pow(max(a.y, 1e-4), 0.62), 1.0 / 0.62);
  float dStar = (starR - rad) * 0.72;

  // Concentric absorption halo ring surrounding the star.
  float r = length(uv);
  float ringW = max(0.068, PIXEL * 1.15);
  float dRing = abs(r - ringR) - ringW;
  float d = min(dStar, dRing);

  // Colour layering: c1 outer ring, c0 star facets, c2 hot inner cross rays.
  float onStar = fillw(dStar, 0.14);
  float crossRay = max(
    fillw(a.x - max(0.04, PIXEL * 0.95), 0.12) * (1.0 - smoothstep(rad * 0.3, rad * 0.84, a.y)),
    fillw(a.y - max(0.04, PIXEL * 0.95), 0.12) * (1.0 - smoothstep(rad * 0.3, rad * 0.84, a.x))
  );
  vec3 col = mix(c1, c0, onStar);
  col = mix(col, c2, clamp(crossRay * onStar, 0.0, 1.0));

  float softGlow = smoothstep(0.18, 0.5, EDGE);
  float aOut = max(fill(d), softGlow * 0.42 * halo(max(d, 0.0), 0.1));

  float inkD = d * 1.4;
  return vec4(inked(col, inkD), aOut);
}
`,
});
