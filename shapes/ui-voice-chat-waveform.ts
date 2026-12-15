// Custom WGSL-portable shapes for ui.voice-chat-waveform ("Lobby Speech Bars Rising"):
// 1) voiceBarRail: slim lobby cradle rail & slot ticks underneath the speech bars
// 2) lobbySpeechBars: evenly spaced vertical speech-level equalizer bars rising with voice cadence
// 3) speechPeakCaps: suspended peak-hold ticks hovering above each bar before sliding back down
// All animated terms use integer harmonics of TAU * U so every 2 s loop is 100% seamless.
import { defineShape } from '../core/define.ts';

const SPEECH_ENVELOPE_GLSL = `
// Deterministic multi-syllable speech level (0.10..0.96) for bar index idx in [0..N-1] at loop phase u.
// Uses pure integer harmonics of TAU so u and u+1 match exactly.
float speechBarLevel(float idx, float N, float u, float cycles, float phase, float calm) {
  const float TAU = 6.2831853;
  float t = (idx + 0.5) / max(N, 1.0);
  // Vocal formant arch: central speech bands carry more energy while edges dip lower.
  float arch = 0.46 + 0.54 * sin(t * 3.14159265);
  float c = max(1.0, floor(cycles + 0.5));
  float a = u * c * TAU;
  // Spoken syllable envelope + lively per-bar formant peaks and valleys.
  float syll = 0.48 + 0.34 * sin(a + phase * TAU) + 0.18 * sin(a * 2.0 - 1.2 + phase * 4.3);
  float band = 0.5 + 0.5 * sin(a * 2.0 + idx * 1.37 + phase * 7.1) * 0.62
                   + 0.5 * cos(a * 1.0 - idx * 0.89 + phase * 3.7) * 0.38;
  // Expressive vocal punch with deeper valleys so suspended peak-hold caps stand out cleanly.
  float raw = clamp(arch * (0.18 + 0.88 * syll) * (0.22 + 0.92 * band), 0.0, 1.0);
  float punch = pow(raw, 1.15);
  float level = mix(0.10, 0.96, punch);
  // Reduced-motion mode: calm gentle wave that stays readable without rapid bouncing.
  float gentle = mix(0.22, 0.68, arch * (0.58 + 0.42 * sin(u * TAU + t * 3.14159265 + phase * TAU)));
  return mix(level, gentle, clamp(calm, 0.0, 1.0));
}
`;

/**
 * Slim lobby HUD baseline rail and bracket ticks sitting beneath the speech bar row.
 * c0 is the main cradle rail (secondary), c1 the active speech-level center strip (primary),
 * and c2 the outer end-cap accents (accent).
 */
export const voiceBarRail = defineShape({
  name: 'voice-bar-rail',
  about:
    'A sleek lobby HUD baseline cradle and tick rail sitting under the speech bars: ' +
    'c0 rail body, c1 lit voice-activity strip, c2 end-cap bracket accents.',
  params: {
    /** Number of bar slots ticked along the rail (6..18). */
    bars: 12,
    /** Horizontal half-span of the rail in uv units. */
    span: 0.88,
    /** Speech cadence cycles per loop period (1..4). */
    cycles: 2,
    /** Constant per-play phase (0..1). */
    phase: 0,
    /** 1 for reduced-motion calm pulse. */
    calm: 0,
    /** 1 for opaque flat-theme rendering, 0 for soft-lit rendering. */
    solid: 0,
  },
  glsl: `
float railBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 railOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

vec4 shape(vec2 uv) {
  const float TAU = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float N = clamp(floor(p_bars + 0.5), 6.0, 18.0);
  float span = clamp(p_span, 0.4, 0.94);
  float c = max(1.0, floor(p_cycles + 0.5));
  float pulse = 0.55 + 0.45 * sin(U * c * TAU + p_phase * TAU);
  float act = mix(pulse, 0.65 + 0.2 * sin(U * TAU + p_phase * TAU), clamp(p_calm, 0.0, 1.0));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Horizontal baseline bar + left/right upturned UI bracket ears.
  // Clamp railH and cap halo radius so the rail never touches its quad border even while shrinking.
  float railH = min(0.24, max(0.15, 0.85 * px));
  float dRail = railBox(uv - vec2(0.0, -0.06), vec2(span, railH), 0.065);
  float dLeft = railBox(uv - vec2(-span - 0.02, 0.12), vec2(0.04, 0.26), 0.02);
  float dRight = railBox(uv - vec2(span + 0.02, 0.12), vec2(0.04, 0.26), 0.02);
  float d = min(dRail, min(dLeft, dRight));

  float a = fill(d);
  float xNorm = abs(uv.x) / max(span, 0.01);

  // Active illuminated core strip breathing outward from center along the rail.
  float activeSpan = 0.35 + 0.62 * act;
  float strip = (1.0 - smoothstep(activeSpan - 0.12, activeSpan + 0.04, xNorm)) *
                (1.0 - smoothstep(0.05, 0.18, abs(uv.y - (-0.02))));

  // Subtle slot ticks aligned under each speech bar.
  float cellX = ((uv.x / (2.0 * span)) + 0.5) * N;
  float tickD = abs(fract(cellX) - 0.5);
  float tickMask = step(0.0, cellX) * step(cellX, N) * (1.0 - smoothstep(0.12, 0.24, tickD)) *
                   step(-0.04, uv.y) * step(uv.y, 0.18);

  // End-cap bracket accents in c2.
  float capMask = 1.0 - smoothstep(-0.01, 0.03, min(dLeft, dRight));

  vec3 colRgb = mix(c0, c1, clamp(strip * 0.85 + tickMask * 0.45, 0.0, 0.95));
  colRgb = mix(colRgb, c2, capMask * 0.9);

  float inkD = d * max(1.0, 0.10 / max(railH, 0.05));
  vec4 outCol = vec4(inked(colRgb, inkD), a);

  if (S < 0.5) {
    float g = EDGE * (0.28 + 0.32 * act) * halo(max(d, 0.0), 0.14);
    outCol = railOver(outCol, vec4(mix(c1, c2, capMask * 0.6), g));
  }
  return outCol;
}`,
});

/**
 * Row of evenly spaced vertical speech-level bars rising upward from a clean baseline.
 * c0 is the lower base colour (primary), c1 the mid-level body colour (secondary),
 * and c2 the loud upper crest colour (accent).
 */
export const lobbySpeechBars = defineShape({
  name: 'lobby-speech-bars',
  about:
    'A row of vertical voice-chat level bars rising from a shared baseline: ' +
    'c0 base level, c1 mid voice body, c2 loud upper bar tips.',
  params: {
    /** Number of vertical bars in the row (6..18, rounded). */
    bars: 12,
    /** Fractional gap between neighbouring bars (0.12..0.5). */
    gap: 0.28,
    /** Speech cadence cycles per loop period (1..4, rounded). */
    cycles: 2,
    /** Constant per-play speech phase (0..1). */
    phase: 0,
    /** 1 for reduced-motion calm mode, 0 for active speech. */
    calm: 0,
    /** Height collapse scale (1 active -> 0 collapsed cleanly down into the baseline rail). */
    level: 1,
    /** 1 for opaque flat-theme rendering, 0 for soft-lit rendering. */
    solid: 0,
  },
  glsl:
    SPEECH_ENVELOPE_GLSL +
    `
vec4 barsOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float N = clamp(floor(p_bars + 0.5), 6.0, 18.0);
  float gap = clamp(p_gap, 0.1, 0.55);
  float gain = clamp(p_level, 0.0, 1.0);
  if (gain <= 0.02) return vec4(0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Active bar span inside quad: x in [-0.88, 0.88], y rises from yBot = -0.82 up to yMax = +0.76.
  float span = 0.88;
  float yBot = -0.82;
  float maxH = 1.58;
  float cellW = (2.0 * span) / N;

  // Map fragment x to its nearest bar slot index so SDF is smooth across cell boundaries.
  float uCell = (uv.x + span) / cellW;
  float idx = clamp(floor(uCell), 0.0, N - 1.0);
  float barCenterX = -span + (idx + 0.5) * cellW;
  // Guarantee at least one clear gap pixel between neighbouring bars on pixel themes so bars never fuse.
  float wantedW = 0.5 * cellW * (1.0 - gap);
  float maxPixW = max(0.5 * cellW - 0.62 * PIXEL, 0.42 * PIXEL);
  float barHalfW = PIXEL > 0.0 ? min(max(wantedW, 0.52 * PIXEL), maxPixW) : wantedW;

  float level = speechBarLevel(idx, N, U, p_cycles, p_phase, p_calm) * gain;
  float barH = max(0.04, maxH * level);
  float barCenterY = yBot + 0.5 * barH;

  // Rounded vertical capsule/bar SDF.
  float rad = min(barHalfW * 0.45, 0.045);
  vec2 q = abs(uv - vec2(barCenterX, barCenterY)) - vec2(barHalfW, 0.5 * barH) + vec2(rad);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;

  // Small detail fillw keeps thin bars crisp on soft themes too.
  float a = fillw(d, max(barHalfW * 2.4, 0.08));

  // Vertical colour climb from c0 (primary base) -> c1 (secondary mid) -> c2 (accent loud upper third).
  float hNorm = clamp((uv.y - yBot) / maxH, 0.0, 1.0);
  float inBarH = clamp((uv.y - yBot) / max(barH, 0.01), 0.0, 1.0);
  // Step bands slightly crisper on flat themes so each level zone pops in toon and pixel.
  float midT = mix(smoothstep(0.24, 0.62, hNorm), step(0.34, hNorm), S * 0.65);
  float hiT = mix(smoothstep(0.56, 0.84, hNorm), step(0.64, hNorm), S * 0.65);
  vec3 barCol = mix(c0, c1, midT);
  barCol = mix(barCol, c2, hiT);

  // Subtle horizontal LED-meter notch grooves across the bars for crisp UI voice-meter texture.
  float segPos = fract(hNorm * 8.0);
  float segGroove = (1.0 - smoothstep(0.0, max(0.09, px * 3.5), min(segPos, 1.0 - segPos))) * (1.0 - S * 0.45);
  barCol = mix(barCol, c1, segGroove * 0.35);

  // Bright tip sheen right at the top cap of each rising bar.
  float tipSheen = smoothstep(0.82, 1.0, inBarH);
  barCol = mix(barCol, c2, tipSheen * 0.55);

  // Scale ink distance inversely for thin bars so toon outlines frame every bar without turning it all-ink.
  float inkD = d * max(1.0, 0.075 / max(barHalfW, 0.015));
  vec4 outCol = vec4(inked(barCol, inkD), a);

  if (S < 0.5) {
    float g = EDGE * (0.34 + 0.32 * level) * halo(max(d, 0.0), max(barHalfW * 1.4, 0.06));
    outCol = barsOver(outCol, vec4(barCol, g));
  }
  return outCol;
}`,
});

/**
 * Suspended peak-hold caps hovering above every speech bar, holding each bar's recent highest
 * level for a moment before sliding cleanly back down.
 * c0 is the bright peak cap core (core), c1 the accented cap rim (accent), c2 the fallback tint (primary).
 */
export const speechPeakCaps = defineShape({
  name: 'speech-peak-caps',
  about:
    'Peak-hold tick caps hovering above each speech bar, holding the recent highest level before dropping: ' +
    'c0 bright cap core, c1 accented cap rim, c2 base bar tint.',
  params: {
    /** Number of vertical bars in the row (6..18, rounded). */
    bars: 12,
    /** Fractional gap between neighbouring bars (0.12..0.5). */
    gap: 0.28,
    /** Speech cadence cycles per loop period (1..4, rounded). */
    cycles: 2,
    /** How long each cap holds its peak before sliding down (0.15..2). */
    hold: 1,
    /** Constant per-play speech phase (0..1). */
    phase: 0,
    /** 1 for reduced-motion calm mode, 0 for active speech. */
    calm: 0,
    /** Height collapse scale (1 active -> 0 dropped cleanly onto the baseline rail). */
    level: 1,
    /** 1 for opaque flat-theme rendering, 0 for soft-lit rendering. */
    solid: 0,
  },
  glsl:
    SPEECH_ENVELOPE_GLSL +
    `
vec4 capOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float N = clamp(floor(p_bars + 0.5), 6.0, 18.0);
  float gap = clamp(p_gap, 0.1, 0.55);
  float hold = clamp(p_hold, 0.1, 2.2);
  float gain = clamp(p_level, 0.0, 1.0);
  if (gain <= 0.04) return vec4(0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float span = 0.88;
  float yBot = -0.82;
  float maxH = 1.58;
  float cellW = (2.0 * span) / N;

  float uCell = (uv.x + span) / cellW;
  float idx = clamp(floor(uCell), 0.0, N - 1.0);
  float barCenterX = -span + (idx + 0.5) * cellW;
  float wantedW = 0.5 * cellW * (1.0 - gap) * 1.04;
  float maxPixW = max(0.5 * cellW - 0.62 * PIXEL, 0.42 * PIXEL);
  float capHalfW = PIXEL > 0.0 ? min(max(wantedW, 0.52 * PIXEL), maxPixW) : wantedW;

  // Compute true peak-hold by sampling 6 recent instants with a gentle gravity drop-off.
  // Bounded <= 6 iterations, pure function of U, seamless across the loop seam.
  float dt = hold * 0.046;
  float dropPerStep = 0.048 / max(hold, 0.25);
  float peakLvl = 0.0;
  for (int k = 0; k < 6; k++) {
    float fk = float(k);
    float past = speechBarLevel(idx, N, U - fk * dt, p_cycles, p_phase, p_calm);
    peakLvl = max(peakLvl, past - fk * dropPerStep);
  }
  float curLvl = speechBarLevel(idx, N, U, p_cycles, p_phase, p_calm);
  // Cap always floats slightly above the live bar tip, sliding down toward the baseline as gain collapses.
  float capY = yBot + (maxH * max(peakLvl, curLvl) + 0.08) * gain;
  float capHalfH = max(0.036, 0.85 * px) * clamp(gain * 1.8, 0.0, 1.0);

  float rad = min(capHalfH * 0.65, 0.022);
  vec2 q = abs(uv - vec2(barCenterX, capY)) - vec2(capHalfW, capHalfH) + vec2(rad);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;

  float a = fillw(d, max(capHalfW * 2.2, 0.08));
  float suspended = clamp((peakLvl - curLvl) * 4.5, 0.0, 1.0);
  // Crisp bright core in the center, accented rim when suspended at a fresh peak.
  float edgeT = smoothstep(0.0, capHalfW, abs(uv.x - barCenterX));
  vec3 capCol = mix(c0, c1, clamp(0.32 + 0.45 * edgeT + 0.25 * suspended, 0.0, 0.92));

  float inkD = d * max(1.0, 0.09 / max(capHalfH, 0.02));
  vec4 outCol = vec4(inked(capCol, inkD), a);

  if (S < 0.5) {
    float g = EDGE * (0.45 + 0.45 * suspended) * halo(max(d, 0.0), 0.085);
    outCol = capOver(outCol, vec4(mix(c0, c1, 0.5), g));
  }
  return outCol;
}`,
});
