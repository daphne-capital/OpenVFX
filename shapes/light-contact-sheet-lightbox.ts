// Shapes for light.contact-sheet-lightbox: a backlit milky light-table glass panel with warmup gradient,
// edge falloff and hairline tube flickers, plus a contact-sheet film strip of tiny backlit frames.
import { defineShape } from '../core/define.ts';

/**
 * A backlit milky light-table glass panel (`space: 'view'`): padded inside -1..1 so glow never clips.
 * Warms from deep outer falloff (`c2`) through milky backlit glow (`c0`) to bright core warmth (`c1`),
 * with hairline fluorescent warmup flickers running across the glass.
 */
export const lightboxGlass = defineShape({
  name: 'lightbox-glass',
  about:
    'A backlit milky studio light-table glass panel: c0 milky glass glow, c1 bright core warmth and hairline flickers, ' +
    'c2 shaded bezel and edge falloff. Pass solid: 1 on flat themes.',
  params: {
    /** Warmup progress 0..1 as the bulb climbs to full brightness. */
    warmup: 1,
    /** Warmth and breadth of the inner bright glass illumination (0.2..1.3). */
    warmth: 0.75,
    /** Hairline fluorescent flicker strength (0..1.8). */
    flicker: 0.85,
    /** How steeply brightness falls off toward the corners and bezel (0.2..1.5). */
    falloff: 0.75,
    /** Animation phase in turns for travelling hairline flicker lines. */
    phase: 0,
    /** 1 draws crisp opaque flat-style bands; 0 draws soft backlit milky glass. */
    solid: 0,
  },
  glsl: `
float lbSdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 lbOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float W = clamp(p_warmth, 0.15, 1.5);
  float FL = clamp(p_flicker, 0.0, 2.0);
  float FO = clamp(p_falloff, 0.15, 1.6);
  float WU = clamp(p_warmup, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));

  // Padded light-table frame box (well inside +-0.78 so bloom never clips).
  vec2 outerB = vec2(0.70, 0.64);
  float rimW = max(0.068, mix(0.03, 1.1 * PIXEL, S));
  float dOuter = lbSdBox(uv, outerB, 0.075);
  float dGlass = lbSdBox(uv, outerB - vec2(rimW), 0.035);
  float inOuter = fill(dOuter);
  float inGlass = fill(dGlass);

  // 1. Shaded table bezel & base unlit glass in c2.
  float bezelA = max(inOuter * mix(0.75, 1.0, S), (1.0 - S) * EDGE * 0.65 * halo(max(dOuter, 0.0), 0.11 * W) * edgeFade);
  vec4 col = vec4(c2, clamp(bezelA, 0.0, 1.0));

  // 2. Milky backlit glass illumination in c0 -> c1, shaped by edge falloff and warmup.
  vec2 gn = uv / max(outerB - vec2(rimW), vec2(1e-4));
  float rad = length(gn * vec2(0.88, 0.96));
  float fallMask = clamp(1.0 - pow(rad, 1.55) * (0.35 + 0.55 * FO), 0.0, 1.0);
  float bulbPower = WU * (0.65 + 0.45 * W);
  // Subtle stepped luminance zone in flat themes so falloff and warmth visibly reshape the glass area.
  float glassLum = clamp(fallMask * bulbPower, 0.0, 1.2);
  float midCov = inGlass * mix(clamp(0.35 + 0.65 * glassLum, 0.0, 1.0), step(0.18, glassLum), S);
  vec3 glassC = mix(c2, c0, clamp(0.25 + 0.85 * glassLum, 0.0, 1.0));
  col = lbOver(vec4(glassC, midCov), col);

  // Inner bright milky core pool in c1 (grows visibly with p_warmth and shrinks with p_falloff).
  float coreThresh = clamp(0.70 - 0.24 * W + 0.18 * FO, 0.20, 0.90);
  float coreSoft = smoothstep(coreThresh + 0.20, coreThresh - 0.16, rad) * WU;
  float coreFlat = step(rad, clamp(0.78 - 0.26 * FO + 0.20 * W, 0.18, 0.86)) * step(0.18, WU);
  float coreCov = inGlass * mix(coreSoft * clamp(0.42 + 0.36 * W, 0.0, 0.88), coreFlat, S);
  col = lbOver(vec4(mix(c0, c1, 0.58), clamp(coreCov, 0.0, 1.0)), col);

  // 3. Hairline fluorescent warmup flickers racing across the glass (strong during early warmup, settling calm).
  float flickWindow = sin(clamp(WU * 1.35, 0.0, 1.0) * 3.14159265) * (1.0 - smoothstep(0.72, 0.94, WU));
  float line1 = abs(uv.y - 0.36 * sin(p_phase * TURN * 2.0 + 0.4));
  float line2 = abs(uv.y + 0.28 * cos(p_phase * TURN * 3.0 - 0.8));
  float dFlick = min(line1, line2) - max(0.018 + 0.014 * FL, 0.85 * PIXEL);
  float flickA = inGlass * max(fillw(dFlick, 0.06), (1.0 - S) * EDGE * 0.78 * halo(max(dFlick, 0.0), 0.07)) * flickWindow * clamp(FL * 0.85, 0.0, 1.0);
  col = lbOver(vec4(c1, clamp(flickA, 0.0, 1.0)), col);

  // 4. Crisp outer bezel corner clips in c0/c1 so the light table reads as real studio gear.
  vec2 clipP = abs(uv) - (outerB - vec2(rimW * 0.5));
  float dClip = lbSdBox(clipP, vec2(0.055, 0.032), 0.012);
  float clipA = fillw(dClip, 0.08);
  col = lbOver(vec4(mix(c0, c1, 0.5), clamp(clipA, 0.0, 1.0)), col);

  float inkD = dOuter * max(1.8, 0.07 / max(rimW, max(px, 1e-4)));
  return vec4(inked(col.rgb, inkD), clamp(col.a, 0.0, 1.0));
}`,
});

/**
 * A photographic contact-sheet strip laid across the backlit glass: dark film carrier (`c2`),
 * a row of `p_frames` tiny glowing photo frames (`c0`), and bright sprocket perforations (`c1`).
 */
export const contactFrames = defineShape({
  name: 'contact-frames',
  about:
    'A contact-sheet film strip with tiny backlit frames and sprocket holes: c0 backlit frame windows, ' +
    'c1 sprocket perforations and frame borders, c2 film strip carrier. Pass solid: 1 on flat themes.',
  params: {
    /** Number of tiny frames along the strip (rounded, 2..6). */
    frames: 4,
    /** Backlit brightness showing through the frames (0..1.3). */
    lit: 1,
    /** 1 draws opaque flat-style strip; 0 draws soft backlit film strip. */
    solid: 0,
  },
  glsl: `
float cfSdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 cfOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float N = max(2.0, floor(p_frames + 0.5));
  float LIT = clamp(p_lit, 0.1, 1.4);
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));

  // Film strip carrier band lying horizontally across the light table (opaque enough to read crisply over neon glow).
  vec2 stripB = vec2(0.62, 0.31);
  float dStrip = cfSdBox(uv, stripB, 0.024);
  float inStrip = fill(dStrip);
  vec4 col = vec4(c2, clamp(inStrip * mix(0.88, 1.0, S), 0.0, 1.0));

  // Row of N evenly spaced tiny photo frames inside the strip.
  float innerW = stripB.x * 1.88;
  float cellW = innerW / N;
  float xShift = uv.x + innerW * 0.5;
  float cellIdx = clamp(floor(xShift / max(cellW, 1e-4)), 0.0, N - 1.0);
  float localX = xShift - (cellIdx + 0.5) * cellW;
  vec2 frameHalf = vec2(cellW * 0.36, 0.155);
  float dFrame = cfSdBox(vec2(localX, uv.y), frameHalf, 0.015);
  float inFrame = fillw(dFrame, min(frameHalf.x, frameHalf.y) * 1.4) * inStrip;
  // Subtle backlit exposure tint inside each frame (gentle diagonal horizon vignette so they look like tiny photos).
  float thumbTone = 0.55 + 0.45 * smoothstep(-frameHalf.y, frameHalf.y, uv.y + 0.15 * sin(cellIdx * 2.1 + localX * 6.0));
  vec3 frameC = mix(c0, c1, 0.34 * thumbTone * clamp(LIT, 0.0, 1.0));
  col = cfOver(vec4(frameC, clamp(inFrame * mix(0.9, 1.0, S), 0.0, 1.0)), col);

  // Crisp glowing sprocket perforations along the top & bottom borders of the film strip in c1.
  float sprockCount = N * 2.0;
  float sCell = innerW / sprockCount;
  float sIdx = clamp(floor(xShift / max(sCell, 1e-4)), 0.0, sprockCount - 1.0);
  float sLocalX = xShift - (sIdx + 0.5) * sCell;
  vec2 sPos = vec2(sLocalX, abs(uv.y) - 0.235);
  float dSprock = cfSdBox(sPos, vec2(min(sCell * 0.28, 0.054), 0.038), 0.008);
  float sprockA = inStrip * max(fillw(dSprock, 0.08), (1.0 - S) * EDGE * 0.7 * halo(max(dSprock, 0.0), 0.05) * edgeFade);
  col = cfOver(vec4(c1, clamp(sprockA, 0.0, 1.0)), col);

  // Bold bright highlight rail along the top & bottom strip edge in c1.
  float dEdge = abs(abs(uv.y) - (stripB.y - 0.022)) - max(0.022, 0.85 * PIXEL);
  float edgeA = inStrip * fillw(dEdge, 0.06) * mix(0.78, 1.0, S);
  col = cfOver(vec4(c1, clamp(edgeA, 0.0, 1.0)), col);

  // Crisp narrow ink outline around the film strip on outlined themes.
  return vec4(inked(col.rgb, dStrip * 2.2), clamp(col.a, 0.0, 1.0));
}`,
});
