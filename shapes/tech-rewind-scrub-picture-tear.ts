// Custom WGSL-portable shapes for tech.rewind-scrub-picture-tear ("Rewind Scrub Picture Tear"):
// 1) scrubFrameMonitor: retro 4:3 cassette playback bezel with climbing tape-counter strip
// 2) pictureTearSmear: horizontal torn VHS smear bands stretching sideways and snapping back sharp
// 3) transportChevrons: bold >> fast-forward chevrons snapping to a crisp frame-lock stop bar
import { defineShape } from '../core/define.ts';

const SCRUB_HELPERS_GLSL = `
float sdBoxSc(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 scOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

/**
 * Retro 4:3 cassette playback bezel frame with a climbing bottom tape-counter progress track.
 * c0 is the bezel body (secondary), c1 the lit tracking edge & climbing bar (primary),
 * and c2 the sync-lock corner highlight (core).
 */
export const scrubFrameMonitor = defineShape({
  name: 'scrub-frame-monitor',
  about:
    'A retro 4:3 VHS playback bezel with a climbing bottom tape-counter progress bar: ' +
    'c0 bezel frame, c1 climbing counter rail, c2 crisp snap-back sync flash.',
  params: {
    /** Frame half-width inside quad (keep <= 0.68 for quad headroom). */
    halfW: 0.62,
    /** Frame half-height inside quad. */
    halfH: 0.465,
    /** Climbing tape counter progress (0..1). */
    counter: 0.5,
    /** Snap-back sync flash boost (0..1). */
    snapFlash: 0,
    /** Exit collapse multiplier (1 active -> 0 gone). */
    open: 1,
    /** 1 for opaque flat-theme rendering, 0 for soft-lit rendering. */
    solid: 0,
  },
  glsl:
    SCRUB_HELPERS_GLSL +
    `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.04) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float hw = clamp(p_halfW, 0.25, 0.70);
  float hh = clamp(p_halfH, 0.18, 0.56);
  float borderW = min(0.075, max((0.032 + 0.018 * S) * op, 1.15 * px));

  // Crisp outer 4:3 monitor frame border.
  float dBox = sdBoxSc(uv, vec2(hw, hh), 0.025);
  float dBorder = abs(dBox) - borderW * 0.5;

  // Climbing tape-counter bar running along the lower inner edge of the screen.
  float trackW = hw * 0.84;
  float fillW = trackW * clamp(p_counter, 0.14, 1.0);
  float barY = -hh + borderW * 1.95;
  float barH = min(0.056, max((0.028 + 0.012 * S) * op, 1.15 * px));
  float dTrack = sdBoxSc(uv - vec2(0.0, barY), vec2(trackW, barH * 0.8), barH * 0.22);
  float dFill = sdBoxSc(uv - vec2(-trackW + fillW, barY), vec2(fillW, barH), barH * 0.22);

  // Subtle side sync-lock corner tabs on the bezel in c1 (accent) so third colour reads strongly in every theme.
  float dTabL = sdBoxSc(uv - vec2(-hw, 0.0), vec2(borderW * 0.85, hh * 0.34), borderW * 0.2);
  float dTabR = sdBoxSc(uv - vec2(hw, 0.0), vec2(borderW * 0.85, hh * 0.34), borderW * 0.2);
  float dTabs = min(dTabL, dTabR);

  float d = min(min(dBorder, dTabs), min(dTrack, dFill));
  float a = fillw(d, max(borderW * 2.0, 0.08));

  float accMask = 1.0 - smoothstep(-0.006, max(0.015, px), min(dFill, dTabs));
  float fl = clamp(p_snapFlash, 0.0, 1.0);
  vec3 colRgb = mix(c0, c1, clamp(0.18 + 0.80 * accMask, 0.0, 0.96));
  colRgb = mix(colRgb, c2, clamp(0.65 * fl, 0.0, 0.90));

  float inkD = d * max(1.0, 0.14 / max(borderW, 0.025));
  vec4 outCol = vec4(inked(colRgb, inkD), a);

  if (S < 0.5) {
    float g = EDGE * (0.24 + 0.55 * fl) * halo(max(dBorder, 0.0), 0.11);
    outCol = scOver(outCol, vec4(mix(c1, c2, 0.5 + 0.45 * fl), g));
  }
  return outCol;
}`,
});

/**
 * Horizontal VHS picture-tear & sideways smear strips that stretch during fast-forward scrub
 * and snap back into vertical alignment when the transport stops.
 * c0 is the main picture-band streak (primary), c1 the deeper chroma-lag band (secondary),
 * and c2 the crisp horizontal sync-edge leading highlight (core).
 */
export const pictureTearSmear = defineShape({
  name: 'picture-tear-smear',
  about:
    'Horizontal torn picture-smear strips that drag sideways during fast-forward and snap back into a sharp frame: ' +
    'c0 main picture streak, c1 trailing chroma-lag band, c2 leading sync glint.',
  params: {
    /** Locked frame half-width inside quad (keep <= 0.58 so sideways smear stays inside quad). */
    halfW: 0.52,
    /** Locked frame half-height inside quad. */
    halfH: 0.39,
    /** Number of horizontal tear bands (4..8, rounded integer). */
    bands: 6,
    /** Sideways smear stretch factor (0 aligned sharp frame -> 1.85 stretched sideways). */
    smear: 1,
    /** Fast-scrolling horizontal phase driven by scrubSpeed. */
    scroll: 0,
    /** Snap-back sync flash (0..1). */
    snapFlash: 0,
    /** Constant per-play seed phase (0..1). */
    phase: 0,
    /** Exit collapse multiplier (1 active -> 0 gone). */
    open: 1,
    /** 1 for opaque flat-theme rendering, 0 for soft-lit rendering. */
    solid: 0,
  },
  glsl:
    SCRUB_HELPERS_GLSL +
    `
vec4 shape(vec2 uv) {
  const float TAU = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.04) return vec4(0.0);

  float N = clamp(floor(p_bands + 0.5), 4.0, 8.0);
  float hw = clamp(p_halfW, 0.22, 0.58);
  float hh = clamp(p_halfH, 0.16, 0.46);
  float sm = clamp(p_smear, 0.0, 2.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Map uv.y into one of N horizontal picture tear bands cleanly without loops or jumps.
  float bandH = (2.0 * hh) / N;
  float uBand = (uv.y + hh) / max(bandH, 0.01);
  float idx = clamp(floor(uBand), 0.0, N - 1.0);
  float cy = -hh + (idx + 0.5) * bandH;

  // Per-band staggered shear & stronger sideways drag during fast-forward, snapping crisply to 0 when sm -> 0.
  float h1 = sin(idx * 2.37 + p_phase * TAU + p_scroll * 1.4);
  float h2 = cos(idx * 4.13 - p_phase * 5.7 - p_scroll * 2.1);
  float dragDir = 0.62 + 0.38 * h1;
  float stretch = min(0.26, 0.14 * sm * (0.65 + 0.35 * abs(h2)));
  float shiftX = min(0.24, sm * (0.115 * dragDir + 0.045 * h2));

  // When snapped back (sm ~ 0), all bands align crisply into one clean 4:3 picture rectangle.
  float bandHalfW = clamp(hw * (0.94 + 0.06 * abs(h1)) + stretch, 0.15, 0.78) * op;
  float gap = (0.015 + 0.019 * min(sm, 1.0)) * (1.0 - 0.40 * step(sm, 0.05));
  float bandHalfH = max(bandH * 0.5 - gap, 0.9 * px) * op;

  vec2 p = uv - vec2(shiftX, cy);
  float dBand = sdBoxSc(p, vec2(bandHalfW, bandHalfH), min(bandHalfH * 0.25, 0.018));

  // Subtle trailing chroma-lag strip slightly behind each smeared band in c1 (secondary).
  float lagOff = -sm * 0.09;
  float dLag = sdBoxSc(p - vec2(lagOff, 0.0), vec2(bandHalfW * 0.96, bandHalfH * 0.88), min(bandHalfH * 0.2, 0.015));

  float bandA = fillw(dBand, max(bandHalfH * 2.0, 0.08));
  float lagA = fillw(dLag, max(bandHalfH * 2.0, 0.08)) * smoothstep(0.04, 0.25, sm);

  // Horizontal scan-streak shimmer inside each band + bright leading right edge during scrub.
  float xFrac = clamp((p.x + bandHalfW) / max(2.0 * bandHalfW, 0.01), 0.0, 1.0);
  float streak = 0.5 + 0.5 * sin(xFrac * 18.0 - p_scroll * TAU + idx * 1.7);
  float leadEdge = smoothstep(0.76, 1.0, xFrac) * smoothstep(0.05, 0.35, sm);
  float alt = mod(idx, 2.0);
  float fl = clamp(p_snapFlash, 0.0, 1.0);

  vec3 mainCol = mix(c0, c1, clamp(0.18 + 0.36 * alt + 0.22 * (1.0 - xFrac) + 0.14 * streak * (1.0 - 0.5 * S), 0.0, 0.92));
  mainCol = mix(mainCol, c2, clamp(leadEdge * 0.72 + fl * 0.42, 0.0, 0.88));

  float inkD = dBand * max(1.0, 0.13 / max(bandHalfH, 0.02));
  vec4 front = vec4(inked(mainCol, inkD), bandA * mix(0.88, 1.0, S));
  vec4 back = vec4(inked(c1, dLag * max(1.0, 0.13 / max(bandHalfH, 0.02))), lagA * mix(0.68, 1.0, S));

  vec4 outCol = scOver(front, back);
  if (S < 0.5) {
    float g = EDGE * (0.24 + 0.32 * min(sm, 1.0) + 0.45 * fl) * halo(max(dBand, 0.0), 0.09);
    outCol = scOver(outCol, vec4(mix(c0, c2, 0.5 + 0.4 * fl), g));
  }
  return outCol;
}`,
});

/**
 * Iconic retro VCR >> fast-forward double chevron glyph & climbing 4-bar tape counter HUD
 * that snaps into a crisp solid frame-lock indicator on transport stop.
 * c0 is the vivid HUD accent (accent), c1 the bright inner core glint (core), c2 secondary frame tint (primary).
 */
export const transportChevrons = defineShape({
  name: 'transport-chevrons',
  about:
    'Retro VCR >> fast-forward double chevrons and climbing counter pips that snap to a crisp stop bar: ' +
    'c0 HUD accent glyph, c1 bright snap core, c2 secondary pips.',
  params: {
    /** Overall scale of the HUD glyph & pips (0.55..1.7); animate to 0 for clean exit. */
    scale: 1,
    /** 0 during fast-forward scrub (shows >> chevrons), 1 after snap-back (shows crisp PLAY/LOCK bar). */
    locked: 0,
    /** Climbing tape-counter step phase (0..1). */
    stepPhase: 0,
    /** 1 for opaque flat-theme rendering, 0 for soft-lit rendering. */
    solid: 0,
  },
  glsl:
    SCRUB_HELPERS_GLSL +
    `
// Right-pointing solid triangle / chevron SDF centred near origin.
float sdTriRight(vec2 p, float h, float w) {
  float dLeft = -w * 0.5 - p.x;
  float slope = h / max(w, 0.01);
  float dDiag = (abs(p.y) + (p.x - w * 0.5) * slope) / sqrt(1.0 + slope * slope);
  return max(dLeft, dDiag) - 0.012;
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float sc = clamp(p_scale, 0.0, 2.0);
  if (sc <= 0.05) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float lk = clamp(p_locked, 0.0, 1.0);
  float s = 0.27 * sc;

  // Twin >> fast-forward chevrons on left, transitioning cleanly into a crisp STOP/LOCK badge when transport stops.
  float dTri1 = sdTriRight(uv - vec2(-s * 0.88, 0.0), s * 0.68, s * 0.78);
  float dTri2 = sdTriRight(uv - vec2(-s * 0.08, 0.0), s * 0.68, s * 0.78);
  float dFF = min(dTri1, dTri2);
  float dLockBar = sdBoxSc(uv - vec2(-s * 0.48, 0.0), vec2(s * 0.66, s * 0.52), s * 0.08);
  float dGlyph = mix(dFF, dLockBar, lk);

  // Four climbing counter digit pips sitting neatly to the right of the >> glyph.
  float pipW = max(s * 0.19, 1.0 * px);
  float pipH = max(s * 0.50, 1.3 * px);
  float dP1 = sdBoxSc(uv - vec2(s * 0.72, 0.0), vec2(pipW, pipH * (0.48 + 0.52 * step(0.15, p_stepPhase))), s * 0.04);
  float dP2 = sdBoxSc(uv - vec2(s * 1.18, 0.0), vec2(pipW, pipH * (0.48 + 0.52 * step(0.40, p_stepPhase))), s * 0.04);
  float dP3 = sdBoxSc(uv - vec2(s * 1.64, 0.0), vec2(pipW, pipH * (0.48 + 0.52 * step(0.65, p_stepPhase))), s * 0.04);
  float dP4 = sdBoxSc(uv - vec2(s * 2.10, 0.0), vec2(pipW, pipH * (0.48 + 0.52 * step(0.88, p_stepPhase))), s * 0.04);
  float dPips = min(min(dP1, dP2), min(dP3, dP4));

  float d = min(dGlyph, dPips);
  float a = fillw(d, max(s * 0.85, 0.09));

  float glyphMask = 1.0 - smoothstep(-0.008, max(0.015, px), dGlyph);
  float sheen = 1.0 - smoothstep(0.0, s * 0.55, abs(uv.y - s * 0.16));
  vec3 colRgb = mix(c0, c1, clamp(0.10 + 0.26 * sheen * glyphMask + 0.24 * lk * glyphMask, 0.0, 0.72));

  float inkD = d * max(1.0, 0.16 / max(pipW, 0.03));
  vec4 outCol = vec4(inked(colRgb, inkD), a);

  if (S < 0.5) {
    float g = EDGE * (0.34 + 0.36 * lk) * halo(max(d, 0.0), 0.13);
    outCol = scOver(outCol, vec4(mix(c0, c1, 0.45), g));
  }
  return outCol;
}`,
});
