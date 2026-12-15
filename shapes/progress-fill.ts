// Progress bar and ring shapes for ui.progress-fill: track, active fill, leading glint head, and completion wave.
import { defineShape } from '../core/define.ts';

/**
 * Recessed track channel for a progress bar (mode 0, along x) or circular ring (mode 1).
 * Works in effect units (uv * SIZE) so end-caps and ring thickness stay exact at any aspect ratio.
 */
export const progressTrack = defineShape({
  name: 'progress-track',
  about: 'A capsule bar or circular ring track with an outer rim and optional segment ticks.',
  params: { mode: 0, len: 1.1, thick: 0.16, ticks: 5, rim: 0.26 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float sy = max(SIZE.y, 1e-4);
  float bx = clamp(p.x, -p_len, p_len);
  float dBar = length(p - vec2(bx, 0.0)) - p_thick;
  float tBar = clamp((p.x + p_len) / max(2.0 * p_len, 1e-4), 0.0, 1.0);
  float r = length(p);
  float dRing = abs(r - p_len) - p_thick;
  float tRing = fract(atan(p.x, p.y) / 6.2831853 + 1.0);
  float isRing = step(0.5, p_mode);
  float dU = mix(dBar, dRing, isRing);
  float tPos = mix(tBar, tRing, isRing);
  float d = dU / sy;
  float thickUv = max(p_thick / sy, 1e-3);
  float rimW = max(thickUv * p_rim, PIXEL * 1.1);
  float bodyCov = fillw(d, 0.22);
  float innerCov = fillw(d + rimW, 0.18);
  float rimMask = clamp(bodyCov - innerCov, 0.0, 1.0);
  float tickPhase = abs(fract(tPos * max(p_ticks, 1.0) + 0.5) - 0.5);
  float showTicks = step(1.5, p_ticks) * step(0.04, tPos) * step(tPos, 0.96);
  float tickMask = showTicks * (1.0 - smoothstep(0.015, 0.045, tickPhase)) * innerCov;
  vec3 groove = mix(c0, INK, EDGE > 0.2 ? 0.48 : 0.38);
  vec3 rimRgb = mix(c0, c1, 0.24);
  vec3 tickRgb = mix(groove, c0, 0.65);
  vec3 baseRgb = mix(groove, tickRgb, tickMask);
  baseRgb = mix(baseRgb, rimRgb, rimMask);
  float inkScale = max(1.0, 0.08 / thickUv);
  vec3 outRgb = inked(baseRgb, d * inkScale);
  float edgeMask = (1.0 - smoothstep(0.84, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));
  float glowA = EDGE > 0.2 ? EDGE * 0.24 * halo(max(d, 0.0), 0.22) * edgeMask : 0.0;
  float solidA = EDGE > 0.2 ? bodyCov * mix(0.68, 0.95, rimMask) : bodyCov;
  float cov = max(solidA, glowA);
  vec3 rgb = mix(c0, outRgb, clamp(solidA / max(cov, 1e-4), 0.0, 1.0));
  return vec4(rgb, cov);
}`,
});

/**
 * Active fill inside the track, from the start up to p_fill (0..1), with a three-role gradient
 * (c1 secondary -> c0 primary -> c2 accent) and an optional forward-gliding energy sheen.
 */
export const progressFill = defineShape({
  name: 'progress-fill',
  about: 'A bar or clockwise arc filling from 0 to p_fill with a three-role gradient and forward sheen.',
  params: { mode: 0, len: 1.1, thick: 0.12, fill: 0.6, sheen: 1, pulse: 0 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float sy = max(SIZE.y, 1e-4);
  float f = clamp(p_fill, 0.0, 1.0);
  float hasFill = step(0.004, f);
  // Bar segment from -p_len to mix(-p_len, p_len, f)
  float x0 = -p_len;
  float x1 = mix(-p_len, p_len, f);
  float sx = clamp(p.x, x0, x1);
  float dBar = length(p - vec2(sx, 0.0)) - p_thick;
  float alongBar = clamp((p.x - x0) / max(x1 - x0, 1e-4), 0.0, 1.0);
  float acrossBar = clamp(p.y / max(p_thick, 1e-4), -1.0, 1.0);
  // Clockwise ring arc from 12 o'clock (0, +p_len) spanning f * TAU.
  // rot2(a) is column-major clockwise, so rot2(-ha) rotates the clockwise midpoint (sin ha, cos ha) onto (0, 1).
  float span = max(f * 6.2831853, 1e-4);
  float ha = span * 0.5;
  vec2 rpSigned = rot2(-ha) * p;
  float signedAng = atan(rpSigned.x, rpSigned.y);
  vec2 rp = vec2(abs(rpSigned.x), rpSigned.y);
  float rAng = atan(rp.x, rp.y);
  float dArcBody = abs(length(rp) - p_len) - p_thick;
  vec2 tip = vec2(sin(ha), cos(ha)) * p_len;
  float dArcCap = length(rp - tip) - p_thick;
  float dOpenArc = rAng <= ha ? dArcBody : dArcCap;
  float dRing = f >= 0.996 ? dArcBody : dOpenArc;
  float cwAng = fract(atan(p.x, p.y) / 6.2831853 + 1.0) * 6.2831853;
  float alongRing = f >= 0.996 ? cwAng / 6.2831853 : clamp((signedAng + ha) / span, 0.0, 1.0);
  float acrossRing = clamp((length(p) - p_len) / max(p_thick, 1e-4), -1.0, 1.0);
  float isRing = step(0.5, p_mode);
  float dU = mix(dBar, dRing, isRing);
  float along = mix(alongBar, alongRing, isRing);
  float across = mix(acrossBar, acrossRing, isRing);
  float d = dU / sy;
  float thickUv = max(p_thick / sy, 1e-3);
  float solidCov = fillw(d, 0.22) * hasFill;
  float edgeMask = (1.0 - smoothstep(0.84, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));
  float glowA = EDGE > 0.2 ? EDGE * 0.5 * halo(max(d, 0.0), 0.24) * edgeMask * hasFill : 0.0;
  float cov = max(solidCov, glowA);
  // Three-role gradient: secondary base -> primary body -> accent leading edge
  vec3 grad = mix(c1, c0, smoothstep(0.0, 0.42, along));
  grad = mix(grad, c2, smoothstep(0.56, 0.96, along));
  // Subtle forward-gliding chevron energy band
  float chevron = 0.5 + 0.5 * sin((along * 4.5 - T * 2.4) * 3.14159 - abs(across) * 1.4);
  float band = smoothstep(0.68, 0.98, chevron) * clamp(p_sheen, 0.0, 1.0) * (EDGE > 0.2 ? 0.34 : 0.26);
  float bevel = smoothstep(0.18, 0.78, across) * (EDGE > 0.2 ? 0.26 : 0.2);
  vec3 bodyRgb = mix(grad, c2, clamp(band + bevel * 0.45 + p_pulse * 0.6, 0.0, 1.0));
  float inkScale = max(1.0, 0.09 / thickUv);
  vec3 outRgb = inked(bodyRgb, d * inkScale);
  vec3 rgb = mix(mix(c0, c2, smoothstep(0.5, 1.0, along)), outRgb, clamp(solidCov / max(cov, 1e-4), 0.0, 1.0));
  return vec4(rgb, cov);
}`,
});

/**
 * Leading-edge head bead with a four-point diamond glint and optional soft glow halo.
 * c0 accent (rays & glow), c1 core (hot centre), c2 primary (outer halo tint).
 */
export const progressHead = defineShape({
  name: 'progress-head',
  about: 'A bright leading-edge bead with a four-point star glint and scalable head glow.',
  params: { glint: 0.62, coreSize: 0.22, haloGain: 1, spin: 0 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float gain = clamp(p_haloGain, 0.0, 2.0);
  // On flat styles scale the star slightly with haloGain so the headGlow parameter reads visibly there too.
  float scaleK = EDGE > 0.2 ? 1.0 : (0.72 + 0.28 * clamp(gain, 0.0, 1.6));
  vec2 q = abs(rot2(p_spin) * uv) / max(scaleK, 0.2);
  float r = length(uv) / max(scaleK, 0.2);
  float arm = max(p_glint, 0.14);
  float coreR = max(p_coreSize, 0.08);
  // Crisp diamond-ray star that stays compact and jewel-like on pixel grids instead of hair-thin needles.
  float rayPinch = EDGE > 0.2 ? 2.6 : 2.1;
  float dH = length(vec2(max(q.x - arm, 0.0), q.y * rayPinch)) - coreR * 0.5;
  float dV = length(vec2(q.x * rayPinch, max(q.y - arm, 0.0))) - coreR * 0.5;
  float dC = r - coreR;
  float dStar = min(dC, min(dH, dV));
  float starCov = fillw(dStar, 0.26);
  float coreCov = fillw(r - coreR * 0.72, 0.22);
  float edgeMask = (1.0 - smoothstep(0.76, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.99, abs(uv.y)));
  float glowA = EDGE > 0.2 ? EDGE * 0.72 * clamp(gain, 0.0, 1.8) * halo(max(r - coreR * 0.35, 0.0), 0.74) * edgeMask : 0.0;
  float cov = max(starCov, glowA);
  vec3 starRgb = mix(c0, c1, coreCov);
  vec3 inkedStar = inked(starRgb, dStar * 1.4);
  vec3 haloRgb = mix(c0, c2, 0.35);
  vec3 rgb = mix(haloRgb, inkedStar, clamp(starCov / max(cov, 1e-4), 0.0, 1.0));
  return vec4(rgb, cov);
}`,
});

/**
 * One-shot completion flash wave around the full bar or ring.
 * On soft themes: glowing expanding wave plus a brief inner bar wash.
 * On flat themes: crisp solid expanding outline band that thins to zero without semi-transparent ghosts.
 */
export const progressFlash = defineShape({
  name: 'progress-flash',
  about: 'An expanding outline flash around a full progress bar or ring.',
  params: { mode: 0, len: 1.1, thick: 0.16, expand: 0.08, width: 0.08, wash: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float sy = max(SIZE.y, 1e-4);
  float bx = clamp(p.x, -p_len, p_len);
  float dBar = length(p - vec2(bx, 0.0)) - p_thick;
  float dRing = abs(length(p) - p_len) - p_thick;
  float dBase = mix(dBar, dRing, step(0.5, p_mode));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float wUv = (p_width * 0.5) / sy;
  float dWave = abs((dBase - p_expand) / sy) - wUv;
  float edgeMask = (1.0 - smoothstep(0.84, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));
  if (EDGE <= 0.2) {
    float keep = step(0.75 * px, wUv);
    float band = stroke((dBase - p_expand) / sy, max(wUv, 0.75 * PIXEL)) * keep;
    float inkScale = max(1.0, 0.12 / max(wUv, 1e-4));
    vec3 solidRgb = inked(mix(c1, c0, smoothstep(-wUv, wUv, (dBase - p_expand) / sy)), dWave * inkScale);
    return vec4(solidRgb, band);
  }
  float waveCov = fillw(dWave, 0.25);
  float waveGlow = EDGE * 0.78 * halo(max(dWave, 0.0), max(wUv * 2.5, 0.08)) * edgeMask;
  float innerWash = clamp(p_wash, 0.0, 1.0) * fillw(dBase / sy, 0.25);
  float cov = max(max(waveCov, waveGlow), innerWash);
  vec3 washRgb = mix(c0, c1, 0.65);
  vec3 waveRgb = mix(c0, c1, clamp(waveCov, 0.0, 1.0));
  vec3 rgb = mix(c2, waveRgb, clamp(max(waveCov, waveGlow) / max(cov, 1e-4), 0.0, 1.0));
  rgb = mix(rgb, washRgb, clamp(innerWash * (1.0 - waveCov), 0.0, 1.0));
  return vec4(rgb, cov);
}`,
});
