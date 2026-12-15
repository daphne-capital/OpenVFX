// Shapes for ambient.chalk-circle-drill-marks: hand-drawn chalk boundary ring and interior drill stance marks.
import { defineShape } from '../core/define.ts';

/**
 * A hand-drawn chalk drill circle on packed clay: a sweeping circular stroke with chalk-grain edge roughness,
 * a bright inner chalk core, and a tamped powder outer shoulder. Sweeps smoothly from p_start to p_start + p_sweep
 * full turns using an exact continuous arc SDF.
 */
export const chalkDrillRing = defineShape({
  name: 'chalk-drill-ring',
  about: 'A hand-drawn chalk circle with textured powder edges that sweeps closed around a training floor.',
  params: {
    radius: 0.7,
    width: 0.085,
    sweep: 1,
    start: 0,
    grain: 0.55,
    shoulder: 0.06,
    bloom: 0.7,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = p_width * 0.5;
  float flatCut = PIXEL > 0.0 ? 0.6 * PIXEL : max(1.05 * px, 0.016);
  if (w < flatCut && EDGE < 0.2) {
    return vec4(0.0);
  }
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  // Periodic noise on the unit circle so there is never a seam where the stroke closes.
  float ca = cos(a);
  float sa = sin(a);
  float seedOff = fract(SEED) * 11.0;
  float nAngle = vnoise(vec2(ca * 3.8 + seedOff, sa * 3.8 + 1.7));
  float nFine = vnoise(uv * 11.0 + vec2(seedOff * 1.3, 4.1));
  float nDust = vnoise(vec2(ca * 9.0 + 2.1, sa * 9.0 + seedOff));

  // Protect thin bands in flat themes from grain chewing holes as they thin away.
  float grainSafe = mix(smoothstep(flatCut, max(3.0 * px, 0.035), w), 1.0, step(0.2, EDGE));
  float rMod = p_radius + (nAngle - 0.5) * 0.056 * p_grain * grainSafe;
  float halfW = max(w * (1.0 + (nFine - 0.5) * 0.55 * p_grain * grainSafe), 0.75 * PIXEL);

  // Continuous Euclidean SDF to the circular arc [start, start + sweep * TAU].
  float sweep = clamp(p_sweep, 0.0, 1.0);
  float ang = mod(a - p_start, 6.2831853);
  float halfSpan = sweep * 3.14159265;
  float rel = mod(ang - halfSpan + 3.14159265, 6.2831853) - 3.14159265;
  float absRel = abs(rel);
  float dCenter = abs(r - rMod);
  if (sweep < 0.999 && absRel > halfSpan) {
    vec2 q = vec2(r * cos(absRel), r * sin(absRel));
    vec2 tip = vec2(rMod * cos(halfSpan), rMod * sin(halfSpan));
    dCenter = length(q - tip);
  }

  float dRing = dCenter - halfW;

  // Tamped chalk shoulder: loose chalk powder pressed outside the main boundary stroke.
  float shoulderW = p_shoulder * (0.45 + 0.75 * p_grain * (0.45 + 0.55 * nDust));
  float shoulderHalf = max(shoulderW * 0.5, 0.75 * PIXEL);
  float rOut = rMod + halfW + shoulderHalf * 0.8;
  float dOutCenter = abs(r - rOut);
  if (sweep < 0.999 && absRel > halfSpan) {
    vec2 q2 = vec2(r * cos(absRel), r * sin(absRel));
    vec2 tip2 = vec2(rOut * cos(halfSpan), rOut * sin(halfSpan));
    dOutCenter = length(q2 - tip2);
  }
  float dShoulder = dOutCenter - shoulderHalf;

  float ringCover = fill(dRing);
  float shCut = PIXEL > 0.0 ? 0.55 * PIXEL : max(1.0 * px, 0.014);
  float shoulderSolid = fill(dShoulder) * step(shCut, shoulderHalf);

  // In soft themes the shoulder blends a powdery halo that tapers cleanly inside the quad; in flat themes it stays solid.
  float dustFade = 1.0 - smoothstep(0.82, 0.98, r);
  float softPowder = EDGE * halo(max(dRing, 0.0), halfW * 1.45 + p_shoulder * (0.85 + 0.95 * p_grain)) * (0.48 + 0.42 * nFine) * p_bloom * dustFade;
  float shoulderCover = mix(shoulderSolid, max(shoulderSolid * 0.74, softPowder), step(0.2, EDGE));

  float cover = max(ringCover, shoulderCover);
  // Subtle dry-chalk tooth on soft themes only; solid unbroken fill on flat themes.
  float grainBreak = mix(1.0, 0.88 + 0.12 * nFine, step(0.2, EDGE) * p_grain);
  cover = clamp(cover * grainBreak, 0.0, 1.0);

  // Colouring: c0 primary chalk line, c2 core bright inner crest, c1 secondary tamped powder shoulder.
  float centreHot = (1.0 - clamp(dCenter / max(halfW, 0.001), 0.0, 1.0)) * (0.35 + 0.45 * EDGE);
  float inkScale = max(1.0, 0.09 / max(halfW, 0.0001));
  vec3 ringRgb = inked(mix(c0, c2, centreHot), dRing * inkScale);
  vec3 shoulderRgb = inked(c1, dShoulder * max(1.0, 0.09 / max(shoulderHalf, 0.0001)));

  float isMain = clamp(ringCover / max(cover, 0.0001), 0.0, 1.0);
  vec3 rgb = mix(shoulderRgb, ringRgb, smoothstep(0.16, 0.58, isMain));
  return vec4(rgb, cover);
}`,
});

/**
 * Interior chalk drill marks: alternating bold heel dots and radial footwork stance ticks around the inside
 * of the circle, outer alignment notches, and a crisp centre pivot cross, revealed as the chalk stroke sweeps past.
 */
export const chalkDrillMarks = defineShape({
  name: 'chalk-drill-marks',
  about: 'Heel dots, radial stance ticks and a centre pivot mark drawn in chalk inside a drill circle.',
  params: {
    radius: 0.52,
    marks: 8,
    markSize: 0.058,
    sweep: 1,
    start: 0,
    grain: 0.55,
    outerTick: 0.8,
  },
  thin: 'markSize',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float flatCut = PIXEL > 0.0 ? 0.55 * PIXEL : max(1.0 * px, 0.016);
  if (p_markSize < flatCut && EDGE < 0.2) {
    return vec4(0.0);
  }
  float nMarks = max(floor(p_marks + 0.5), 1.0);
  float cell = 6.2831853 / nMarks;
  float ang = mod(atan(uv.y, uv.x) - p_start, 6.2831853);
  float idx = floor(ang / cell);
  float midAng = (idx + 0.5) * cell;

  // Reveal each perimeter mark as the drawing sweep passes its sector.
  float markFrac = (idx + 0.5) / nMarks;
  float reveal = smoothstep(markFrac - 0.05, markFrac + 0.03, p_sweep);
  float mRaw = p_markSize * reveal;
  float mSize = max(mRaw, 0.8 * PIXEL);

  float worldAng = p_start + midAng;
  vec2 dir = vec2(cos(worldAng), sin(worldAng));
  vec2 perp = vec2(-dir.y, dir.x);

  // Subtle hand-placed jitter per mark from index + SEED.
  float j = (hash21(vec2(idx + 1.0, floor(fract(SEED) * 89.0))) - 0.5) * 0.036 * p_grain;
  vec2 dotPos = dir * (p_radius + j);
  vec2 relDot = uv - dotPos;

  // Alternating heel dots (even indices) and radial stance bars (odd indices).
  float isTick = mod(idx, 2.0);
  float radDist = abs(dot(relDot, dir));
  float tanDist = abs(dot(relDot, perp));
  float dDot = length(relDot) - mSize * 1.12;
  float dTick = max(radDist - mSize * 1.58, tanDist - max(mSize * 0.62, 0.8 * PIXEL));
  float dInner = mix(dDot, dTick, isTick);
  if (reveal <= 0.02 || (mRaw < flatCut && EDGE < 0.2)) {
    dInner = 1.0;
  }

  // Cardinal guide notches just outside the main chalk ring on heel-dot angles.
  vec2 notchPos = dir * p_outerTick;
  vec2 relNotch = uv - notchPos;
  float dNotch = max(abs(dot(relNotch, dir)) - mSize * 0.84, abs(dot(relNotch, perp)) - max(mSize * 0.52, 0.75 * PIXEL));
  float hasNotch = (1.0 - isTick) * step(0.02, reveal) * mix(step(flatCut, mRaw), 1.0, step(0.2, EDGE));
  float dOuter = mix(1.0, dNotch, hasNotch);

  // Crisp centre pivot cross on the packed clay floor, revealed as the circle nears closure.
  // Check raw size before pixel-floor clamp so pixel art always draws a clean 1-pixel-wide cross until fade cutoff.
  float pivotReveal = smoothstep(0.45, 0.75, p_sweep);
  float pSize = p_markSize * pivotReveal;
  vec2 cUv = rot2(p_start) * uv;
  float barLen = max(pSize * 2.35, 2.2 * PIXEL);
  float barHalf = max(pSize * 0.58, 0.9 * PIXEL);
  float dPivot = min(max(abs(cUv.x) - barLen, abs(cUv.y) - barHalf), max(abs(cUv.y) - barLen, abs(cUv.x) - barHalf));
  if (pivotReveal <= 0.02 || (pSize < flatCut && EDGE < 0.2)) {
    dPivot = 1.0;
  }

  float dAccent = min(dInner, dPivot);
  float coverAccent = fillw(dAccent, max(p_markSize * 2.2, 0.05));
  float coverOuter = fillw(dOuter, max(p_markSize * 1.8, 0.05));
  float haloAccent = EDGE * 0.45 * halo(max(dAccent, 0.0), p_markSize * 1.5 + 0.02);
  float cover = max(max(coverAccent, coverOuter), haloAccent);

  // Small interior chalk marks skip heavy ink outlines (which swallow small marks in flat themes), keeping accent vivid.
  float dotCore = (1.0 - isTick) * (1.0 - smoothstep(0.0, max(mSize * 0.52, 0.001), length(relDot))) * (0.35 + 0.35 * EDGE);
  float pivotCore = (1.0 - smoothstep(0.0, max(pSize * 0.55, 0.001), length(uv))) * 0.35 * pivotReveal * EDGE;
  vec3 accentRgb = mix(c0, c1, clamp(max(dotCore, pivotCore), 0.0, 1.0));
  vec3 rgb = mix(c2, accentRgb, smoothstep(0.0, 0.5, coverAccent + haloAccent));
  return vec4(rgb, cover);
}`,
});
