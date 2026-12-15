// Lucid Dream Reality Shift shapes:
// - dreamSigil: the crisp spoken-word command crest at the dreamer's feet.
// - dreamPlain: the painterly dreamed plain wake where gray grass warms behind the advancing wave front.
// - dreamCommandRing: an organic brushstroke command ring that spreads outward and thins away at the horizon.
import { defineShape } from '../core/define.ts';

const SIGIL_GLSL = `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.08);
  float w = max(p_width, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float on = step(mix(0.002, 1.0 * px, S), w);

  vec2 q = rot2(p_spin * U + p_phase * TURN) * uv;
  float r = length(q);

  // Inner circle + 8-point dream-compass star (two crossed elongated diamonds).
  float dRing = abs(r - R * 0.72) - w * 0.65;
  vec2 a1 = abs(q);
  vec2 a2 = abs(rot2(0.78539816) * q);
  float dStar1 = max(a1.x * 0.36 + a1.y * 0.93, a1.y * 0.36 + a1.x * 0.93) - R * 0.92;
  float dStar2 = max(a2.x * 0.48 + a2.y * 0.88, a2.y * 0.48 + a2.x * 0.88) - R * 0.56;
  float dStar = min(abs(dStar1) - w * 0.52, abs(dStar2) - w * 0.45);
  float d = min(dRing, dStar);

  float solidCov = fill(d) * on;
  float edgeFade = 1.0 - smoothstep(0.86, 1.0, length(uv));
  float bloom = (1.0 - S) * EDGE * 0.58 * halo(max(d, 0.0), w * 2.2 + 0.04) * edgeFade * on;
  float cov = max(solidCov, bloom);

  float starShare = 1.0 - smoothstep(-0.01, 0.01, dStar - dRing);
  vec3 baseRgb = mix(c1, c2, starShare);
  baseRgb = mix(baseRgb, c0, 1.0 - smoothstep(0.0, R * 0.38, r));
  float inkD = d * max(1.0, 0.09 / max(w, 1e-4));
  vec3 rgb = mix(c2, inked(baseRgb, inkD), clamp(solidCov / max(cov, 1e-4), 0.0, 1.0));
  return vec4(rgb, cov);
}
`;

export const dreamSigil = defineShape({
  name: 'dream-sigil',
  about: 'A spoken-command compass sigil on the ground: c0 hot centre, c1 inner ring, c2 star rays.',
  params: {
    radius: 0.72,
    width: 0.06,
    spin: 0.6,
    solid: 0,
    phase: 0,
  },
  thin: 'width',
  glsl: SIGIL_GLSL,
});

const PLAIN_GLSL = `
float dreamArcSdf(vec2 p, float ra, float halfA, float w) {
  p.y = abs(p.y);
  vec2 sc = vec2(cos(halfA), sin(halfA));
  float d = (p.y * sc.x > p.x * sc.y) ? length(p - sc * ra) : abs(length(p) - ra);
  return d - w;
}

vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float front = clamp(p_front, 0.02, 0.96);
  float inner = clamp(p_inner, 0.0, front);
  float strength = clamp(p_strength, 0.15, 1.8);
  float grainScale = max(0.3, p_grain);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // Wind-swept Cartesian grass-blade & brushstroke texture across the dreamed plain (no polar pinch at centre).
  vec2 windUv = rot2(p_phase * TURN + 0.42) * uv;
  float n1 = fbm(windUv * vec2(2.8, 7.2) * grainScale + vec2(p_phase * 5.0, 1.3));
  float n2 = vnoise(windUv * vec2(7.5, 2.4) * grainScale + vec2(2.7, p_phase * 4.0));
  float grass = clamp(0.62 * n1 + 0.38 * n2, 0.0, 1.0);

  // --- Soft themes: warm painterly wash sweeping behind the front and lifting smoothly from the centre ---
  float edgeNoise = (n1 - 0.5) * 0.085;
  float behindFront = 1.0 - smoothstep(front - 0.10 + edgeNoise, front + 0.02 + edgeNoise, r);
  float pastInner = smoothstep(inner - 0.14, inner + 0.08, r);
  float horizonFade = 1.0 - smoothstep(0.74, 0.96, r);
  float band = behindFront * pastInner * horizonFade;

  float nearFront = exp(-pow(max(0.0, front - r) / 0.15, 2.0));
  float softA = clamp(band * (0.26 + 0.36 * grass + 0.28 * nearFront) * (0.55 + 0.35 * strength), 0.0, 0.90);
  vec3 softRgb = mix(c0, c1, clamp(0.28 + 0.48 * grass + 0.32 * nearFront, 0.0, 1.0));
  softRgb = mix(softRgb, c2, clamp(nearFront * (0.52 + 0.28 * grass), 0.0, 1.0));

  // --- Flat themes (toon / pixel): organic rounded brushstroke grass arcs that taper cleanly to 0 before end ---
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float bandW = max(0.0, front - inner);
  float lifeFade = clamp(p_fade, 0.0, 1.0);
  float on = step(max(0.05, 2.5 * px), bandW) * step(0.18, lifeFade);

  // Outer ring of 5 staggered painted grass brushstrokes and inner ring of 5 offset shorter strokes.
  float seg = TURN / 5.0;
  float a1 = ang - p_phase * TURN;
  float id1 = floor(a1 / seg + 0.5);
  float h1 = hash21(vec2(mod(id1, 5.0) + 11.0, floor(p_phase * 89.0)));
  vec2 q1 = rot2(id1 * seg + p_phase * TURN) * uv;

  float rOuter = mix(inner, front, 0.68 + 0.10 * h1);
  float wOut = min(bandW * 0.24, (0.048 + 0.022 * strength) * lifeFade);
  float halfA1 = (0.24 + 0.12 * clamp(grainScale * 0.5, 0.0, 1.0) + 0.07 * h1) * (0.55 + 0.45 * lifeFade);
  float d1 = dreamArcSdf(q1, rOuter, halfA1, max(wOut, 0.85 * PIXEL));

  float a2 = ang - p_phase * TURN - seg * 0.5;
  float id2 = floor(a2 / seg + 0.5);
  float h2 = hash21(vec2(mod(id2, 5.0) + 29.0, floor(p_phase * 73.0)));
  vec2 q2 = rot2(id2 * seg + p_phase * TURN + seg * 0.5) * uv;

  float rInner = mix(inner, front, 0.30 + 0.12 * h2);
  float wIn = min(bandW * 0.20, (0.042 + 0.018 * strength) * lifeFade);
  float halfA2 = (0.20 + 0.10 * clamp(grainScale * 0.5, 0.0, 1.0) + 0.06 * h2) * (0.55 + 0.45 * lifeFade);
  float d2 = dreamArcSdf(q2, rInner, halfA2, max(wIn, 0.85 * PIXEL));

  float on1 = on * step(max(0.018, 0.80 * px), wOut) * step(rOuter, 0.88);
  float on2 = on * step(max(0.018, 0.80 * px), wIn) * step(0.14, rInner) * step(rInner, 0.84);
  float cov1 = fill(d1) * on1;
  float cov2 = fill(d2) * on2;
  float flatA = max(cov1, cov2);
  float ink1 = d1 * max(1.0, 0.10 / max(wOut, 1e-4));
  float ink2 = d2 * max(1.0, 0.10 / max(wIn, 1e-4));
  vec3 col1 = inked(mix(c1, c2, 0.42), ink1);
  vec3 col2 = inked(c0, ink2);
  vec3 flatRgb = mix(col2, col1, clamp(cov1 / max(flatA, 1e-4), 0.0, 1.0));

  return mix(vec4(softRgb, softA), vec4(flatRgb, flatA), S);
}
`;

export const dreamPlain = defineShape({
  name: 'dream-plain',
  about:
    'The awakened dreamed plain behind the command ring: c0 settled meadow wash, c1 warm sunlit grass, c2 bright waking crest.',
  params: {
    front: 0.6,
    inner: 0.1,
    strength: 1,
    grain: 1,
    fade: 1,
    solid: 0,
    phase: 0,
  },
  glsl: PLAIN_GLSL,
});

const RING_GLSL = `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = clamp(p_radius, 0.04, 0.94);
  float baseW = max(p_width, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  // Subtle organic brushstroke wobble so the command ring feels painted across a dreamed plain, not mechanical.
  float wave = 0.5 + 0.5 * sin(ang * 5.0 + p_phase * TURN + r * 3.0);
  float wobble = (sin(ang * 3.0 - p_phase * TURN) * 0.5 + cos(ang * 7.0 + p_phase * 9.0) * 0.5) * 0.018 * p_grain;
  float halfW = baseW * 0.5 * (0.82 + 0.34 * wave);
  float dist = (r + wobble) - R;
  float d = abs(dist) - halfW;

  // Flat themes cut cleanly as one whole ring once baseW thins below the threshold (never fragmenting into dashed scraps).
  float flatOn = step(max(0.014, 0.72 * px), baseW * 0.5);
  float wDraw = mix(halfW, max(halfW, 0.85 * PIXEL), S);
  float dDraw = abs(dist) - wDraw;

  float coreFill = fill(dDraw) * mix(1.0, flatOn, S);
  float edgeFade = 1.0 - smoothstep(0.88, 1.0, r);
  float glowA = (1.0 - S) * EDGE * 0.62 * halo(max(d, 0.0), baseW * 1.6 + 0.03) * edgeFade * step(0.002, baseW);
  float cov = max(coreFill, glowA);

  // Leading outer edge is hot c1 (accent/core), body is c0 (primary), trailing inner lip is c2 (secondary).
  float lead = smoothstep(-wDraw, wDraw, dist);
  vec3 ringCol = mix(c2, c0, smoothstep(0.0, 0.55, lead));
  ringCol = mix(ringCol, c1, smoothstep(0.45, 1.0, lead));

  float inkD = dDraw * max(1.0, 0.11 / max(wDraw, 1e-4));
  vec3 rgb = mix(c0, inked(ringCol, inkD), clamp(coreFill / max(cov, 1e-4), 0.0, 1.0));
  return vec4(rgb, cov);
}
`;

export const dreamCommandRing = defineShape({
  name: 'dream-command-ring',
  about:
    'A painterly spreading command ring that thins away at the horizon: c0 pigment body, c1 bright leading crest, c2 trailing inner lip.',
  params: {
    radius: 0.5,
    width: 0.1,
    grain: 1,
    solid: 0,
    phase: 0,
  },
  thin: 'width',
  glsl: RING_GLSL,
});
