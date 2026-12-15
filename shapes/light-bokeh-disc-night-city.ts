// Custom shapes for light.bokeh-disc-night-city:
// - `bokehAvenueField`: airy, full-frame night-city bokeh discs (upper skyline streetlamps + wide receding boulevard lights) with authentic fast-lens aperture rims and periodic passing-car smear waves.
// - `bokehTaillightSmears`: twin-lamp passing taillight pairs gliding along receding perspective lanes, stretching into luminous oval smears before settling back into round bokeh circles.
// Both are 100% WGSL-portable (fixed loop bounds <= 8, no discard/while, guarded divisions) and strictly periodic in U.
import { defineShape } from '../core/define.ts';

const BOKEH_HELPERS = `
// Straight-alpha "top over under" compositing for overlapping translucent bokeh discs.
vec4 bokehOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

// Signed distance to a tilted capsule smear (morphs smoothly from a round bokeh circle when halfLen = 0 into a stretched smear).
float bokehSmearSdf(vec2 p, vec2 center, float angle, float halfLen, float rad) {
  vec2 q = rot2(-angle) * (p - center);
  q.x -= clamp(q.x, -halfLen, halfLen);
  return length(q) - rad;
}
`;

export const bokehAvenueField = defineShape({
  name: 'bokeh-avenue-field',
  about:
    'A full-frame night-city boulevard of airy out-of-focus bokeh discs (skyline lamps and receding avenue lights) with bright optical aperture rims: c0 main taillights, c1 night-city depth, c2 warm streetlamps.',
  params: {
    /** Bokeh disc radius scale (0.55..1.65). */
    discScale: 1,
    /** Whole traffic wave cycles per period (1..3) so the loop closes seamlessly. */
    cycles: 2,
    /** Share of discs painted in main taillight role c0 (0.15..0.88). */
    redShare: 0.58,
    /** Stretch factor when a traffic wave passes a disc (0.25..2.0). */
    smear: 1,
    /** Strength of the bright optical aperture rim on each bokeh circle (0.15..1.0). */
    rimCrisp: 0.65,
  },
  glsl: `${BOKEH_HELPERS}
vec4 shape(vec2 uv) {
  float invAsp = 1.0 / max(ASPECT, 0.25);
  vec2 p = vec2(uv.x, uv.y * invAsp);
  float maxY = invAsp * 0.78;
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float phaseU = U * cyc;
  float rScale = clamp(p_discScale, 0.45, 1.75);
  float smAmt = clamp(p_smear, 0.2, 2.2);
  float redS = clamp(p_redShare, 0.1, 0.92);
  float rimC = clamp(p_rimCrisp, 0.1, 1.0);

  vec4 acc = vec4(0.0);

  // 8 airy, well-spaced night-city bokeh discs: upper skyline streetlamps + mid/foreground boulevard discs.
  // Positions stay cleanly inside |x| <= 0.60, |y| <= 0.56*invAsp with radius <= 0.165 so halos never clip the quad border.
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float h1 = hash21(vec2(fi * 3.17 + 1.1, floor(PLAY * 97.0) + 0.5));
    float h2 = hash21(vec2(fi * 5.73 + 2.3, floor(PLAY * 97.0) + 7.5));
    float side = (mod(fi, 2.0) < 0.5) ? -1.0 : 1.0;

    // Evenly fanned avenue & skyline composition:
    // i = 0,1: large lower foreground flank bokeh
    // i = 2,3: mid-avenue wide lane bokeh
    // i = 4,5: upper-mid overhead streetlamp bokeh
    // i = 6,7: high skyline / distant horizon bokeh
    float tier = floor(fi * 0.5) / 3.0; // 0.0, 0.333, 0.667, 1.0
    float baseX = side * mix(0.56, 0.20, tier) + (h1 - 0.5) * 0.14;
    float baseY = mix(-0.52, 0.56, tier) * maxY + (h2 - 0.5) * 0.16 * maxY;

    // Periodic passing-car wave: lower/mid road discs smear noticeably as traffic sweeps past; high skyline lamps breathe softly.
    float roadWeight = 1.0 - 0.68 * tier;
    float waveT = fract(phaseU - tier * 0.55 + h1 * 0.22);
    float passPulse = pow(sin(waveT * 3.14159265), 2.6);
    float swayX = side * 0.035 * sin(phaseU * 6.2831853 + fi * 1.3);
    vec2 cen = vec2(clamp(baseX + swayX, -0.60, 0.60), baseY);

    float baseRad = mix(0.145, 0.088, tier) * (0.85 + 0.30 * h2) * rScale;
    float rad = clamp(baseRad, 0.045, 0.165);
    float halfLen = rad * (0.04 + 0.78 * passPulse * smAmt * roadWeight);
    float tilt = -side * mix(0.28, 0.06, tier);

    float d = bokehSmearSdf(p, cen, tilt, halfLen, rad);
    float bodyA = fillw(d, 0.42);
    float softHalo = EDGE * 0.32 * halo(max(d, 0.0), rad * 0.48 + 0.02);
    float discA = max(bodyA * (EDGE < 0.2 ? 0.96 : 0.72), softHalo);

    // Fast-lens bokeh optical ring: luminous hollow-soft center with a crisper bright circular rim!
    float ringBand = smoothstep(-rad * 0.44, -rad * 0.06, d) * (1.0 - smoothstep(-rad * 0.01, rad * 0.07, d));
    float innerSoft = smoothstep(-rad * 0.12, -rad * 0.85, d);
    float rimBoost = ringBand * rimC * (EDGE < 0.2 ? 0.9 : 0.75);

    // Role mix driven directly by p_redShare:
    // - c0 (primary): boulevard taillight bokeh
    // - c1 (secondary): twilight shopfront & deep night-street bokeh
    // - c2 (accent): warm overhead streetlamps & headlamps
    float slot = fract(fi * 0.381966 + 0.14);
    vec3 discCol = c1;
    if (slot < redS * 0.68) {
      discCol = c0;
    } else if (slot < redS * 0.68 + (1.0 - redS) * 0.62) {
      discCol = c2;
    }
    vec3 rimCol = mix(discCol, (slot < 0.5 ? c2 : c0), 0.62);
    // Slightly softer center inside each out-of-focus lens disc, brighter aperture rim on the edge.
    vec3 col = mix(discCol * (1.0 - 0.16 * innerSoft * rimC), rimCol, clamp(rimBoost + 0.2 * passPulse, 0.0, 1.0));
    if (EDGE < 0.2 && bodyA > 0.35) {
      col = inked(col, d);
    }

    if (discA > 0.002) {
      acc = bokehOver(vec4(col, discA), acc);
    }
  }

  return acc;
}`,
});

export const bokehTaillightSmears = defineShape({
  name: 'bokeh-taillight-smears',
  about:
    'Passing car twin taillight bokeh pairs gliding along receding perspective lanes, stretching into luminous oval smears before settling back into round discs: c0 taillights, c1 hot core, c2 deep trail.',
  params: {
    /** Bokeh disc radius scale (0.55..1.65). */
    discScale: 1,
    /** Whole traffic wave cycles per period (1..3) so the loop closes seamlessly. */
    cycles: 2,
    /** Stretch factor during the passing smear peak (0.25..2.0). */
    smear: 1,
    /** Strength of the bright optical aperture rim (0.15..1.0). */
    rimCrisp: 0.65,
  },
  glsl: `${BOKEH_HELPERS}
vec4 shape(vec2 uv) {
  float invAsp = 1.0 / max(ASPECT, 0.25);
  vec2 p = vec2(uv.x, uv.y * invAsp);
  float maxY = invAsp * 0.78;
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float phaseU = U * cyc;
  float rScale = clamp(p_discScale, 0.45, 1.75);
  float smAmt = clamp(p_smear, 0.2, 2.2);
  float rimC = clamp(p_rimCrisp, 0.1, 1.0);

  vec4 acc = vec4(0.0);

  // 4 staggered passing cars across left/right inner & outer lanes:
  // each car throws a twin taillight pair that stretches smoothly into sleek oval smears mid-pass, then relaxes back to round discs.
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float t = fract(phaseU + fi * 0.25);
    float env = sin(t * 3.14159265);
    float laneSign = (mod(fi, 2.0) < 0.5) ? -1.0 : 1.0;
    float outerLane = step(1.5, fi); // 0 inner lane, 1 outer lane
    float laneSpread = mix(0.36, 0.52, outerLane);
    float laneOffset = laneSign * mix(0.07, laneSpread, pow(t, 1.18));
    float carY = mix(0.28, -0.54, pow(t, 1.1)) * maxY;

    float smearPeak = pow(sin(t * 3.14159265), 2.2);
    float rad = clamp(mix(0.042, 0.108, t) * rScale * (0.48 + 0.52 * env), 0.024, 0.132);
    float halfLen = rad * (0.05 + 0.76 * smearPeak * smAmt);
    float pairHalfGap = mix(0.075, 0.22, t) + halfLen * 0.65;
    float tilt = -laneSign * mix(0.06, 0.14, t);

    // Keep left and right lamps cleanly separated on the car axle so twin taillights never merge into a Z-blob.
    vec2 leftPos = vec2(clamp(laneOffset - pairHalfGap, -0.64, 0.64), carY);
    vec2 rightPos = vec2(clamp(laneOffset + pairHalfGap, -0.64, 0.64), carY);
    float dL = bokehSmearSdf(p, leftPos, tilt, halfLen, rad);
    float dR = bokehSmearSdf(p, rightPos, tilt, halfLen, rad);
    float d = min(dL, dR);

    float bodyA = fillw(d, 0.38);
    float glowA = EDGE * 0.52 * halo(max(d, 0.0), rad * 0.72 + 0.022) * env;
    float a = max(bodyA * (EDGE < 0.2 ? 1.0 : 0.88 * env), glowA);

    if (a > 0.002) {
      float coreHot = smoothstep(0.0, -rad * 0.72, d) * (0.52 + 0.48 * smearPeak);
      float rimBand = smoothstep(-rad * 0.38, -rad * 0.05, d) * (1.0 - smoothstep(0.0, rad * 0.06, d));
      vec3 base = mix(c2, c0, clamp(bodyA * 0.72 + 0.28 * smearPeak, 0.0, 1.0));
      vec3 col = mix(base, c1, clamp(coreHot * 0.62 + rimBand * rimC * 0.66, 0.0, 1.0));
      if (EDGE < 0.2 && bodyA > 0.35) {
        col = inked(col, d);
      }
      acc = bokehOver(vec4(col, a), acc);
    }
  }

  return acc;
}`,
});
