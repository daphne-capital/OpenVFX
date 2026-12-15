// Shapes for vehicle.bmx-race-gate-drop: the dropping slatted start gate frame and the horizontal green launch beacon flash.
import { defineShape } from '../core/define.ts';

/**
 * A mechanical BMX start gate frame snapping flat onto its hinge line.
 * c0 is the top rail and bright steel frame, c1 is the lower hinge and mid slats, c2 is the release pin latches and whip highlight.
 */
export const gateSlam = defineShape({
  name: 'bmx-gate-slam',
  about: 'A slatted steel start gate bar snapping down onto its bottom hinge with spring-whip streaks and release pin latches.',
  params: { drop: 0, slats: 6, whip: 0.8, pins: 6, fade: 1 },
  thin: 'fade',
  glsl: `float sdGateBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  float f = clamp(p_fade, 0.0, 1.0);
  if (f <= 0.015) return vec4(0.0);

  float px = max(PIXEL, 0.008);
  float hy = -0.44;
  float gw = 0.70;
  float drop = clamp(p_drop, 0.0, 1.0);
  float topY = mix(0.58, hy + 0.12, drop);
  float midY = 0.5 * (hy + topY);
  float halfH = max(0.02, 0.5 * (topY - hy));
  // As the gate slams forward toward the track, the top rail foreshortens and widens slightly in perspective.
  float topW = gw * (0.94 + 0.10 * drop);

  // Horizontal bars: top rail, bottom hinge bar, and mid structural brace.
  float railH = max(0.064 * f, 0.85 * PIXEL);
  float hingeH = max(0.058 * f, 0.85 * PIXEL);
  float braceH = max(0.028 * f, 0.6 * PIXEL);
  float dTop = sdGateBox(vec2(uv.x, uv.y - topY), vec2(topW, railH));
  float dBot = sdGateBox(vec2(uv.x, uv.y - hy), vec2(gw, hingeH));
  float dMid = sdGateBox(vec2(uv.x, uv.y - midY), vec2(mix(gw, topW, 0.5), braceH));

  // Vertical steel slats across the gate span, slightly fanning as the top rail tips forward.
  float nSlats = clamp(floor(p_slats + 0.5), 3.0, 10.0);
  float heightT = clamp((uv.y - hy) / max(topY - hy, 0.05), 0.0, 1.0);
  float spanAtY = mix(gw, topW, heightT);
  float stepX = (2.0 * spanAtY) / max(nSlats - 1.0, 1.0);
  float sIdx = clamp(floor((uv.x + spanAtY) / stepX + 0.5), 0.0, nSlats - 1.0);
  float slatX = -spanAtY + sIdx * stepX;
  float slatW = max(0.044 * f * clamp(6.0 / nSlats, 0.62, 1.25), 0.72 * PIXEL);
  float dSlat = sdGateBox(vec2(uv.x - slatX, uv.y - midY), vec2(slatW, halfH));

  // Release pin latch brackets along the bottom hinge bar.
  float nPins = clamp(floor(p_pins + 0.5), 2.0, 10.0);
  float pinSpan = gw * 1.66;
  float pinStep = pinSpan / max(nPins - 1.0, 1.0);
  float pIdx = clamp(floor((uv.x + pinSpan * 0.5) / pinStep + 0.5), 0.0, nPins - 1.0);
  float pinX = -pinSpan * 0.5 + pIdx * pinStep;
  float dLatch = sdGateBox(
    vec2(uv.x - pinX, uv.y - (hy - 0.025)),
    vec2(max(0.054 * f * clamp(6.0 / nPins, 0.65, 1.15), 0.75 * PIXEL), max(0.105 * f, 0.9 * PIXEL))
  );

  float dFrame = min(min(dTop, dBot), min(dSlat, dMid));
  float dSolid = min(dFrame, dLatch);

  // Colouring: c0 on the upper frame and rails, c1 on lower depth/hinge, c2 on latches and hot leading top bar.
  vec3 frameCol = mix(c1, c0, smoothstep(0.08, 0.85, heightT));
  float topHi = 1.0 - smoothstep(0.0, railH * 1.2, abs(uv.y - (topY + railH * 0.2)));
  frameCol = mix(frameCol, c2, topHi * 0.52 * step(abs(uv.x), topW));
  float isLatch = step(dLatch, dFrame + 0.004);
  vec3 solidCol = mix(frameCol, c2, isLatch);

  // Keep toon ink outline proportional so thin slats never turn all black.
  float inkScale = max(1.0, 0.085 / max(slatW, 0.015));
  float solidA = fillw(dSolid, 0.28) * step(0.55 * px, railH);
  vec3 inkedSolid = inked(solidCol, dSolid * inkScale);

  // Spring-whip motion trail behind the dropping top rail.
  float whip = clamp(p_whip, 0.0, 1.0) * f;
  float trailTop = mix(topY, 0.66, clamp(whip * 1.18, 0.0, 1.0));
  float whipA = 0.0;
  vec3 whipCol = mix(c0, c2, 0.55);
  if (whip > 0.03 && trailTop > topY + 0.04) {
    float vt = clamp((uv.y - topY) / max(trailTop - topY, 0.02), 0.0, 1.0);
    float inSpan = step(topY, uv.y) * step(uv.y, trailTop) * step(abs(uv.x), topW);
    if (EDGE > 0.2) {
      // Soft themes: luminous spring-whip arc sheet with vertical rib streaks.
      float slatBand = 0.52 + 0.48 * smoothstep(slatW * 2.5, slatW * 0.4, abs(uv.x - slatX));
      float edgeFade = smoothstep(topW, topW * 0.82, abs(uv.x));
      whipA = inSpan * pow(1.0 - vt, 1.55) * whip * 0.65 * slatBand * edgeFade;
    } else {
      // Flat themes: crisp solid comic speed lines rising behind each slat, zero muddy fade.
      float streakH = max(0.025, 0.52 * (trailTop - topY) * (0.65 + 0.35 * hash21(vec2(sIdx, 3.0))));
      float streakW = max(slatW * 0.56 * (1.0 - 0.55 * vt), 0.6 * PIXEL);
      float dStreak = sdGateBox(vec2(uv.x - slatX, uv.y - (topY + streakH)), vec2(streakW, streakH));
      whipA = fillw(dStreak, 0.15) * step(0.16, whip) * step(0.6 * px, streakW);
    }
  }

  float haloA = EDGE * 0.45 * f * halo(max(dSolid, 0.0), 0.12);
  float a = max(max(solidA, whipA), haloA);
  vec3 col = mix(whipCol, inkedSolid, smoothstep(0.05, 0.55, solidA));
  if (solidA < 0.05 && whipA < 0.05) {
    col = mix(c0, c2, 0.4);
  }
  return vec4(col, a);
}`,
});

/**
 * A crisp horizontal launch-signal flash across the start gate line with three beacon star flares.
 * c0 is the launch green body, c1 is the hot core, c2 is the outer flare accent.
 */
export const launchBeacon = defineShape({
  name: 'bmx-launch-beacon',
  about: 'A wide horizontal start-gate launch flash with twin side beacons and a bright centre diamond flare.',
  params: { open: 1, thick: 1, flare: 1 },
  thin: 'thick',
  glsl: `float sdDiamond(vec2 p, vec2 r) {
  vec2 q = abs(p) / max(r, vec2(0.001));
  return (q.x + q.y - 1.0) * min(r.x, r.y);
}

vec4 shape(vec2 uv) {
  float th = clamp(p_thick, 0.0, 1.0);
  if (th <= 0.02) return vec4(0.0);

  float px = max(PIXEL, 0.008);
  float span = max(0.08, 0.94 * clamp(p_open, 0.0, 1.0));
  float xFrac = clamp(abs(uv.x) / span, 0.0, 1.0);
  float barHalfH = max(0.105 * th * (1.0 - 0.72 * pow(xFrac, 1.45)), 0.001);
  vec2 bq = abs(uv) - vec2(span, barHalfH);
  float dBar = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0);

  // Centre launch diamond beacon plus left/right gate post beacons.
  float fl = clamp(p_flare, 0.1, 1.45) * th;
  float dCenter = sdDiamond(uv, vec2(0.24 * fl, 0.46 * fl));
  float postX = span * 0.72;
  vec2 sideP = vec2(abs(uv.x) - postX, uv.y);
  float dSides = sdDiamond(sideP, vec2(0.15 * fl, 0.30 * fl));

  float dAll = min(dBar, min(dCenter, dSides));
  float dCore = min(
    sdDiamond(uv, vec2(0.12 * fl, 0.24 * fl)),
    length(max(abs(uv) - vec2(span * 0.76, max(barHalfH * 0.42, 0.001)), 0.0))
      + min(max(abs(uv.x) - span * 0.76, abs(uv.y) - max(barHalfH * 0.42, 0.001)), 0.0)
  );

  float inkScale = max(1.0, 0.1 / max(barHalfH, 0.015));
  float fillA = fillw(dAll, 0.25) * step(0.6 * px, max(barHalfH, 0.18 * fl));
  float haloA = EDGE * 0.68 * th * halo(max(dAll, 0.0), 0.24 * th + 0.04);
  float a = max(fillA, haloA);

  float coreMix = clamp(1.0 - smoothstep(-0.02, 0.05, dCore), 0.0, 1.0);
  float wingMix = smoothstep(0.35, 0.92, xFrac);
  vec3 bodyCol = mix(c0, c2, wingMix * 0.42);
  vec3 col = mix(bodyCol, c1, coreMix * 0.85);
  return vec4(inked(col, dAll * inkScale), a);
}`,
});
