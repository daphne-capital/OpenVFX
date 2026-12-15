// Shapes for Airshow Pinwheel Flags: row-batched wooden crowd-line stakes, folded paper pinwheels
// spinning up in wave order, and fluttering triangular cloth pennants.
// All GLSL is WGSL-portable (no break/continue/while/switch/discard, loops <= 7 steps, guarded math).
import { defineShape } from '../core/define.ts';

/** Entire row of wooden crowd-line stakes anchored in turf tufts, leaning subtly as the breeze arrives. */
export const airshowStakeRow = defineShape({
  name: 'airshow-stake-row',
  about:
    'A row of 3 to 7 wooden crowd-line stakes anchored in turf tufts: c0 timber body, c1 rope collar and finial cap, c2 sunlit edge highlight.',
  params: {
    halfW: 2.8,
    halfH: 1.7,
    span: 3.4,
    count: 5,
    baseY: -1.18,
    stakeH: 1.72,
    wheelR: 0.56,
    front: 0.28,
    wave: 0.75,
    slow: 1.78,
    dur: 2.4,
    time: 0,
    calm: 0,
    solid: 0,
  },
  thin: '',
  glsl: `
float sdBoxStake(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float stakeWind(float t, float arrive, float rampD, float slowAt, float dur) {
  if (t <= arrive) return 0.0;
  float rEnd = min(slowAt, arrive + rampD);
  if (t < rEnd) {
    float x = clamp((t - arrive) / max(rEnd - arrive, 1e-4), 0.0, 1.0);
    return 1.0 - (1.0 - x) * (1.0 - x);
  }
  if (t <= slowAt) return 1.0;
  return clamp(1.0 - (t - slowAt) / max(dur - slowAt, 1e-4), 0.0, 1.0);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 halfSize = max(vec2(p_halfW, p_halfH), vec2(0.2));
  float scaleU = max(halfSize.x, halfSize.y);
  vec2 pos = uv * halfSize;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv))) * scaleU;

  int N = int(clamp(floor(p_count + 0.5), 3.0, 7.0));
  float denom = max(float(N - 1), 1.0);
  float postW = max(0.055, max(p_wheelR * 0.115, 0.9 * px));
  float rampD = mix(0.34, 0.45, clamp(p_calm, 0.0, 1.0));

  float bestD = 1e4;
  vec3 outCol = c0;

  for (int i = 0; i < 7; i++) {
    if (i < N) {
      float fi = float(i);
      float frac = fi / denom;
      float sx = mix(-p_span * 0.5, p_span * 0.5, frac);
      float evenOdd = mod(fi, 2.0) < 0.5 ? 0.065 : -0.055;
      float hVar = 1.0 + evenOdd + 0.025 * sin(fi * 1.9);
      float h = p_stakeH * hVar;
      float arrive = p_front + frac * p_wave;
      float sp = stakeWind(p_time, arrive, rampD, p_slow, p_dur);
      float lean = (1.0 - clamp(p_calm, 0.0, 1.0)) * (0.08 + 0.02 * sin(p_time * 7.5 + fi * 1.7)) * sp;

      // Local coordinates pivoted at stake base (sx, p_baseY), leaning gently rightward (+x) with the breeze.
      vec2 lp = pos - vec2(sx, p_baseY);
      vec2 rp = rot2(lean) * lp;

      float dPost = sdBoxStake(rp - vec2(0.0, h * 0.5), vec2(postW, h * 0.5)) - min(0.015, postW * 0.35);
      float dKnob = length(rp - vec2(0.0, h)) - postW * 1.35;
      vec2 tp = (lp - vec2(0.0, 0.04)) * vec2(0.45, 1.3);
      float dTurf = max(length(tp) - max(postW * 1.7, 0.12), -lp.y - 0.04);
      float dOne = min(min(dPost, dKnob), dTurf);

      if (dOne < bestD) {
        bestD = dOne;
        float cyl = clamp(0.5 - 0.55 * (rp.x / max(postW, 0.02)), 0.0, 1.0);
        float grain = 0.92 + 0.08 * sin(rp.y * 18.0 + rp.x * 22.0);
        vec3 col = mix(c0 * 0.52, mix(c0 * 0.92, c2, 0.28), cyl) * grain;

        // Rope tie collar around the lower-middle shaft in c1.
        float dCollar = sdBoxStake(rp - vec2(0.0, h * 0.36), vec2(postW * 1.3, 0.065));
        float collarM = fillw(dCollar / scaleU, 0.1);
        col = mix(col, mix(c1 * 0.85, c2, 0.32 * cyl), collarM * 0.92);

        // Top finial cap accent.
        float knobM = fillw(dKnob / scaleU, 0.1);
        col = mix(col, mix(c1 * 0.9, c2, 0.45 * cyl), knobM * 0.85);

        // Turf tuft base shading.
        float turfM = fillw(dTurf / scaleU, 0.14);
        float turfLift = smoothstep(-0.04, 0.12, lp.y);
        col = mix(col, mix(c0 * 0.42, mix(c0 * 0.72, c1 * 0.65, 0.35), turfLift), turfM * 0.9);
        outCol = col;
      }
    }
  }

  float dUv = bestD / scaleU;
  float body = fillw(dUv, 0.1);
  float a = max(body, (1.0 - S) * EDGE * 0.10 * halo(max(dUv, 0.0), 0.04));
  float inkD = dUv * max(1.0, scaleU / 1.2);
  return vec4(inked(outCol, inkD), a);
}`,
});

/** Entire row of triangular cloth pennants: limp in calm, snapping horizontal and rippling as the breeze arrives. */
export const airshowPennantRow = defineShape({
  name: 'airshow-pennant-row',
  about:
    'A row of 3 to 7 triangular cloth airshow pennants pinned below each pinwheel: c0 main cloth, c1 hoist and chevron stripe, c2 cloth ripple highlight.',
  params: {
    halfW: 2.8,
    halfH: 1.7,
    span: 3.4,
    count: 5,
    baseY: -1.18,
    stakeH: 1.72,
    wheelR: 0.56,
    front: 0.28,
    wave: 0.75,
    slow: 1.78,
    dur: 2.4,
    time: 0,
    calm: 0,
    solid: 0,
  },
  thin: '',
  glsl: `
float penWind(float t, float arrive, float rampD, float slowAt, float dur) {
  if (t <= arrive) return 0.0;
  float rEnd = min(slowAt, arrive + rampD);
  if (t < rEnd) {
    float x = clamp((t - arrive) / max(rEnd - arrive, 1e-4), 0.0, 1.0);
    return 1.0 - (1.0 - x) * (1.0 - x);
  }
  if (t <= slowAt) return 1.0;
  return clamp(1.0 - (t - slowAt) / max(dur - slowAt, 1e-4), 0.0, 1.0);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 halfSize = max(vec2(p_halfW, p_halfH), vec2(0.2));
  float scaleU = max(halfSize.x, halfSize.y);
  vec2 pos = uv * halfSize;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv))) * scaleU;

  int N = int(clamp(floor(p_count + 0.5), 3.0, 7.0));
  float denom = max(float(N - 1), 1.0);
  float rampD = mix(0.26, 0.38, clamp(p_calm, 0.0, 1.0));
  float penLen = p_wheelR * 1.48;
  float penBaseH = p_wheelR * 0.42;

  float bestD = 1e4;
  vec3 outCol = c0;

  for (int i = 0; i < 7; i++) {
    if (i < N) {
      float fi = float(i);
      float frac = fi / denom;
      float sx = mix(-p_span * 0.5, p_span * 0.5, frac);
      float evenOdd = mod(fi, 2.0) < 0.5 ? 0.065 : -0.055;
      float hVar = 1.0 + evenOdd + 0.025 * sin(fi * 1.9);
      float h = p_stakeH * hVar;
      float topY = p_baseY + h;
      float penY = topY - p_wheelR * 1.12;
      float arrive = p_front + frac * p_wave;
      float lift = penWind(p_time, arrive, rampD, p_slow, p_dur);
      float lean = (1.0 - clamp(p_calm, 0.0, 1.0)) * (0.08 + 0.02 * sin(p_time * 7.5 + fi * 1.7)) * lift;
      float leanOff = lean * (penY - p_baseY);

      float eLift = 1.0 - pow(1.0 - lift, 3.0);
      float gustBob = (1.0 - clamp(p_calm, 0.0, 1.0)) * 0.08 * lift * sin(p_time * 12.0 + fi * 2.1);
      float rotA = mix(-1.45, 0.06, eLift) + gustBob;

      // Local pennant space with hoist anchored at (0, 0) and fly extending along +x to penLen.
      vec2 lp = rot2(-rotA) * (pos - vec2(sx + leanOff, penY));
      float t = clamp(lp.x / max(penLen, 0.05), 0.0, 1.0);
      float wAmp = lift * mix(1.0, 0.2, clamp(p_calm, 0.0, 1.0)) * 0.09 * p_wheelR * smoothstep(0.05, 0.92, t);
      float wPhase = p_time * mix(16.0, 4.0, clamp(p_calm, 0.0, 1.0)) + fi * 1.9;
      float yShift = lp.y - wAmp * sin(t * 7.5 - wPhase);

      float halfH = mix(penBaseH * 0.5, max(0.015, 0.7 * px), t);
      float dx = max(-lp.x, lp.x - penLen);
      float dy = abs(yShift) - halfH;
      float dFlag = max(dx, dy);

      if (dFlag < bestD) {
        bestD = dFlag;
        float crest = 0.5 + 0.5 * cos(t * 7.5 - wPhase);
        vec3 col = mix(c0 * 0.72, mix(c0, c2, 0.36 * lift), crest);
        float hoistBand = 1.0 - smoothstep(0.18, 0.23, t);
        float midStripe = smoothstep(0.42, 0.46, t) * (1.0 - smoothstep(0.56, 0.60, t));
        col = mix(col, mix(c1 * 0.88, c2, 0.30 * crest), clamp(hoistBand + midStripe, 0.0, 1.0) * 0.92);
        outCol = col;
      }
    }
  }

  float dUv = bestD / scaleU;
  float body = fillw(dUv, 0.1);
  float a = max(body, (1.0 - S) * EDGE * 0.14 * halo(max(dUv, 0.0), 0.04));
  float inkD = dUv * max(1.0, scaleU / 1.2);
  return vec4(inked(outCol, inkD), a);
}`,
});

/** Entire row of folded paper pinwheels spinning up one by one in wave sequence as the breeze crosses the field. */
export const airshowPinwheelRow = defineShape({
  name: 'airshow-pinwheel-row',
  about:
    'A row of 3 to 7 folded paper pinwheels that spin up sequentially in a breeze wave: c0 primary vanes, c1 alternating accent vanes, c2 paper crease highlight, spinning sheen and hub pins.',
  params: {
    halfW: 2.8,
    halfH: 1.7,
    span: 3.4,
    count: 5,
    baseY: -1.18,
    stakeH: 1.72,
    wheelR: 0.56,
    blades: 4,
    front: 0.28,
    wave: 0.75,
    omega: 20.1,
    slow: 1.78,
    dur: 2.4,
    time: 0,
    calm: 0,
    solid: 0,
  },
  thin: '',
  glsl: `
float wheelSpin(float t, float arrive, float rampD, float slowAt, float dur) {
  if (t <= arrive) return 0.0;
  float rEnd = min(slowAt, arrive + rampD);
  if (t < rEnd) {
    float x = clamp((t - arrive) / max(rEnd - arrive, 1e-4), 0.0, 1.0);
    return 1.0 - (1.0 - x) * (1.0 - x);
  }
  if (t <= slowAt) return 1.0;
  return clamp(1.0 - (t - slowAt) / max(dur - slowAt, 1e-4), 0.0, 1.0);
}
float wheelAngle(float t, float arrive, float rampD, float maxW, float slowAt, float dur, float baseA) {
  if (t <= arrive) return baseA;
  float rEnd = min(slowAt, arrive + rampD);
  float rSpan = max(rEnd - arrive, 1e-4);
  if (t <= rEnd) {
    float dt = t - arrive;
    return baseA - 0.5 * maxW * dt * dt / rSpan;
  }
  float ang = baseA - 0.5 * maxW * rSpan;
  if (t <= slowAt) {
    return ang - maxW * (t - rEnd);
  }
  ang -= maxW * (slowAt - rEnd);
  float tailSpan = max(dur - slowAt, 1e-4);
  float dt = min(tailSpan, t - slowAt);
  return ang - maxW * (dt - 0.5 * dt * dt / tailSpan);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 halfSize = max(vec2(p_halfW, p_halfH), vec2(0.2));
  float scaleU = max(halfSize.x, halfSize.y);
  vec2 pos = uv * halfSize;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv))) * scaleU;

  int N = int(clamp(floor(p_count + 0.5), 3.0, 7.0));
  float denom = max(float(N - 1), 1.0);
  float K = clamp(floor(p_blades + 0.5), 3.0, 6.0);
  float sec = TURN / K;
  float R = max(p_wheelR, 0.15);
  float rampD = mix(0.34, 0.45, clamp(p_calm, 0.0, 1.0));
  float maxW = p_omega * mix(1.0, 0.35, clamp(p_calm, 0.0, 1.0));

  float bestD = 1e4;
  vec3 outCol = c0;
  float blurGlow = 0.0;
  float bestSpin = 0.0;

  for (int i = 0; i < 7; i++) {
    if (i < N) {
      float fi = float(i);
      float frac = fi / denom;
      float sx = mix(-p_span * 0.5, p_span * 0.5, frac);
      float evenOdd = mod(fi, 2.0) < 0.5 ? 0.065 : -0.055;
      float hVar = 1.0 + evenOdd + 0.025 * sin(fi * 1.9);
      float h = p_stakeH * hVar;
      float topY = p_baseY + h;
      float arrive = p_front + frac * p_wave;
      float sp = wheelSpin(p_time, arrive, rampD, p_slow, p_dur);
      float lean = (1.0 - clamp(p_calm, 0.0, 1.0)) * (0.08 + 0.02 * sin(p_time * 7.5 + fi * 1.7)) * sp;
      float leanOff = lean * h;

      // Seeded resting orientation per pinwheel (unique per play via PLAY).
      float baseA = fi * 0.52 + (hash21(vec2(fi + 1.3, fract(PLAY * 17.3))) - 0.5) * 0.65;
      float rotA = wheelAngle(p_time, arrive, rampD, maxW, p_slow, p_dur, baseA);

      vec2 lp = rot2(-rotA) * (pos - vec2(sx + leanOff, topY));
      float r = length(lp);

      // Subtle spinning blur halo ring outside the blade tips when spinning briskly.
      float bRing = (1.0 - S) * EDGE * sp * 0.42 * stroke((r - R * 0.88) / scaleU, 0.032);
      blurGlow = max(blurGlow, bRing);

      if (r < R * 1.25) {
        float ang = atan(lp.y, lp.x);
        float aPos = mod(ang + TURN, TURN);
        float sIdx = floor(aPos / sec);
        float aLoc = aPos - sIdx * sec;
        float t = clamp(aLoc / max(sec, 1e-4), 0.0, 1.0);

        float lobe = sin(clamp(t * 1.15, 0.0, 1.0) * 3.14159265);
        float rOuter = R * (0.30 + 0.70 * (1.0 - 0.62 * t) * (0.68 + 0.34 * lobe));
        float gap = smoothstep(0.84, 0.96, t) * smoothstep(0.18 * R, 0.38 * R, r);
        float dVane = max(r - rOuter, (gap - 0.5) * 0.22 * R);
        float hubR = max(R * 0.19, 1.15 * px);
        float dHub = r - hubR;
        float dOne = min(dVane, dHub);

        if (dOne < bestD) {
          bestD = dOne;
          bestSpin = sp;
          float parity = mod(sIdx, 2.0);
          vec3 vaneBase = mix(c0, c1, parity);
          float crease = 1.0 - smoothstep(0.0, 0.22, t);
          float cupShadow = sin(clamp((t - 0.15) / 0.7, 0.0, 1.0) * 3.14159265);
          float rimEdge = smoothstep(rOuter * 0.72, rOuter * 0.98, r);
          vec3 vaneCol = vaneBase * (0.98 - 0.28 * cupShadow);
          vaneCol = mix(vaneCol, mix(vaneBase, c2, 0.62), crease * 0.68);
          vaneCol = mix(vaneCol, mix(vaneBase, c2, 0.45), rimEdge * 0.45);

          float spineDist = abs(aLoc - 0.03 * sec) * r;
          float spine = stroke(spineDist / scaleU, max(0.006, 0.65 * PIXEL)) * step(hubR * 0.9, r);
          vaneCol = mix(vaneCol, c2, spine * 0.55);

          float tipArc = stroke((r - R * 0.78) / scaleU, max(0.014, 0.85 * PIXEL)) * smoothstep(0.04, 0.55, t) * (1.0 - smoothstep(0.55, 0.92, t));
          vaneCol = mix(vaneCol, c2, tipArc * sp * 0.75);

          float hubM = fillw(dHub / scaleU, 0.1);
          float pinM = fillw((r - hubR * 0.52) / scaleU, 0.08);
          vec3 col = mix(vaneCol, mix(c1 * 0.75, c2, 0.55), hubM);
          col = mix(col, c2, pinM * 0.9);
          outCol = col;
        }
      }
    }
  }

  float dUv = bestD / scaleU;
  float body = fillw(dUv, 0.1);
  vec3 finalCol = mix(outCol, mix(mix(c0, c1, 0.5), c2, 0.35), clamp(blurGlow * (1.0 - body), 0.0, 1.0));
  float spinHalo = (1.0 - S) * EDGE * (0.14 + 0.28 * bestSpin) * halo(max(dUv, 0.0), 0.055);
  float a = max(body, max(blurGlow * 0.72, spinHalo));
  float inkD = dUv * max(1.0, scaleU / 1.25);
  return vec4(inked(finalCol, inkD), a);
}`,
});
