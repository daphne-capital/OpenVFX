// Shapes for energy.continuity-buzzer-ring:
// 1. continuityPad: PCB copper solder pad with inner drill via and radiating circuit traces lit by the continuity pulse.
// 2. continuityProbes: twin tapered steel test probes touching down onto the copper pad at the contact point.
// 3. continuityTipGlow: crisp 4-point electrical contact glint blooming right between the steel tips.
// 4. continuityHaloRing: razor-clean expanding ring of continuity light with acoustic-beep ticks spreading over the board.
import { defineShape } from '../core/define.ts';

const SHARED_GLSL = `
vec4 cbOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float cbSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
`;

export const continuityPad = defineShape({
  name: 'continuity-pad',
  about:
    'A PCB copper solder pad and radiating circuit traces lit by a continuity pulse: c0 copper pad and traces, c1 travelling pulse, c2 terminal via rings.',
  params: {
    /** Outer copper pad radius in uv units. */
    padR: 0.25,
    /** Number of radiating PCB traces (0..8). Rounded to a whole number. */
    traces: 6,
    /** Outward electrical continuity pulse progression along the traces, 0..1. */
    pulse: 0.5,
    /** 1 for opaque flat-theme graphic, 0 for soft glowing traces. */
    solid: 0,
    /** Per-play angle offset, 0..1. */
    phase: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float len = length(uv);
  float padR = p_padR;
  float holeR = padR * 0.42;

  // Octagonal PCB copper annular pad with inner drill hole.
  vec2 q = abs(uv);
  float oct = max(max(q.x, q.y), (q.x + q.y) * 0.70710678);
  float dPadOuter = mix(len, oct, 0.45) - padR;
  float dPad = max(dPadOuter, holeR - len);
  float padA = max(fillw(dPad, 0.45), (1.0 - S) * EDGE * 0.55 * halo(max(dPad, 0.0), 0.08));
  float padPulse = 1.0 - smoothstep(0.0, 0.42, p_pulse);
  vec3 padCol = mix(c0, c1, clamp(0.28 + 0.55 * padPulse + 0.22 * smoothstep(holeR, padR, len), 0.0, 1.0));
  vec4 col = vec4(padCol, clamp(padA, 0.0, 1.0));

  // Radiating PCB traces with 45-degree dogleg feel and round terminal via pads.
  float tCount = floor(p_traces + 0.5);
  float dTraceMin = 10.0;
  float dViaMin = 10.0;
  float bestLit = 0.0;
  if (tCount > 0.5) {
    float sector = 6.2831853 / tCount;
    float ang = atan(uv.y, uv.x) - p_phase * 6.2831853;
    float idx = floor(ang / sector + 0.5);
    float aCenter = idx * sector;
    // rot2(+angle) rotates by -angle in GLSL column-major convention, bringing the sector center onto +x.
    vec2 lp = rot2(aCenter + p_phase * 6.2831853) * uv;
    float hHash = hash21(vec2(mod(idx + 12.0, 16.0) + 1.3, floor(p_phase * 53.0) + 0.7));
    float traceLen = mix(0.6, 0.84, hHash);
    float bendX = mix(0.38, 0.52, fract(hHash * 3.1));
    float bendY = (hHash > 0.5 ? 1.0 : -1.0) * 0.075;

    float s1 = cbSeg(lp, vec2(padR * 0.92, 0.0), vec2(bendX, 0.0));
    float s2 = cbSeg(lp, vec2(bendX, 0.0), vec2(traceLen, bendY));
    float tw = max(0.024 * mix(1.0, 1.28, S), 0.9 * PIXEL * S);
    dTraceMin = min(s1, s2) - tw;

    // Terminal via ring at end of trace.
    float viaD = length(lp - vec2(traceLen, bendY));
    dViaMin = abs(viaD - 0.052) - max(0.02, 0.85 * PIXEL * S);

    // Continuity pulse racing outward along the trace.
    float along = clamp((lp.x - padR) / max(traceLen - padR, 0.1), 0.0, 1.0);
    float wavePos = p_pulse * 1.25;
    bestLit = 1.0 - smoothstep(0.0, 0.32, abs(along - wavePos));
  }

  float traceA = max(fillw(dTraceMin, 0.3), (1.0 - S) * EDGE * 0.65 * halo(max(dTraceMin, 0.0), 0.06));
  vec3 traceCol = mix(c0, c1, clamp(0.2 + 0.8 * bestLit, 0.0, 1.0));
  col = cbOver(vec4(traceCol, clamp(traceA * mix(0.88, 1.0, S), 0.0, 1.0)), col);

  float viaA = max(fillw(dViaMin, 0.3), (1.0 - S) * EDGE * 0.7 * halo(max(dViaMin, 0.0), 0.06));
  vec3 viaCol = mix(c2, c1, clamp(bestLit * 0.7, 0.0, 1.0));
  col = cbOver(vec4(viaCol, clamp(viaA * mix(0.92, 1.0, S), 0.0, 1.0)), col);

  float dAll = min(dPad, min(dTraceMin, dViaMin));
  float inkD = dAll * max(1.0, 0.08 / max(0.03, 1e-4));
  return vec4(inked(col.rgb, inkD), col.a);
}`,
});

export const continuityProbes = defineShape({
  name: 'continuity-probes',
  about:
    'Two tapered steel probe tips touching down onto the contact point: c0 probe body, c1 bright metallic edge, c2 glowing contact tip.',
  params: {
    /** Gap from center (0 at touchdown, >0 while approaching or lifting away). */
    gap: 0.05,
    /** Probe length inside the quad, 0..0.85. */
    len: 0.7,
    /** 1 for opaque flat-theme graphic, 0 for soft metallic sheen. */
    solid: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float gap = clamp(p_gap, 0.0, 0.85);
  float L = clamp(p_len, 0.1, 0.88);
  if (gap > 0.75) return vec4(0.0);

  // Symmetric pair of test probes descending from upper-left and upper-right onto the pad.
  vec2 sym = vec2(abs(uv.x), uv.y);
  vec2 dir = normalize(vec2(0.76, 0.65));
  vec2 tip = dir * (0.04 + gap);
  vec2 back = tip + dir * L;

  // Tapered needle SDF along segment from tip to back.
  vec2 pa = sym - tip;
  vec2 ba = back - tip;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  float segDist = length(pa - ba * h);
  float wTip = max(0.018, 0.8 * PIXEL * S);
  float wCollar = max(0.082, 1.35 * PIXEL * S);
  // Needle tapers cleanly to a fine steel point, then steps up boldly at the insulated probe grip collar (h > 0.54).
  float halfW = mix(wTip, wCollar * 0.56, smoothstep(0.0, 0.52, h)) + step(0.56, h) * (wCollar * 0.42);
  float dProbe = segDist - halfW;
  float probeA = max(fillw(dProbe, 0.3), (1.0 - S) * EDGE * 0.45 * halo(max(dProbe, 0.0), 0.05));

  // Specular ridge along the upper edge of the probe shaft + hot contact glow right at the tip.
  vec2 perp = vec2(-dir.y, dir.x);
  float side = dot(pa - ba * h, perp);
  float spec = smoothstep(-halfW * 0.2, halfW * 0.6, side);
  float tipHot = (1.0 - smoothstep(0.0, 0.26, h)) * (1.0 - smoothstep(0.0, 0.22, gap));

  vec3 bodyCol = mix(c0 * mix(0.85, 0.75, S), c1, clamp(0.25 + 0.62 * spec, 0.0, 1.0));
  // Collar band near the handle back.
  bodyCol = mix(bodyCol, c1, step(0.62, h) * step(h, 0.74) * 0.75);
  bodyCol = mix(bodyCol, c2, clamp(tipHot * 0.9, 0.0, 1.0));

  float inkD = dProbe * max(1.0, 0.08 / max(halfW, 0.018));
  return vec4(inked(bodyCol, inkD), clamp(probeA, 0.0, 1.0));
}`,
});

export const continuityTipGlow = defineShape({
  name: 'continuity-tip-glow',
  about:
    'A sharp 4-point electrical contact glint where the steel tips touch the copper pad: c0 hot core, c1 accent cross rays, c2 outer halo.',
  params: {
    /** Overall star glint radius in uv units, 0..0.9. */
    radius: 0.65,
    /** Brightness/scale multiplier, 0..2. */
    glowStr: 1,
    /** 1 for opaque flat-theme starburst, 0 for soft luminous bloom. */
    solid: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  float gs = clamp(p_glowStr, 0.0, 2.2);
  if (R < 0.02 || gs < 0.02) return vec4(0.0);

  // Crisp 4-point contact spark star (strictly positive inside sqrt -> WGSL safe).
  vec2 q = abs(uv) / max(R, 1e-3);
  float star = (sqrt(q.x + 0.0005) + sqrt(q.y + 0.0005) - 1.0) * R * 0.72;
  // Secondary diagonal glint rotated 45 deg.
  vec2 dq = abs(rot2(0.78539816) * uv) / max(R * 0.62, 1e-3);
  float dStar = (sqrt(dq.x + 0.0005) + sqrt(dq.y + 0.0005) - 1.0) * R * 0.45;
  float dShape = min(star, dStar);

  float starA = max(fillw(dShape, 0.35), (1.0 - S) * EDGE * 0.9 * halo(max(dShape, 0.0), 0.22 * min(1.5, gs)));
  // Hot circular core right at contact point.
  float dCore = length(uv) - R * 0.22;
  float coreA = max(fillw(dCore, 0.3), (1.0 - S) * EDGE * 0.95 * halo(max(dCore, 0.0), 0.25));

  vec4 col = vec4(mix(c2, c1, smoothstep(R * 0.75, R * 0.12, length(uv))), clamp(starA, 0.0, 1.0));
  col = cbOver(vec4(c0, clamp(coreA, 0.0, 1.0)), col);
  return vec4(inked(col.rgb, dShape), col.a);
}`,
});

export const continuityHaloRing = defineShape({
  name: 'continuity-halo-ring',
  about:
    'A thin ring of continuity light spreading outward across the solder mask with crisp acoustic-beep interference ticks: c0 ring body, c1 hot white core line, c2 accent outer ticks.',
  params: {
    /** Current ring radius inside the quad, 0..0.85. */
    radius: 0.65,
    /** Ring thickness in uv units; animate to 0 to vanish cleanly in flat themes. */
    width: 0.08,
    /** 1 for crisp solid cel ring (flat themes), 0 for soft luminous halo. */
    solid: 0,
    /** Per-ring angle phase, 0..1. */
    phase: 0,
  },
  thin: 'width',
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  float w = p_width;
  float minW = mix(0.002, 0.032, S);
  if (w < minW || R < 0.02) return vec4(0.0);

  float len = length(uv);
  float hw = w * 0.5;
  float rDist = len - R;
  float dMain = abs(rDist) - hw;
  float mainA = max(fill(dMain), (1.0 - S) * EDGE * 0.75 * halo(max(dMain, 0.0), w * 1.45 + 0.022));

  // Razor-sharp hot core line running down the center of the continuity ring.
  float coreW = max(hw * 0.44, 0.8 * PIXEL * S);
  float coreLine = max(stroke(rDist, coreW), (1.0 - S) * EDGE * 0.85 * halo(abs(rDist), hw * 1.2));
  vec3 ringRgb = mix(c0, c1, clamp(coreLine * 0.85, 0.0, 1.0));
  vec4 col = vec4(ringRgb, clamp(mainA, 0.0, 1.0));

  // Subtle dashed outer acoustic-beep echo arc (12 crisp segments) hugging just outside the main ring.
  float ang = atan(uv.y, uv.x) + p_phase * 6.2831853;
  float dash = sin(ang * 12.0);
  float dOuter = abs(len - (R + hw + 0.028)) - max(hw * 0.36, 0.75 * PIXEL * S);
  float dashMask = mix(smoothstep(0.1, 0.45, dash), step(0.25, dash), S);
  float outerA = max(fillw(dOuter, 0.35), (1.0 - S) * EDGE * 0.55 * halo(max(dOuter, 0.0), 0.04)) * dashMask * step(0.18, R);
  col = cbOver(vec4(c2, clamp(outerA * mix(0.82, 1.0, S), 0.0, 1.0)), col);

  float dAll = min(dMain, dOuter + (1.0 - dashMask) * 0.2);
  float inkD = dAll * max(1.0, 0.12 / max(w, 1e-4));
  return vec4(inked(col.rgb, inkD), col.a);
}`,
});
