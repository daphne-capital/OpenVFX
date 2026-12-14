// Shapes for a tactical/biometric scanner sweep: the sweeping bright line/ring (`scanBeam`), the revealed
// fading grid behind it (`scanGrid`), subtle framing corner brackets (`scanFrame`), and the target-acquisition
// diamond ping (`scanPing`).
import { defineShape } from '../core/define.ts';

/**
 * Bright leading scanner line (or expanding floor ring when `radial >= 0.5`) with a soft trailing band.
 * `pos` sweeps 0..1 across the scanned area; `band` is the trailing wash width; `gain` fades entry/exit cleanly.
 * c0 is the hot leading scan line, c1 the bright primary wash, c2 the deeper trailing edge.
 */
export const scanBeam = defineShape({
  name: 'scan-beam',
  about: 'A bright sweeping scan line or expanding radar ring with a trailing band of light.',
  params: {
    pos: 0.5,
    band: 0.24,
    radial: 0,
    gain: 1,
    bloom: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  float isRadial = step(0.5, p_radial);
  float gain = clamp(p_gain, 0.0, 1.0);
  float bandW = max(p_band, 0.04);

  // Linear coordinates: sweep left-to-right across [-0.82, 0.82] inside a [-0.82, 0.82] vertical window.
  float linCoord = (uv.x / 0.82 + 1.0) * 0.5;
  float linBounds = (1.0 - smoothstep(0.84, 0.92, abs(uv.x))) * (1.0 - smoothstep(0.78, 0.88, abs(uv.y)));

  // Radial coordinates: expanding ring from 0 to 0.84 inside the quad.
  float r = length(uv);
  float radCoord = r / 0.84;
  float radBounds = 1.0 - smoothstep(0.84, 0.94, r);

  float coord = mix(linCoord, radCoord, isRadial);
  float bounds = mix(linBounds, radBounds, isRadial);
  float live = step(0.005, gain) * bounds;

  // Distance to the sharp leading front (in uv units).
  float distUv = abs(coord - p_pos) * mix(1.64, 0.84, isRadial);
  float lag = p_pos - coord;
  float inTrail = step(0.0, lag) * (1.0 - smoothstep(0.0, bandW, lag));

  // Sharp leading scanline (keeps at least 1 art pixel thick in pixel themes).
  float lineW = max(mix(0.022, 0.032, 1.0 - EDGE), PIXEL * 0.85) * (0.45 + 0.55 * gain);
  float leadA = fillw(distUv - lineW, max(lineW * 2.2, 0.04)) * live;
  float coreA = fillw(distUv - lineW * 0.45, max(lineW * 1.4, 0.03)) * live;

  // Trailing band behind the scanline: smooth soft gradient on glowing themes, clean crisp ribbon on flat themes.
  float softTrail = pow(inTrail, 1.5) * 0.68 * live;
  float haloA = EDGE * p_bloom * 0.65 * halo(max(distUv - lineW, 0.0), 0.14) * live;
  float softA = clamp(max(leadA, max(softTrail, haloA)) * gain, 0.0, 1.0);
  vec3 softRgb = mix(c2, c1, clamp(pow(inTrail, 0.7) * 0.8 + leadA, 0.0, 1.0));
  softRgb = mix(softRgb, c0, clamp(coreA + leadA * 0.45, 0.0, 1.0));

  // Flat themes: crisp solid leading bar (c0) + narrower solid secondary trailing band (c2), zero translucent ghost.
  float flatBandW = bandW * 0.36 * gain;
  float flatTrailBand = fillw(abs(lag - flatBandW * 0.5) - flatBandW * 0.5, max(flatBandW * 0.4, 0.03)) * step(0.0, lag) * live;
  float flatTrailA = flatTrailBand * step(0.2, gain);
  float flatA = max(leadA * step(0.08, gain), flatTrailA);
  vec3 flatRgb = mix(c2, mix(c1, c0, clamp(coreA + leadA * 0.45, 0.0, 1.0)), clamp(leadA, 0.0, 1.0));

  float isSoft = step(0.2, EDGE);
  return vec4(mix(flatRgb, softRgb, isSoft), mix(flatA, softA, isSoft));
}`,
});

/**
 * Thin geometric scanner grid that lights up over everything the scan front has passed (`front` 0..1)
 * and fades cleanly over 0.4 s (`fade` 1 -> 0) after the sweep crosses. Supports both square linear sweep
 * (`radial < 0.5`) and circular floor grid (`radial >= 0.5`).
 * c0 is the bright freshly-scanned grid & intersection ticks, c1 the steady revealed grid, c2 the cooling tail.
 */
export const scanGrid = defineShape({
  name: 'scan-grid',
  about: 'A thin tech grid that lights up over everything a scanner sweep passes and fades cleanly behind it.',
  params: {
    front: 0.5,
    fade: 1,
    cells: 6,
    radial: 0,
    gain: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float isRadial = step(0.5, p_radial);
  float gain = clamp(p_gain, 0.0, 1.0);
  float fadeVal = clamp(p_fade, 0.0, 1.0);
  float cells = max(2.0, floor(p_cells + 0.5));

  float linCoord = (uv.x / 0.82 + 1.0) * 0.5;
  float linMask = (1.0 - smoothstep(0.80, 0.87, abs(uv.x))) * (1.0 - smoothstep(0.80, 0.87, abs(uv.y)));

  float r = length(uv);
  float radCoord = r / 0.84;
  float radMask = 1.0 - smoothstep(0.82, 0.90, r);

  float coord = mix(linCoord, radCoord, isRadial);
  float mask = mix(linMask, radMask, isRadial);

  // Everything behind p_front is revealed; brightest right behind the sweeping beam, holding visibly across
  // the entire scanned zone, then fading smoothly out over 0.4 s as p_fade falls from 1 to 0.
  float lag = p_front - coord;
  float revealed = step(0.0, lag) * smoothstep(0.0, 0.03, lag);
  float fresh = step(0.0, lag) * (1.0 - smoothstep(0.0, 0.24, lag));
  float persistence = mix(0.58, 1.0, fresh) * revealed;
  // Slightly staggered fade from the oldest scanned side (coord=0) toward the newest side (coord=1).
  float wipe = clamp((fadeVal * 1.35) - (1.0 - coord) * 0.35, 0.0, 1.0);
  float vis = persistence * wipe * mask * gain;

  // Cartesian grid lines in [-0.82, 0.82] with crisp cross-ticks at intersections.
  vec2 g = (uv / 0.82) * cells * 0.5;
  vec2 cellPos = abs(fract(g + 0.5) - 0.5);
  float cellUv = 1.64 / cells;
  float dx = cellPos.x * cellUv;
  float dy = cellPos.y * cellUv;
  float dLine = min(dx, dy);
  float dNode = max(dx, dy);

  // Soft themes: crisp glowing thin mesh + bright intersection nodes + subtle freshly-scanned wash.
  float lineW = max(0.009, 0.056 / cells);
  float lineSoft = fillw(dLine - lineW, max(lineW * 2.4, 0.024));
  float nodeSoft = fillw(dNode - lineW * 2.5, max(lineW * 2.8, 0.032));
  float cellWash = 0.14 * fresh * wipe;
  float softA = clamp((max(lineSoft * 0.86, nodeSoft) + cellWash) * vis, 0.0, 1.0);
  vec3 softRgb = mix(c2, c1, clamp(wipe * 0.75 + 0.25, 0.0, 1.0));
  softRgb = mix(softRgb, c0, clamp(fresh * 0.65 + nodeSoft * 0.42, 0.0, 1.0));

  // Flat themes (toon & pixel): solid-alpha grid lines that thin down and wipe away cleanly (no grey ghost or checkerboard).
  float flatW = max(lineW * 1.35, PIXEL * 0.55) * mix(0.45, 1.0, wipe);
  float lineFlat = fillw(dLine - flatW, max(flatW * 1.3, 0.018)) * step(0.22, vis);
  float nodeFlat = fillw(dNode - flatW * 2.1, max(flatW * 1.6, 0.022)) * step(0.26, vis);
  float rawFlat = max(lineFlat, nodeFlat);
  float flatA = PIXEL > 0.0 ? step(0.35, rawFlat) * step(0.22, vis) : rawFlat;
  vec3 flatRgb = mix(c2, c1, clamp(fresh * 0.65 + wipe * 0.35, 0.0, 1.0));
  flatRgb = mix(flatRgb, c0, clamp(nodeFlat * 0.65 + fresh * 0.35, 0.0, 1.0));

  float isSoft = step(0.2, EDGE);
  return vec4(mix(flatRgb, softRgb, isSoft), mix(flatA, softA, isSoft));
}`,
});

/**
 * Four crisp tactical corner brackets framing the scan box (or 4 outer compass arcs on radial floor scans).
 * Shrinks cleanly to 0 width at the end so flat themes never leave a ghost.
 */
export const scanFrame = defineShape({
  name: 'scan-frame',
  about: 'Four corner reticle brackets or radial compass ticks framing a scanner sweep.',
  params: {
    width: 0.028,
    radial: 0,
    open: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float w = max(p_width, 0.0);
  float open = clamp(p_open, 0.0, 1.0);
  float isRadial = step(0.5, p_radial);
  float live = step(0.003, w) * step(0.02, open);

  // Linear corner L-brackets around +/-0.84.
  vec2 q = abs(uv);
  float arm = 0.24 * open;
  float edge = 0.84;
  float dH = max(abs(q.y - edge) - w, max(edge - arm - q.x, q.x - edge - w));
  float dV = max(abs(q.x - edge) - w, max(edge - arm - q.y, q.y - edge - w));
  float dBox = min(dH, dV);

  // Radial outer compass arcs on the 4 diagonals.
  float r = length(uv);
  float ang = abs(fract((atan(uv.y, uv.x) / 1.5707963) + 0.5) - 0.5) * 1.5707963;
  float dArc = max(abs(r - 0.86) - w, (ang - 0.26 * open) * 0.86);

  float d = mix(dBox, dArc, isRadial);
  float bound = 1.0 - smoothstep(0.90, 0.97, max(q.x, q.y));
  float a = max(fillw(d, max(w * 2.0, 0.04)), EDGE * 0.55 * halo(max(d, 0.0), 0.08)) * live * bound;
  vec3 rgb = mix(c1, c0, clamp(fillw(d + w * 0.35, max(w * 1.4, 0.03)) * 0.32, 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Target-acquisition diamond ping at the end of a scanner sweep: a crisp solid diamond centre with
 * an expanding hollow diamond echo that snaps cleanly to 0 width.
 */
export const scanPing = defineShape({
  name: 'scan-ping',
  about: 'A small glowing target diamond with an expanding hollow diamond echo ping.',
  params: {
    core: 0.36,
    echo: 0.55,
    echoWidth: 0.1,
    bloom: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  float m = abs(uv.x) + abs(uv.y);
  float bound = 1.0 - smoothstep(0.88, 0.98, m);

  float cSize = max(p_core, 0.0);
  float dCore = m - cSize;
  float coreLive = step(0.015, cSize);
  float coreA = fillw(dCore, max(cSize * 0.42, 0.06)) * coreLive * bound;
  float innerA = fillw(dCore + cSize * 0.42, max(cSize * 0.32, 0.05)) * coreLive * bound;

  float ew = max(p_echoWidth, 0.0);
  float ewEff = ew > 0.004 ? max(ew, PIXEL * 0.95) : 0.0;
  float dEcho = abs(m - p_echo) - ewEff * 0.5;
  float echoLive = step(0.004, ew) * step(0.02, p_echo);
  float echoA = fillw(dEcho, max(ewEff * 1.8, 0.05)) * echoLive * bound;

  float dMin = min(dCore + (1.0 - coreLive) * 9.0, dEcho + (1.0 - echoLive) * 9.0);
  float haloA = EDGE * p_bloom * 0.72 * halo(max(dMin, 0.0), 0.18) * bound * max(coreLive, echoLive);

  vec3 coreCol = inked(mix(c1, c0, clamp(innerA * 1.15, 0.0, 1.0)), dCore);
  vec3 echoCol = mix(c2, c1, 0.88);
  float bodyA = max(coreA, echoA);
  vec3 bodyCol = mix(echoCol, coreCol, clamp(coreA / max(bodyA, 1e-4), 0.0, 1.0));
  float a = max(bodyA, haloA);
  vec3 rgb = mix(c1, bodyCol, clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
