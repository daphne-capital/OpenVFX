// Shapes for tech.light-ring-visor: curved panoramic visor shell, concentric photonic light rings, and visor HUD scan sweep.
// All cyclic shader terms read U (0..1) with integer cycle counts per period so sustained loops close with zero seam.
import { defineShape } from '../core/define.ts';

/**
 * Curved panoramic sci-fi visor shell (object part).
 * Arched top brow, aerodynamic swept cheeks, subtle central nose-bridge notch, illuminated bevel rim and glass sheen.
 * c0: visor lens body (secondary); c1: luminous bevel rim & brow trim (primary); c2: specular glass glint & temple accents (core).
 */
export const visorShell = defineShape({
  name: 'visor-shell',
  about:
    'A curved wrap-around sci-fi visor shield with arched brow, nose-bridge contour, luminous rim and specular sheen: c0 visor lens, c1 rim trim, c2 specular glint.',
  params: {
    /** Horizontal half-width of the visor inside the quad (uv units, ~0.80). */
    halfW: 0.82,
    /** Vertical height scale inside the quad (uv units, ~0.88). */
    height: 0.88,
    /** Rim bevel thickness in uv units. */
    rimW: 0.042,
    /** Pulse modulation amplitude (0..2). */
    pulse: 1,
    /** Constant per-play random offset 0..1. */
    phase: 0,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
    /** Opening progress 0..1 (unfolds horizontally from center). */
    open: 1,
    /** Standing activity 1..0 (scaled to 0 by close.p on stop). */
    settle: 1,
  },
  thin: 'rimW',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  float act = clamp(p_settle, 0.0, 1.0);
  float vis = op * act;
  if (vis <= mix(0.02, 0.12, S)) return vec4(0.0);

  float W = max(0.06, p_halfW * mix(0.18, 1.0, op) * mix(0.28, 1.0, act));
  float H = max(0.08, p_height * mix(0.68, 1.0, op) * mix(0.45, 1.0, act));
  float rad = min(0.07 * H, W * 0.35);

  // Sleek wrap-around panoramic sci-fi visor contour:
  // Wide arched brow, tapered aerodynamic temple wings, deep cheek sweep, and a crisp nose-bridge cutout at x = 0.
  float nx = clamp(abs(uv.x) / max(W, 0.05), 0.0, 1.35);
  float wingTaper = smoothstep(0.56, 1.02, nx);
  float topY = H * (0.46 - 0.08 * nx * nx - 0.16 * wingTaper);
  float botY = H * (-0.42 + 0.14 * nx * nx + 0.25 * exp(-nx * nx * 24.0) + 0.18 * wingTaper);
  float midY = 0.5 * (topY + botY);
  float halfH = max(rad + 0.015, 0.5 * (topY - botY));

  float dx = abs(uv.x) - max(0.01, W - rad);
  float dy = abs(uv.y - midY) - max(0.01, halfH - rad);
  float dVisor = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0) - rad;

  float body = fill(dVisor);

  // Luminous outer bevel rim tracing the curved visor perimeter.
  float pulseWave = 0.5 - 0.5 * cos(TURN * U);
  float pulseBoost = 1.0 + 0.18 * clamp(p_pulse, 0.0, 2.0) * pulseWave;
  float rimW = max(p_rimW * mix(0.55 + 0.45 * vis, vis, S), mix(0.0, 0.72 * PIXEL * step(0.18, vis), S));
  float dRim = abs(dVisor + rimW * 0.44) - rimW * 0.5;
  float rimMask = fillw(dRim, max(rimW * 1.4, 0.04));

  // Subtle curved inner brow highlight & angled glass reflection stripes placed cleanly on the visor side wings
  // so they give curved glass depth without crossing over the central light ring.
  float browGlow = (1.0 - smoothstep(0.0, 0.18 * H, abs(uv.y - (topY - 0.06 * H)))) * (1.0 - smoothstep(0.58, 0.96, nx));
  float wingMask = smoothstep(0.36, 0.52, nx) * (1.0 - smoothstep(0.82, 0.96, nx));
  float diag = (abs(uv.x) - 0.58 * W) * 0.85 - (uv.y - midY) * 0.55 + 0.025 * sin((U + p_phase) * TURN);
  float glintBand = (1.0 - smoothstep(0.025, mix(0.075, 0.036, S), abs(diag))) * wingMask;
  float spec = clamp(glintBand * 0.65 + browGlow * 0.42, 0.0, 1.0);
  float specFlat = step(0.40, spec);

  // Deeper rich visor lens tint so the bright central light ring pops with crisp contrast in every theme.
  float scanLines = mix(0.92 + 0.08 * sin(uv.y * 92.0), 1.0, S);
  float vGrad = clamp((uv.y - botY) / max(topY - botY, 0.05), 0.0, 1.0);
  vec3 deepGlass = c0 * mix(0.64, 0.72, S);
  vec3 glassCol = mix(deepGlass, mix(c0, c1, 0.30), mix(vGrad * 0.55, step(0.72, vGrad) * 0.45, S)) * scanLines;
  glassCol = mix(glassCol, c2, mix(spec * 0.55, specFlat * 0.62, S));

  // Temple hardware indicator notches on left & right visor wings.
  float templeX = abs(abs(uv.x) - W * 0.80);
  float templeY = abs(uv.y - midY);
  float dTemple = max(templeX - W * 0.055, templeY - 0.024 * H);
  float templeMask = fillw(dTemple, 0.05) * step(dVisor, 0.0);

  // Rim colour glows hotter along the brow arch and pulses gently.
  vec3 rimCol = mix(c1, c2, mix(clamp(0.24 + 0.44 * browGlow + 0.18 * pulseWave * clamp(p_pulse, 0.0, 2.0), 0.0, 1.0), step(0.45, browGlow) * 0.70, S));

  vec3 surfaceCol = mix(glassCol, rimCol, clamp(rimMask + templeMask * 0.85, 0.0, 1.0));
  surfaceCol = mix(surfaceCol, c2, templeMask * 0.45);

  // Soft styles: translucent tinted visor glass with bright rim and soft outer aura.
  // Flat styles: 100% solid opaque visor body (zero semi-transparent ghost or dither).
  float glassA = body * mix(0.68 * vis, 1.0, S);
  float rimA = rimMask * mix(min(1.0, (0.96 * pulseBoost) * vis), 1.0, S);
  float boxMask = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float haloA = (1.0 - S) * EDGE * 0.38 * halo(max(dVisor, 0.0), rimW * 2.2 + 0.035) * boxMask * vis * pulseBoost;

  float cover = max(max(glassA, rimA), haloA);
  float inkD = dVisor * max(1.0, 0.09 / max(rimW, 0.02));
  vec3 inkedSurface = inked(surfaceCol, inkD);
  vec3 finalRgb = mix(c1, inkedSurface, clamp(max(body, rimMask) / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Hero photonic light ring assembly projected across the visor center.
 * Supports 1..3 concentric luminous light rings, rotating telemetry dial notches, and twin equatorial wing light rails.
 * c0: primary light ring body (primary); c1: hot inner filament core (core); c2: telemetry dial ticks & segmented inner arc (accent).
 */
export const visorLightRing = defineShape({
  name: 'visor-light-ring',
  about:
    'Concentric photonic visor light rings with hot inner filament, rotating telemetry ticks and flanking equatorial wing bars: c0 main ring, c1 hot filament, c2 ticks and secondary arcs.',
  params: {
    /** Main outer ring radius in uv units (~0.52). */
    radius: 0.52,
    /** Number of concentric light rings (1..3, rounded). */
    rings: 2,
    /** Base stroke width of the main light ring in uv units. */
    width: 0.068,
    /** Whole turns per period (-2..2, rounded). */
    spin: 1,
    /** Breathing pulse strength (0..2). */
    pulse: 1,
    /** Horizontal wing-bar reach factor relative to radius (~1.55). */
    wingSpan: 1.55,
    /** Constant per-play phase offset 0..1. */
    phase: 0,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft glow. */
    solid: 0,
    /** Opening progress 0..1. */
    open: 1,
    /** Standing activity 1..0 (scaled down to 0 by close.p). */
    settle: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  float act = clamp(p_settle, 0.0, 1.0);
  float vis = op * act;
  if (vis <= mix(0.02, 0.24, S)) return vec4(0.0);

  float count = clamp(floor(p_rings + 0.5), 1.0, 3.0);
  float spin = floor(p_spin + 0.5);
  float ph = fract(p_phase);
  float pulseAmt = clamp(p_pulse, 0.0, 2.0);
  float pulseWave = 0.5 - 0.5 * cos(TURN * U);
  float breathR = 1.0 + 0.055 * pulseAmt * (pulseWave - 0.5);
  float breathW = 1.0 + 0.16 * pulseAmt * pulseWave;

  float R = p_radius * mix(0.28, 1.0, op) * mix(0.74, 1.0, act) * breathR;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = mix(0.002, max(0.028, 0.72 * px), S);
  float baseW = p_width * breathW * mix(0.55 + 0.45 * vis, 0.25 + 0.75 * vis, S);
  float wMain = max(baseW, mix(0.0, 0.80 * PIXEL * step(0.26, vis), S));
  if (wMain <= minW) return vec4(0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // 1) Main hero continuous photonic light ring (always present, bold and unmistakable).
  float dMain = abs(r - R) - wMain * 0.5;
  float dMin = dMain;
  float bestW = wMain;
  // Kind: 0 = main ring (c0/c1), 1 = inner/accent ring (c2/c0), 2 = telemetry ticks (c2), 3 = wing bars (c0/c2).
  float kind = 0.0;
  float coreFrac = clamp(1.0 - abs(r - R) / max(wMain * 0.42, 0.004), 0.0, 1.0);

  // 2) Inner concentric rings (rings >= 2 and rings >= 3), well-separated from the main ring with rotating optical gaps.
  for (int i = 1; i < 3; i++) {
    float fi = float(i);
    if (fi < count) {
      float ri = R * (fi < 1.5 ? 0.63 : 0.35);
      float wi = max(wMain * (fi < 1.5 ? mix(0.66, 0.86, S) : mix(0.54, 0.70, S)), mix(0.0, 0.76 * PIXEL * step(0.26, vis), S));
      if (wi > minW) {
        float dir = fi < 1.5 ? 1.0 : -1.0;
        float rotA = ang - (U * spin * dir + ph + fi * 0.25) * TURN;
        float segs = fi < 1.5 ? 3.0 : 2.0;
        float segPhase = abs(fract(rotA / TURN * segs) - 0.5) * 2.0;
        float dRing = abs(r - ri) - wi * 0.5;
        float dGap = (0.12 - segPhase) * (ri * TURN / (segs * 2.0));
        float di = max(dRing, dGap);
        if (di < dMin) {
          dMin = di;
          bestW = wi;
          kind = 1.0;
          coreFrac = clamp(1.0 - abs(r - ri) / max(wi * 0.34, 0.004), 0.0, 1.0);
        }
      }
    }
  }

  // 3) Subtle rotating telemetry ticks tucked tightly around the outer rim so the ring silhouette stays sleek inside the visor.
  float tickRot = ang - (U * spin + ph) * TURN;
  float nTicks = 8.0;
  float sector = fract(tickRot / TURN * nTicks + 0.5) - 0.5;
  float arcDist = abs(sector) * (R * TURN / nTicks);
  float isCardinal = step(abs(fract(tickRot / TURN * 4.0 + 0.5) - 0.5), 0.14);
  float tickHalfW = mix(wMain * 0.26, wMain * 0.38, isCardinal);
  float tickIn = R + wMain * 0.54;
  float tickOut = tickIn + mix(wMain * 0.48, wMain * 0.82, isCardinal);
  float dTickR = max(tickIn - r, r - tickOut);
  float dTick = max(dTickR, arcDist - tickHalfW);
  if (dTick < dMin) {
    dMin = dTick;
    bestW = tickHalfW * 2.0;
    kind = 2.0;
    coreFrac = isCardinal * 0.45;
  }

  // 4) Sleek horizontal equatorial visor wing light bars anchoring the ring left & right across the visor.
  float wingIn = R + wMain * 0.78;
  float wingOut = min(0.92, R * p_wingSpan);
  if (wingOut > wingIn + 0.02) {
    float wingHalfH = max(wMain * mix(0.42, 0.62, S), minW * 0.70);
    float ax = abs(uv.x);
    float dWingX = max(wingIn - ax, ax - wingOut);
    float dWingY = abs(uv.y) - wingHalfH;
    float dWing = max(dWingX, dWingY);
    if (dWing < dMin) {
      dMin = dWing;
      bestW = wingHalfH * 2.0;
      kind = 3.0;
      coreFrac = clamp(1.0 - abs(uv.y) / max(wingHalfH * 0.50, 0.004), 0.0, 1.0) * mix(0.65, 0.35, S);
    }
  }

  float body = fillw(dMin, max(bestW * 1.35, 0.035));

  // Colour mapping: bold primary + hot core main light ring; vivid accent inner ring, ticks and visor wing rails.
  vec3 baseCol = c0;
  float hotScale = 1.0;
  if (kind > 0.5 && kind < 1.5) {
    baseCol = c2;
    hotScale = mix(0.55, 0.28, S);
  } else if (kind >= 1.5 && kind < 2.5) {
    baseCol = c2;
    hotScale = mix(0.45, 0.20, S);
  } else if (kind >= 2.5) {
    baseCol = mix(c2, c0, mix(0.22, 0.08, S));
    hotScale = mix(0.55, 0.22, S);
  }
  float hotMix = mix(coreFrac * (0.76 + 0.20 * pulseAmt * pulseWave), step(0.50, coreFrac) * 0.85, S) * hotScale;
  vec3 col = mix(baseCol, c1, clamp(hotMix, 0.0, 1.0));

  float boxMask = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));
  float haloR = bestW * (2.5 + 0.35 * pulseAmt * pulseWave) + 0.045;
  float haloA = (1.0 - S) * EDGE * 0.66 * halo(max(dMin, 0.0), haloR) * boxMask * vis;

  float bodyA = body * mix(min(1.0, vis * (0.95 + 0.1 * pulseAmt * pulseWave)), 1.0, S);
  float cover = max(bodyA, haloA);
  float inkD = dMin * max(1.0, 0.11 / max(bestW, 0.018));
  vec3 bodyInked = inked(col, inkD);
  vec3 finalRgb = mix(baseCol, bodyInked, clamp(bodyA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Visor HUD scan sweep beam & flanking curved side reticle brackets.
 * Sweeps smoothly back and forth across the curved visor envelope; when sweeps == 0, holds steady flanking brackets.
 * c0: holographic scan beam (accent); c1: hot leading scan filament (core); c2: curved side reticle brackets (primary).
 */
export const visorScanSweep = defineShape({
  name: 'visor-scan-sweep',
  about:
    'A visor HUD horizontal scan sweep beam with flanking curved targeting brackets: c0 scan beam, c1 leading filament, c2 side brackets.',
  params: {
    /** Horizontal half-width matching the visor interior (uv units). */
    halfW: 0.78,
    /** Vertical height scale matching the visor interior (uv units). */
    height: 0.84,
    /** Stroke thickness of scan line and brackets in uv units. */
    width: 0.036,
    /** Whole horizontal sweep cycles per period (0..2, rounded; 0 leaves steady side brackets). */
    sweeps: 1,
    /** Constant per-play phase offset 0..1. */
    phase: 0,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft glow. */
    solid: 0,
    /** Opening progress 0..1. */
    open: 1,
    /** Standing activity 1..0 (scaled to 0 by close.p). */
    settle: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  float act = clamp(p_settle, 0.0, 1.0);
  float vis = op * act;
  if (vis <= mix(0.02, 0.24, S)) return vec4(0.0);

  float W = max(0.08, p_halfW * mix(0.35, 1.0, op));
  float H = max(0.08, p_height * mix(0.75, 1.0, op));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = mix(0.002, max(0.018, 0.55 * px), S);
  float w = max(p_width * mix(0.55 + 0.45 * vis, vis, S), mix(0.0, 0.72 * PIXEL * step(0.18, vis), S));
  if (w <= minW) return vec4(0.0);

  // Inner visor clip contour (matches updated visorShell, inset slightly so scan and brackets sit cleanly inside the visor).
  float nx = clamp(abs(uv.x) / max(W, 0.05), 0.0, 1.35);
  float wingTaper = smoothstep(0.56, 1.02, nx);
  float topY = H * (0.39 - 0.07 * nx * nx - 0.14 * wingTaper);
  float botY = H * (-0.35 + 0.13 * nx * nx + 0.22 * exp(-nx * nx * 24.0) + 0.16 * wingTaper);
  float midY = 0.5 * (topY + botY);
  float halfH = max(0.04, 0.5 * (topY - botY));
  float dClip = max(abs(uv.x) - W * 0.94, abs(uv.y - midY) - halfH);

  // 1) Flanking curved side targeting brackets [   ] on left & right wings of the visor.
  float bw = w * mix(1.0, 1.45, S);
  float bx = W * 0.72;
  float bh = halfH * 0.80;
  float ax = abs(uv.x);
  float curveShift = 0.045 * W * ((uv.y - midY) / max(bh, 0.05)) * ((uv.y - midY) / max(bh, 0.05));
  float dBrkV = max(abs(ax - (bx - curveShift)) - bw * 0.62, abs(uv.y - midY) - bh);
  // Top & bottom inward-pointing bracket lips.
  float lipX = max((bx - W * 0.13) - ax, ax - (bx - curveShift + bw * 0.62));
  float dBrkLip = max(lipX, abs(abs(uv.y - midY) - bh) - bw * 0.58);
  float dBracket = max(min(dBrkV, dBrkLip), dClip);

  float dMin = dBracket;
  float isScan = 0.0;
  float hotCore = 0.0;

  // 2) Sweeping curved vertical HUD scan beam (active when sweeps >= 1).
  float sweeps = clamp(floor(p_sweeps + 0.5), 0.0, 2.0);
  if (sweeps > 0.5) {
    float ph = fract(p_phase);
    float scanPhase = (U * sweeps + ph) * TURN;
    float scanX = sin(scanPhase) * W * 0.76;
    // Slight parabolic bow to follow the curvature of the visor glass.
    float bow = 0.05 * W * ((uv.y - midY) / max(halfH, 0.05)) * ((uv.y - midY) / max(halfH, 0.05));
    float beamX = scanX - bow * sign(cos(scanPhase) + 0.001);
    float scanW = bw * 1.28;
    float dBeam = max(abs(uv.x - beamX) - scanW * 0.5, dClip);
    if (dBeam < dMin) {
      dMin = dBeam;
      isScan = 1.0;
      hotCore = clamp(1.0 - abs(uv.x - beamX) / max(scanW * 0.42, 0.004), 0.0, 1.0);
    }
  }

  float body = fillw(dMin, max(bw * 1.4, 0.035));
  vec3 brkCol = mix(c0, c2, mix(0.28, 0.12, S));
  vec3 scanCol = mix(c0, c1, mix(hotCore * 0.78, step(0.55, hotCore) * 0.45, S));
  vec3 col = mix(brkCol, scanCol, isScan);

  float boxMask = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float haloA = (1.0 - S) * EDGE * 0.56 * halo(max(dMin, 0.0), w * 2.4 + 0.035) * boxMask * vis;

  float bodyA = body * mix(vis * mix(0.88, 0.96, isScan), 1.0, S);
  float cover = max(bodyA, haloA);
  float inkD = dMin * max(1.0, 0.11 / max(w, 0.018));
  vec3 bodyInked = inked(col, inkD);
  vec3 finalRgb = mix(col, bodyInked, clamp(bodyA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
