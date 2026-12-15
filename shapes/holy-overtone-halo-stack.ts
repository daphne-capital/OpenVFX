// Custom shapes for holy.overtone-halo-stack: the fundamental brow halo crown with orbiting harmonic facets,
// the tiered stack of concentric rising overtone rings, the standing-wave vocal resonance column, and the
// zenith harmonic tuning star.
// All geometry stays inside the quad borders so halos never clip, and flat themes draw crisp solid bands.
import { defineShape } from '../core/define.ts';

/**
 * Fundamental lower halo ring hovering above the singer's brow in 3/4 elliptical perspective, studded with
 * orbiting harmonic tuning-node diamonds that rotate cleanly around the circumference.
 * Paint with color 'primary' (halo band), color2 'accent' (bright nodes & inner sheen), color3 'secondary' (outer rim).
 */
export const overtoneCrownBase = defineShape({
  name: 'overtone-crown-base',
  about: 'A golden fundamental halo ring in 3/4 perspective studded with orbiting harmonic tuning facets.',
  params: { scale: 1, weight: 1, angle: 0, tint: 0.5, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.22 : 0.04)) return vec4(c0, 0.0);

  vec2 p = uv / max(sc, 0.1);
  float r = length(p);
  if (r > 0.94) return vec4(c0, 0.0);

  float ringR = 0.72;
  float w = mix(0.055, 0.145, clamp((p_weight - 0.5) / 1.35, 0.0, 1.0));
  if (hard > 0.5) w = max(w, PIXEL * 1.35);

  float dRing = abs(r - ringR) - w * 0.5;
  float dInner = abs(r - (ringR - w * 0.85)) - max(0.022, hard > 0.5 ? PIXEL * 1.05 : 0.0);

  // Six evenly spaced harmonic node gems orbiting around the brow ring.
  float ang = atan(p.y, p.x) - p_angle;
  float sector = 6.2831853 / 6.0;
  float localA = mod(ang + sector * 0.5, sector) - sector * 0.5;
  vec2 np = vec2(cos(localA) * r - ringR, sin(localA) * r);
  float nodeR = mix(0.065, 0.105, clamp((p_weight - 0.5) / 1.35, 0.0, 1.0));
  float sdNodes = (abs(np.x) + abs(np.y)) * 0.78 - nodeR;

  float dAll = min(min(dRing, dInner), sdNodes);
  float maskRing = mix(fillw(dRing, 0.26), step(dRing, 0.0), hard);
  float maskInner = mix(fillw(dInner, 0.26), step(dInner, 0.0), hard);
  float maskNodes = mix(fillw(sdNodes, 0.26), step(sdNodes, 0.0), hard);
  float maskAll = max(max(maskRing, maskInner), maskNodes);

  float edgeFade = 1.0 - smoothstep(0.78, 0.94, r);
  float haloAmt = (1.0 - cel) * halo(max(dRing, 0.0), 0.14) * 0.55 * edgeFade;
  float a = clamp(max(maskAll, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  float ti = clamp(p_tint, 0.0, 1.0);
  float rimShift = smoothstep(ringR - w * 0.5, ringR + w * 0.5, r);
  vec3 bandCol = mix(mix(c0, c1, 0.30 * ti), c2, rimShift * (0.45 + 0.35 * ti));
  vec3 col = mix(c2, bandCol, max(maskRing, haloAmt));
  col = mix(col, c1, clamp(maskNodes * 0.95 + maskInner * 0.65, 0.0, 0.96));
  return vec4(col, a);
}`,
});

/**
 * Tiered vertical stack of 2..6 concentric tilted elliptical overtone halo rings climbing above the fundamental
 * brow ring. Higher partials narrow gracefully upward and pulse outward/shrink cleanly in a seamless vocal wave.
 * Paint with color 'primary', color2 'accent', color3 'secondary'.
 */
export const overtoneHaloTiers = defineShape({
  name: 'overtone-halo-tiers',
  about: 'A vertical stack of concentric elliptical overtone halo rings narrowing upward and pulsing in turn.',
  params: { scale: 1, count: 4, phase: 0, weight: 1, tint: 0.5, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.22 : 0.04)) return vec4(c0, 0.0);

  vec2 p = uv / max(sc, 0.1);
  if (abs(p.x) > 0.94 || abs(p.y) > 0.94) return vec4(c0, 0.0);

  float cnt = floor(clamp(p_count, 2.0, 6.0) + 0.5);
  float baseW = mix(0.046, 0.108, clamp((p_weight - 0.5) / 1.35, 0.0, 1.0));
  if (hard > 0.5) baseW = max(baseW, PIXEL * 1.3);
  float ti = clamp(p_tint, 0.0, 1.0);

  float bestMask = 0.0;
  float bestGlow = 0.0;
  vec3 bestCol = c0;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, cnt);
    // Normalised tier height t in [0, 1] from bottom overtone (y = -0.58) to highest harmonic (y = +0.68).
    float hNorm = (fi + 0.5) / max(cnt, 1.0);
    // Continuous upward travelling overtone wave (exact seamless period over p_phase in [0, 1]).
    float wave = 0.5 + 0.5 * sin((p_phase - hNorm * 0.72) * 6.2831853);
    float cy = mix(-0.58, 0.68, hNorm) + 0.035 * (wave - 0.5);
    // Higher overtones narrow cleanly into a tiered crown, expanding/shrinking outward as the wave passes.
    float rx = mix(0.78, 0.34, hNorm) * (0.90 + 0.13 * wave);
    float ry = rx * 0.27;
    float w = baseW * mix(1.0, 0.74, hNorm) * (0.84 + 0.28 * wave);
    if (hard > 0.5) w = max(w, PIXEL * 1.25);

    vec2 q = p - vec2(0.0, cy);
    // Accurate elliptical ring distance scaled cleanly by local ellipse gradient.
    vec2 ep = vec2(q.x / max(rx, 0.08), q.y / max(ry, 0.04));
    float er = length(ep);
    float dRing = (abs(er - 1.0) * ry) - w * 0.5;
    float dCore = (abs(er - 1.0) * ry) - w * 0.22;

    float mi = mix(fillw(dRing, 0.24), step(dRing, 0.0), hard) * on;
    float corei = mix(fillw(dCore, 0.26), step(dCore, 0.0), hard) * on;
    float edgeFade = (1.0 - smoothstep(0.80, 0.94, abs(p.x))) * (1.0 - smoothstep(0.80, 0.94, abs(p.y)));
    float gi = (1.0 - cel) * halo(max(dRing, 0.0), 0.052) * (0.34 + 0.24 * wave) * on * edgeFade;

    // Harmonic colour climbs across roles: low partials warm c0 -> mid partials bright c1 -> top partials deep c2!
    float climb = clamp(hNorm * (0.55 + 0.85 * ti) + 0.25 * ti, 0.0, 1.0);
    vec3 tierCol = mix(c0, mix(c1, c2, climb), clamp(climb * 0.88 + wave * 0.22, 0.0, 1.0));
    tierCol = mix(tierCol, c1, clamp(corei * (0.38 + 0.42 * wave), 0.0, 0.88));

    if (mi > bestMask) {
      bestMask = mi;
      bestCol = tierCol;
    }
    if (gi > bestGlow) {
      bestGlow = gi;
      if (bestMask <= 0.02) bestCol = tierCol;
    }
  }

  float a = clamp(max(bestMask, bestGlow), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);
  return vec4(bestCol, a);
}`,
});

/**
 * Graceful vertical standing-wave vocal resonance pillar threading straight up through the centre of the
 * overtone halo stack, showing harmonic antinode swells and crisp node diamonds.
 * Paint with color 'secondary' (outer wave sheath), color2 'primary' (inner harmonic spine), color3 'accent' (antinodes).
 */
export const harmonicChoirColumn = defineShape({
  name: 'harmonic-choir-column',
  about: 'A vertical harmonic standing-wave column connecting stacked overtone halo rings.',
  params: { scale: 1, phase: 0, count: 4, tint: 0.5, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.22 : 0.04)) return vec4(c0, 0.0);

  vec2 p = uv / max(sc, 0.1);
  if (abs(p.x) > 0.90 || abs(p.y) > 0.90) return vec4(c0, 0.0);

  // Standing wave pinch-and-swell along y matching the overtone ring count!
  float n = floor(clamp(p_count, 2.0, 6.0) + 0.5);
  float yEnv = 1.0 - smoothstep(0.60, 0.84, abs(p.y));
  float swell = 0.5 + 0.5 * sin((p.y * n * 0.85 - p_phase) * 6.2831853);
  float colW = (0.07 + 0.14 * swell) * yEnv * (1.0 - 0.22 * clamp(p.y + 0.4, 0.0, 1.0));
  if (hard > 0.5 && yEnv > 0.25) colW = max(colW, PIXEL * 1.25);

  float dCol = abs(p.x) - colW;
  float spineW = colW * 0.42;
  float dSpine = abs(p.x) - spineW;

  // In flat themes, use clean binary cutoff at yEnv > 0.25 so there are zero faint tips.
  float vMask = mix(yEnv, step(0.28, yEnv), cel);
  float maskCol = mix(fillw(dCol, 0.28), step(dCol, 0.0), hard) * vMask;
  float maskSpine = mix(fillw(dSpine, 0.28), step(dSpine, 0.0), hard) * vMask;

  float edgeFade = (1.0 - smoothstep(0.72, 0.90, abs(p.x))) * (1.0 - smoothstep(0.74, 0.90, abs(p.y)));
  float haloAmt = (1.0 - cel) * halo(max(dCol, 0.0), 0.18) * 0.45 * yEnv * edgeFade;
  float a = clamp(max(maskCol * (cel > 0.5 ? 1.0 : 0.72), haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  float ti = clamp(p_tint, 0.0, 1.0);
  vec3 col = mix(c0, c1, clamp(maskSpine * 0.82 + (1.0 - ti) * 0.35, 0.0, 0.92));
  col = mix(col, c2, clamp(swell * maskSpine * (0.55 + 0.40 * ti), 0.0, 0.92));
  return vec4(col, a);
}`,
});

/**
 * Radiant zenith harmonic tuning crest perched atop the highest overtone halo ring.
 * Paint with color 'accent' (bright star core), color2 'primary' (rays), color3 'secondary' (halo ring).
 */
export const overtoneApexCrest = defineShape({
  name: 'overtone-apex-crest',
  about: 'A radiant four-point celestial tuning star crowning the top of an overtone halo stack.',
  params: { scale: 1, pulse: 1, angle: 0, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.20 : 0.04)) return vec4(c0, 0.0);

  vec2 p = uv / max(sc, 0.1);
  float r = length(p);
  if (r > 0.92) return vec4(c0, 0.0);

  float ca = cos(p_angle);
  float sa = sin(p_angle);
  vec2 rp = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);

  float pu = clamp(p_pulse, 0.4, 1.2);
  float armL = clamp(0.46 + 0.30 * pu, 0.42, 0.78);
  float armW = mix(0.06, 0.11, clamp(pu, 0.0, 1.0));
  if (hard > 0.5) armW = max(armW, PIXEL * 1.2);

  float dCross = min(
    max(abs(rp.x) - armW * max(0.22, 1.0 - abs(rp.y) / armL), abs(rp.y) - armL),
    max(abs(rp.y) - armW * max(0.22, 1.0 - abs(rp.x) / armL), abs(rp.x) - armL)
  );
  float dRing = abs(r - 0.34) - max(0.042, hard > 0.5 ? PIXEL * 1.1 : 0.0);
  float dCore = r - 0.16;
  float dAll = min(min(dCross, dRing), dCore);

  float mask = mix(fillw(dAll, 0.26), step(dAll, 0.0), hard);
  float maskRing = mix(fillw(dRing, 0.26), step(dRing, 0.0), hard);
  float edgeFade = 1.0 - smoothstep(0.74, 0.92, r);
  float haloAmt = (1.0 - cel) * halo(max(dAll, 0.0), 0.20) * 0.62 * edgeFade;
  float a = clamp(max(mask, haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  vec3 col = mix(c2, c1, clamp(maskRing + haloAmt, 0.0, 1.0));
  col = mix(col, c0, clamp(mask * 0.88 * (1.0 - maskRing * 0.45), 0.0, 0.96));
  return vec4(col, a);
}`,
});
