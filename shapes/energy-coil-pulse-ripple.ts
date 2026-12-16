// Shapes for an energized spiral coil and its expanding harmonic pulse ripples.
import { defineShape } from '../core/define.ts';

/**
 * An energized Archimedean spiral coil winding with a travelling charge surge along its turns and glowing terminals.
 * c0 is the main coil winding, c1 is the outer harmonic field / deeper winding tone, c2 is the hot charge pulse.
 */
export const energyCoil = defineShape({
  name: 'energy-coil',
  about: 'An Archimedean spiral energy coil with travelling charge surge and terminal nodes.',
  params: {
    inner: 0.14,
    outer: 0.78,
    turns: 3,
    width: 0.095,
    spin: 0,
    dir: 1,
    surge: 0.5,
    glow: 1,
    solidMode: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float hw = p_width * 0.5;
  float isOn = step(0.004, p_width) * step(0.05, p_outer - p_inner);

  float N = max(p_turns, 1.0);
  float pitch = max((p_outer - p_inner) / N, 0.02);
  float TAU = 6.2831853;
  float sgn = p_dir >= 0.0 ? 1.0 : -1.0;
  float ang = atan(uv.y * sgn, uv.x);
  float theta = mod(ang - p_spin, TAU);

  // Closest point along the spiral over neighbouring turns (seam-free across theta = 0).
  float kBase = floor((r - p_inner) / pitch);
  float dSpiral = 1e4;
  float bestS = 0.0;
  for (int j = -1; j <= 1; j++) {
    float k = kBase + float(j);
    float s = k + theta / TAU;
    if (s >= 0.0 && s <= N) {
      float rTurn = p_inner + s * pitch;
      float dTurn = abs(r - rTurn);
      if (dTurn < dSpiral) {
        dSpiral = dTurn;
        bestS = s;
      }
    }
  }

  // Exact Euclidean distance to both rounded spiral terminals so ends never clip abruptly.
  vec2 tip0 = vec2(cos(p_spin), sin(p_spin) * sgn) * p_inner;
  float endAng = p_spin + N * TAU;
  vec2 tip1 = vec2(cos(endAng), sin(endAng) * sgn) * p_outer;
  float dTip0 = length(uv - tip0);
  float dTip1 = length(uv - tip1);
  if (dTip0 < dSpiral) {
    dSpiral = dTip0;
    bestS = 0.0;
  }
  if (dTip1 < dSpiral) {
    dSpiral = dTip1;
    bestS = N;
  }

  float uS = clamp(bestS / N, 0.0, 1.0);
  // Travelling charge pulse racing outward along the spiral turns.
  float surgeDist = abs(uS - p_surge);
  float surgeBand = exp(-surgeDist * surgeDist * 14.0);
  float localHW = hw * (0.82 + 0.36 * surgeBand);

  // Glowing terminal nodes at inner and outer coil ends.
  float nodeR = hw * 1.4;
  float dNode = min(dTip0, dTip1) - nodeR;
  float dWire = dSpiral - localHW;
  float dBody = min(dWire, dNode);

  if (p_solidMode > 0.5) {
    // Gate uniformly on hw (not localHW) so the spiral stays whole and never breaks into scattered pixel dots.
    float wireOn = step(max(0.024, 1.15 * px), hw * 2.0) * isOn;
    float wEff = max(localHW, 0.9 * PIXEL);
    float wireA = stroke(dSpiral, wEff) * wireOn;
    float nodeA = fillw(dNode, max(nodeR * 2.0, 0.06)) * wireOn;
    float cov = max(wireA, nodeA);

    float inkD = dBody * max(1.0, 0.11 / max(localHW, 1e-4));
    vec3 wireBase = mix(c0, c1, smoothstep(0.32, 0.74, uS));
    wireBase = mix(wireBase, c2, step(0.45, surgeBand));
    vec3 wireCol = inked(wireBase, inkD);
    vec3 col = mix(wireCol, inked(c2, dNode), clamp(nodeA * 0.85, 0.0, 1.0));
    return vec4(col, cov);
  }

  float wireA = fillw(dBody, max(localHW * 2.2, 0.06)) * isOn;
  float edgeFade = 1.0 - smoothstep(0.88, 0.99, r);
  float haloA = EDGE * p_glow * 0.68 * halo(max(dBody, 0.0), p_width * 2.0 + 0.04) * edgeFade * isOn;
  // Subtle inductive field aura spanning the coil disc in c1.
  float fieldR = p_outer + hw * 1.2;
  float fieldA = p_glow * 0.24 * smoothstep(fieldR + 0.12, p_inner * 0.4, r) * (0.45 + 0.55 * surgeBand) * edgeFade * isOn;
  float cov = max(max(wireA, haloA), fieldA);

  float hot = EDGE * (1.0 - clamp(dSpiral / max(localHW, 0.001), 0.0, 1.0));
  vec3 wireBase = mix(c0, c1, smoothstep(0.3, 0.78, uS) * 0.85);
  wireBase = mix(wireBase, c2, clamp(surgeBand * 0.85 + hot * 0.52, 0.0, 1.0));
  vec3 wireCol = inked(wireBase, dBody);
  vec3 col = mix(c1, c0, clamp(haloA / max(haloA + fieldA, 1e-4), 0.0, 1.0));
  col = mix(col, wireCol, clamp(wireA / max(cov, 1e-4), 0.0, 1.0));
  return vec4(col, cov);
}`,
});

/**
 * An expanding harmonic pulse ripple: a crisp circular wavefront with rhythmic ripple undulation (c0 with c2 crest)
 * followed by a counter-phased trailing wake ripple (c1). Cleanly opaque in flat themes and luminous in soft themes.
 */
export const coilRipple = defineShape({
  name: 'coil-ripple',
  about: 'An expanding harmonic pulse ripple ring with undulating wavefront and trailing echo wake.',
  params: {
    radius: 0.55,
    width: 0.08,
    wake: 0.16,
    wobble: 0.012,
    lobes: 10,
    phase: 0,
    bloom: 1,
    solidMode: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float hw = p_width * 0.5;

  // Integer-lobe harmonic shimmer so the ring reads as a true circular pulse ripple with zero seam.
  float lobes = max(floor(p_lobes + 0.5), 4.0);
  float wave = sin(ang * lobes + p_phase);
  float rLead = p_radius + p_wobble * wave;
  float rDiff = r - rLead;
  float localHW = hw * (0.86 + 0.26 * (0.5 + 0.5 * wave));
  float dLead = abs(rDiff) - localHW;

  // Counter-phased trailing harmonic echo crest behind the leading wavefront.
  float wave2 = sin(ang * lobes - p_phase * 0.85 + 1.5708);
  float rEcho = p_radius - p_wake * 0.58 - hw * 1.7 + p_wobble * 0.65 * wave2;
  float echoHW = hw * 0.68;
  float dEcho = abs(r - rEcho) - echoHW;

  if (p_solidMode > 0.5) {
    // Uniform width cutoff so flat/pixel rings vanish cleanly as one ring instead of breaking into crest dots.
    float leadOn = step(max(0.024, 1.2 * px), p_width) * step(0.05, p_radius);
    float leadA = stroke(rDiff, max(localHW, 0.9 * PIXEL)) * leadOn;
    float echoOn = step(max(0.02, 0.95 * px), echoHW * 2.0) * step(0.08, rEcho) * step(0.008, p_wake) * leadOn;
    float echoA = stroke(r - rEcho, max(echoHW, 0.9 * PIXEL)) * echoOn;

    float cov = max(leadA, echoA);
    float inkD = dLead * max(1.0, 0.11 / max(localHW, 1e-4));
    vec3 leadMix = mix(c0, c2, step(0.28, wave) * 0.65);
    vec3 leadCol = inked(leadMix, inkD);
    vec3 col = mix(c1, leadCol, clamp(leadA, 0.0, 1.0));
    return vec4(col, cov);
  }

  float leadOn = step(0.002, hw) * step(0.02, p_radius);
  float leadA = fillw(dLead, max(p_width * 1.4, 0.04)) * leadOn;
  float edgeFade = 1.0 - smoothstep(0.91, 0.995, r);
  float haloA = EDGE * p_bloom * 0.65 * halo(max(dLead, 0.0), p_width * 1.9 + 0.032) * edgeFade * leadOn;

  float echoOn = step(0.002, echoHW) * step(0.06, rEcho) * step(0.006, p_wake) * leadOn;
  float echoA = 0.78 * fillw(dEcho, max(echoHW * 2.4, 0.035)) * echoOn;

  float behind = rLead - r;
  float wakeZone = step(0.0, behind) * smoothstep(max(p_wake, 0.001), 0.0, behind) * smoothstep(0.0, max(p_radius * 0.25, 0.02), r);
  float wakeA = 0.54 * wakeZone * wakeZone * step(0.006, p_wake) * leadOn;

  float cov = max(max(leadA, haloA), max(echoA, wakeA));
  float hot = EDGE * (1.0 - clamp(abs(rDiff) / max(localHW, 0.001), 0.0, 1.0));
  float crest = 0.5 + 0.5 * wave;
  vec3 leadCol = inked(mix(c0, c2, clamp(hot * 0.62 + crest * 0.38, 0.0, 1.0)), dLead);
  vec3 col = mix(c1, c0, clamp(haloA / max(haloA + wakeA + echoA, 1e-4), 0.0, 1.0));
  col = mix(col, c1, clamp(echoA * (1.0 - leadA), 0.0, 1.0));
  col = mix(col, leadCol, clamp(leadA / max(cov, 1e-4), 0.0, 1.0));
  return vec4(col, cov);
}`,
});
