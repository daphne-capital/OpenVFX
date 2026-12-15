// Map ping shapes: a faceted diamond pin marker with a downward point, and a slender vertical light spire.
import { defineShape } from '../core/define.ts';

/**
 * A tactical map-ping marker: an upper faceted diamond with a bold inner accent bevel and bright jewel centre,
 * tapering into a crisp downward pin point whose tip sits at uv.y = -0.84.
 * c0 is the main diamond body, c1 the accent frame and pin tip, c2 the bright centre jewel.
 */
export const pingPin = defineShape({
  name: 'ping-pin',
  about: 'A diamond map-ping icon with a downward pin point: c0 body, c1 accent bezel and tip, c2 centre jewel.',
  params: {
    scale: 1,
    pulse: 0,
    solid: 0,
    bloom: 1,
  },
  thin: '',
  glsl: `
float pingSegDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float pingDiamondSdf(vec2 p, float hw, float hh) {
  vec2 q = abs(p);
  vec2 a = vec2(hw, 0.0);
  vec2 b = vec2(0.0, hh);
  float d = pingSegDist(q, a, b);
  float s = q.x * hh + q.y * hw - hw * hh;
  return s > 0.0 ? d : -d;
}

float pingPinTipSdf(vec2 p, float topW, float topY, float tipY) {
  vec2 q = vec2(abs(p.x), p.y);
  vec2 tip = vec2(0.0, tipY);
  vec2 rim = vec2(topW, topY);
  float dSide = pingSegDist(q, tip, rim);
  float dTop = q.y - topY;
  vec2 e = rim - tip;
  float sideSign = (q.x - tip.x) * e.y - (q.y - tip.y) * e.x;
  float inside = (sideSign <= 0.0 && dTop <= 0.0) ? -1.0 : 1.0;
  float dEdge = q.y > topY && q.x < topW ? abs(dTop) : min(dSide, max(abs(dTop), q.x - topW));
  return inside * (inside < 0.0 ? min(dSide, abs(dTop)) : dEdge);
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.2);
  float sol = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float live = step(mix(0.01, max(0.1, 4.0 * px), sol), sc);

  // Bold upper diamond centred at y = +0.26 * sc, with a crisp slender pin point reaching y = -0.84 * sc.
  vec2 dp = uv - vec2(0.0, 0.26 * sc);
  float hw = 0.66 * sc;
  float hh = 0.56 * sc;
  float dDia = pingDiamondSdf(dp, hw, hh);
  float dTip = pingPinTipSdf(uv, 0.20 * sc, 0.02 * sc, -0.84 * sc);
  float dBody = min(dDia, dTip);

  // Inner accent bevel diamond and hot centre jewel.
  float dAccentOut = pingDiamondSdf(dp, hw * 0.72, hh * 0.72);
  float dCore = pingDiamondSdf(dp, hw * (0.34 + 0.06 * p_pulse), hh * (0.34 + 0.06 * p_pulse));

  float bodyCov = fill(dBody) * live;
  float glowCov = (1.0 - sol) * EDGE * 0.6 * p_bloom * halo(max(dBody, 0.0), 0.14 * sc + 0.02) * live;
  float cover = max(bodyCov, glowCov);

  // Distinct colour zones: c0 outer diamond body, c1 accent inner diamond + pin needle, c2 bright centre jewel.
  float tipMask = (1.0 - smoothstep(-0.04 * sc, 0.06 * sc, uv.y + 0.22 * sc)) * step(dTip, dDia + 0.03 * sc);
  float inAccent = max(fillw(dAccentOut, 0.45 * sc), tipMask);
  float inCore = fillw(dCore, 0.26 * sc);

  vec3 col = mix(c0, c1, clamp(inAccent, 0.0, 1.0));
  col = mix(col, c2, clamp(inCore, 0.0, 1.0));
  col = inked(col, dBody);

  vec3 haloCol = mix(c0, c1, 0.35 + 0.25 * p_pulse);
  vec3 rgb = mix(haloCol, col, clamp(bodyCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A slender vertical line of light rising from the bottom of its quad (uv.y = -0.92) to the top (uv.y = +0.92).
 * In soft themes it fades smoothly into the sky with a glowing mantle; in flat themes (solid = 1) it stays
 * opaque and tapers cleanly into a fine light ray so there is zero see-through paint or dither.
 * c0 is the main light line, c1 the outer mantle / upper beam, c2 the inner core spine and rising scan pulse.
 */
export const pingBeam = defineShape({
  name: 'ping-beam',
  about: 'A thin vertical line of light rising from the bottom of its quad: c0 shaft, c1 outer mantle, c2 rising accent spine.',
  params: {
    width: 0.18,
    grow: 1,
    scan: 1,
    solid: 0,
    bloom: 1,
  },
  thin: 'width',
  glsl: `
vec4 shape(vec2 uv) {
  float sol = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float g = clamp(p_grow, 0.0, 1.0);
  float wBase = max(p_width, 0.0);

  // Beam runs from y = -0.92 (ground contact) up to y = -0.92 + 1.84 * g.
  float h = clamp((uv.y + 0.92) / 1.84, 0.0, 1.0);
  float prog = h / max(g, 1e-4);
  float inRange = step(0.0, uv.y + 0.92) * step(uv.y, -0.92 + 1.84 * g);

  // Slender ray profile: crisp vertical line that gently tapers to a sharp light point at the top.
  float tipTaper = 1.0 - smoothstep(0.62, 1.0, prog);
  float wLocal = wBase * mix(1.0, 0.36, prog) * mix(1.0, tipTaper, 0.45 + 0.55 * sol);
  float basePinch = smoothstep(0.0, 0.03, h);
  wLocal *= mix(0.75, 1.0, basePinch);

  // Signed distance to the slender vertical ray.
  float dy = max(-uv.y - 0.92, uv.y - (-0.92 + 1.84 * g));
  float dx = abs(uv.x) - wLocal;
  float dShaft = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0);

  // Flat themes: stay 100% solid down to pixel width, then cut cleanly (zero ghost, hairline or checker dither).
  float minW = mix(1e-4, max(0.85 * px, 1.0 * PIXEL), sol);
  float live = step(minW, wBase) * step(0.01, g);
  float wFlat = max(wLocal, 0.85 * PIXEL * sol);
  float flatCov = stroke(uv.x, wFlat) * inRange * step(minW, wLocal);

  // Soft vertical fade toward the sky on glowing themes only.
  float softFade = (1.0 - smoothstep(0.58, 1.0, prog)) * smoothstep(0.0, 0.03, h);
  float softCore = fill(dShaft) * mix(softFade, 1.0, 0.22);
  float softHalo = EDGE * 0.62 * p_bloom * halo(max(dShaft, 0.0), wBase * 2.4 + 0.05) * softFade * (1.0 - smoothstep(0.84, 1.0, abs(uv.x)));
  float softCov = max(softCore, softHalo);

  float cover = mix(softCov, flatCov, sol) * live;

  // Rising light pulse travelling upward along the beam (p_scan = 0 holds steady for reduced motion).
  float wavePos = fract(U * 1.8);
  float scanBand = p_scan > 0.01
    ? (1.0 - smoothstep(0.0, 0.18, abs(prog - wavePos))) * p_scan
    : 0.25 * (1.0 - smoothstep(0.0, 0.4, abs(prog - 0.35)));

  // Colour bands: c0 main shaft, c1 upper/outer mantle, c2 bright centre line and rising scan pulse.
  float normX = abs(uv.x) / max(wLocal, 1e-4);
  float mantleT = smoothstep(0.32, 1.05, normX) * 0.6 + smoothstep(0.28, 0.88, prog) * 0.4;
  float spineT = (1.0 - smoothstep(0.15, 0.50, normX)) * (0.55 + 0.45 * scanBand);
  vec3 shaftCol = mix(c0, c1, clamp(mantleT, 0.0, 1.0));
  shaftCol = mix(shaftCol, c2, clamp(spineT + scanBand * 0.5, 0.0, 1.0));

  // Keep toon outline very light on a thin light ray so it reads as light rather than a dark blade.
  float inkD = max(abs(uv.x) - wFlat, dy) * max(1.6, 0.22 / max(wLocal, 1e-4));
  shaftCol = mix(inked(shaftCol, inkD), shaftCol, 0.55 * sol);

  vec3 haloCol = mix(c1, c0, 0.45);
  float bodyRatio = clamp(mix(softCore, flatCov, sol) / max(cover, 1e-4), 0.0, 1.0);
  vec3 rgb = mix(haloCol, shaftCol, bodyRatio);
  return vec4(rgb, cover);
}`,
});
