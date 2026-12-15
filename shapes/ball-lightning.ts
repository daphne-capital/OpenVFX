// Ball lightning shapes: crackling plasma core, crawling surface arc shell, and lashing radial tendrils.
import { defineShape } from '../core/define.ts';

/**
 * The bright, jittering plasma core of ball lightning: white-hot nucleus (c2), electric body (c0), and crackling
 * outer mantle (c1). Uses periodic U motion so a 1 s loop wraps seamlessly. In flat themes (solidMode > 0.5) draws
 * crisp opaque cel/pixel layers with zero ghosting or checkerboard dither.
 */
export const ballCore = defineShape({
  name: 'ball-core',
  about: 'A crackling plasma orb with a hot nucleus, electric mantle and organic harmonic rim wobble.',
  params: {
    radius: 0.6,
    jag: 0.25,
    pulseAmt: 0.08,
    solidMode: 0,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float ph = U * 6.2831853;
  float seedPh = PLAY * 6.2831853;
  float wob = 0.48 * sin(ang * 3.0 + ph * 2.0 + seedPh)
    + 0.32 * sin(ang * 5.0 - ph * 3.0 + seedPh * 1.7)
    + 0.20 * sin(ang * 8.0 + ph * 4.0 - seedPh);
  float rOut = p_radius * (1.0 + p_pulseAmt * sin(ph * 2.0) + p_jag * 0.26 * wob);
  float rMid = rOut * 0.74;
  float rHot = rOut * 0.42;
  float dOut = r - rOut;
  float dMid = r - rMid;
  float dHot = r - rHot;
  float alive = step(0.02, p_radius);

  if (p_solidMode > 0.5) {
    float outA = fill(dOut) * alive;
    float midA = fill(dMid) * alive;
    float hotA = fill(dHot) * alive;
    vec3 col = c1;
    col = mix(col, c0, clamp(midA, 0.0, 1.0));
    col = mix(col, c2, clamp(hotA, 0.0, 1.0));
    col = inked(col, dOut);
    return vec4(col, outA);
  }

  float outA = fill(dOut) * alive;
  float midA = fill(dMid) * alive;
  float hotA = fill(dHot) * alive;
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, r);
  float haloOut = EDGE * p_bloom * 0.65 * halo(max(dOut, 0.0), p_radius * 0.45 + 0.04) * edgeFade * alive;
  float cov = max(outA, haloOut);

  vec3 bodyCol = mix(c1, c0, clamp(midA, 0.0, 1.0));
  bodyCol = mix(bodyCol, c2, clamp(hotA, 0.0, 1.0));
  vec3 haloCol = mix(c1, c0, clamp(haloOut * 1.1, 0.0, 1.0));
  vec3 col = mix(haloCol, bodyCol, clamp(outA / max(cov, 1e-4), 0.0, 1.0));
  return vec4(col, cov);
}`,
});

/**
 * Shell of tiny jagged lightning arcs crawling around the ball's surface: c0 accent arcs, c1 secondary outer crawl,
 * and c2 hot peaks. Loops seamlessly over U in 0..1.
 */
export const ballShell = defineShape({
  name: 'ball-shell',
  about: 'Tiny jagged arcs crawling continuously over the surface of an electric orb.',
  params: {
    radius: 0.66,
    width: 0.055,
    jag: 0.3,
    stepRate: 12,
    solidMode: 0,
    bloom: 1,
  },
  glsl: `float shellKink(float x, float s) {
  float i = floor(x);
  return mix(hash21(vec2(mod(i, 41.0), s)), hash21(vec2(mod(i + 1.0, 41.0), s)), x - i) * 2.0 - 1.0;
}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float hw = p_width * 0.5;
  float ph = U * 6.2831853;
  float snapStep = p_stepRate > 0.5 ? floor(U * p_stepRate) : 0.0;
  float baseSeed = 7.0 + PLAY * 37.0;
  float alive = step(0.012, p_width) * step(0.04, p_radius);

  float dAccent = 9.0;
  float dSecond = 9.0;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float dirSign = k == 1 ? -1.0 : 1.0;
    float spinAng = ph * dirSign + fk * 2.0944 + PLAY * 6.2831853;
    float cs = cos(spinAng);
    float sn = sin(spinAng);
    vec2 q = vec2(uv.x * cs + uv.y * sn, -uv.x * sn + uv.y * cs);
    float ang = atan(q.y, q.x);
    float span = 0.95 + 0.22 * fk;
    float s = clamp((ang + span) / (2.0 * span), 0.0, 1.0);
    float kSeed = mod(baseSeed + fk * 11.3 + snapStep * 3.7, 89.0);
    float kVal = shellKink(s * 8.0, kSeed) + 0.42 * shellKink(s * 14.0, kSeed + 17.0);
    float arch = sin(s * 3.1415926);
    float rArc = p_radius * (0.86 + 0.14 * arch + 0.05 * fk + p_jag * 0.36 * kVal * arch);
    float endD = max(abs(ang) - span, 0.0) * p_radius;
    float d = length(vec2(r - rArc, endD)) - hw;
    if (k == 1) {
      dSecond = min(dSecond, d);
    } else {
      dAccent = min(dAccent, d);
    }
  }

  float dAll = min(dAccent, dSecond);
  if (p_solidMode > 0.5) {
    float wMin = max(hw, 0.75 * PIXEL);
    float accA = fillw(dAccent + hw - wMin, max(p_width * 2.2, 0.06)) * alive;
    float secA = fillw(dSecond + hw - wMin, max(p_width * 2.2, 0.06)) * alive;
    float cov = max(accA, secA) * step(0.75 * px, max(hw, 0.75 * PIXEL));
    vec3 col = mix(c1, c0, clamp(accA, 0.0, 1.0));
    float inkD = dAll * max(1.0, 0.12 / max(hw, 1e-4));
    col = inked(col, inkD);
    return vec4(col, cov);
  }

  float accA = fillw(dAccent, max(p_width * 2.2, 0.05)) * alive;
  float secA = fillw(dSecond, max(p_width * 2.2, 0.05)) * alive;
  float coreA = fillw(dAll + hw * 0.6, max(p_width, 0.03)) * alive;
  float edgeFade = 1.0 - smoothstep(0.86, 0.99, r);
  float glowA = EDGE * p_bloom * 0.72 * halo(max(dAll, 0.0), p_width * 2.2 + 0.035) * edgeFade * alive;
  float bodyA = max(accA, secA);
  float cov = max(bodyA, glowA);

  vec3 arcCol = mix(c1, c0, clamp(accA / max(bodyA, 1e-4), 0.0, 1.0));
  arcCol = mix(arcCol, c2, clamp(coreA * 0.55, 0.0, 1.0));
  vec3 haloCol = mix(c1, c0, 0.68);
  vec3 col = mix(haloCol, arcCol, clamp(bodyA / max(cov, 1e-4), 0.0, 1.0));
  return vec4(col, cov);
}`,
});

/**
 * A single jagged radial lightning tendril shooting outward along `angle` from the ball core, with a sharp accent
 * side fork and zero sector seams at any jag or reach.
 */
export const ballTendril = defineShape({
  name: 'ball-tendril',
  about: 'A jagged radial lightning tendril with a side fork lashing outward from an electric orb.',
  params: {
    coreR: 0.2,
    reach: 0.84,
    width: 0.055,
    jag: 0.32,
    angle: 0,
    extend: 1,
    seedOff: 0,
    solidMode: 0,
    bloom: 1,
  },
  glsl: `float tenKink(float x, float s) {
  float i = floor(x);
  return mix(hash21(vec2(mod(i, 37.0), s)), hash21(vec2(mod(i + 1.0, 37.0), s)), x - i) * 2.0 - 1.0;
}
float tenSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
float tenOff(float t, float jag, float s1) {
  float env = sin(clamp(t, 0.0, 1.0) * 3.1415926);
  return jag * (0.28 + 0.72 * env) * (tenKink(t * 6.0, s1) + 0.35 * tenKink(t * 12.0, s1 + 13.0));
}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float alive = step(0.012, p_width) * step(0.03, p_extend);
  float s1 = mod(5.0 + p_seedOff * 19.0 + PLAY * 43.0, 97.0);
  float cs = cos(p_angle);
  float sn = sin(p_angle);
  vec2 q = vec2(uv.x * cs + uv.y * sn, -uv.x * sn + uv.y * cs);

  float fullLen = max(p_reach - p_coreR, 0.08);
  float liveLen = max(fullLen * clamp(p_extend, 0.0, 1.0), 0.02);
  float t = clamp((q.x - p_coreR) / fullLen, 0.0, 1.0);
  float seg = floor(t * 6.0);

  float dMain = 9.0;
  vec2 prevPt = vec2(p_coreR, 0.0);
  for (int j = -1; j <= 2; j++) {
    float tj = clamp((seg + float(j)) / 6.0, 0.0, clamp(p_extend, 0.0, 1.0));
    vec2 curPt = vec2(p_coreR + tj * fullLen, tenOff(tj, p_jag * fullLen, s1));
    if (j > -1) {
      dMain = min(dMain, tenSeg(q, prevPt, curPt));
    }
    prevPt = curPt;
  }

  // Jagged side fork splitting off midway along the tendril (painted in c2 = accent).
  float forkOn = step(0.42, p_extend);
  float fStart = 0.46;
  vec2 fRoot = vec2(p_coreR + fStart * fullLen, tenOff(fStart, p_jag * fullLen, s1));
  float fSide = hash21(vec2(s1, 11.7)) > 0.5 ? 1.0 : -1.0;
  float fLen = fullLen * 0.38 * clamp((p_extend - 0.38) / 0.5, 0.0, 1.0);
  vec2 fDir = vec2(0.75, fSide * 0.66);
  vec2 fPerp = vec2(-fDir.y, fDir.x);
  vec2 fMid = fRoot + fDir * (fLen * 0.5) + fPerp * (tenKink(1.5, s1 + 29.0) * p_jag * fLen * 0.45);
  vec2 fTip = fRoot + fDir * fLen + fPerp * (tenKink(2.5, s1 + 29.0) * p_jag * fLen * 0.3);
  float dFork = min(tenSeg(q, fRoot, fMid), tenSeg(q, fMid, fTip)) + (1.0 - forkOn) * 9.0;

  float tLive = clamp((q.x - p_coreR) / liveLen, 0.0, 1.0);
  float wMain = p_width * mix(1.0, 0.46, tLive);
  float wFork = p_width * 0.66;
  float dM = dMain - wMain * 0.5;
  float dF = dFork - wFork * 0.5;

  if (p_solidMode > 0.5) {
    float solidOn = alive * step(0.95 * px, p_width * 0.5);
    float wm = max(wMain * 0.5, 0.75 * PIXEL);
    float wf = max(wFork * 0.5, 0.75 * PIXEL);
    float mainA = fillw(dMain - wm, max(wMain * 2.2, 0.06)) * solidOn;
    float sheathA = fillw(dMain - wm * 1.65, max(wMain * 2.6, 0.08)) * solidOn;
    float forkA = fillw(dFork - wf, max(wFork * 2.2, 0.06)) * forkOn * solidOn;
    float cov = max(max(sheathA, mainA), forkA);
    vec3 mainCol = mix(c0, c2, smoothstep(0.65, 0.96, tLive));
    vec3 col = mix(c1, mainCol, clamp(mainA, 0.0, 1.0));
    col = mix(col, c2, clamp(forkA * (1.0 - mainA * 0.7), 0.0, 1.0));
    float dMin = min(dMain - wm * 1.65, dFork - wf);
    float inkD = dMin * max(1.0, 0.12 / max(wm, 1e-4));
    col = inked(col, inkD);
    return vec4(col, cov);
  }

  float mainA = fillw(dM, max(wMain * 2.2, 0.05)) * alive;
  float forkA = fillw(dF, max(wFork * 2.2, 0.05)) * forkOn * alive;
  float edgeFade = 1.0 - smoothstep(0.86, 0.99, r);
  float haloM = EDGE * p_bloom * 0.65 * halo(max(dM, 0.0), wMain * 2.3 + 0.04) * edgeFade * alive;
  float haloF = EDGE * p_bloom * 0.58 * halo(max(dF, 0.0), wFork * 2.2 + 0.03) * forkOn * edgeFade * alive;
  float bodyA = max(mainA, forkA);
  float glowA = max(haloM, haloF);
  float cov = max(bodyA, glowA);

  vec3 mainCol = mix(c0, c2, smoothstep(0.62, 0.94, tLive));
  vec3 bodyCol = mix(mainCol, c2, clamp(forkA / max(bodyA, 1e-4), 0.0, 1.0));
  vec3 haloCol = mix(c1, c2, clamp(haloF / max(haloM + haloF, 1e-4), 0.0, 1.0));
  vec3 col = mix(haloCol, bodyCol, clamp(bodyA / max(cov, 1e-4), 0.0, 1.0));
  return vec4(col, cov);
}`,
});
