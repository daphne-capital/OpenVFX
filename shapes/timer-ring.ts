// Shapes for buff.timer-ring: a slim circular gauge track with crisp clock ticks, a bold clockwise-draining arc
// that shifts into a pulsing warning colour, and a bright diamond-orb head bead riding the draining tip.
import { defineShape } from '../core/define.ts';

/**
 * The circular dial track behind a draining timer ring, with optional radial clock ticks around its outer rim.
 * c0 is the dial track rail, c1 the clock tick marks, c2 subtle inner trim. When solid is 1 (flat themes), both
 * the slim rail and outer ticks draw opaque at least one art pixel wide, and vanish cleanly once thinned near zero.
 */
export const timerTrack = defineShape({
  name: 'timer-track',
  about: 'A slim circular timer track with radial clock ticks around its rim; c0 track rail, c1 tick marks, c2 inner trim.',
  params: { radius: 0.72, width: 0.056, ticks: 4, tickLen: 0.125, tickW: 0.044, fill: 0.64, solid: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float hw = p_width * 0.5;
  float dr = r - p_radius;
  float dRing = abs(dr) - hw;

  float hasTicks = step(0.5, p_ticks);
  float stepA = 6.2831853 / max(p_ticks, 1.0);
  float ang = atan(uv.x, uv.y + 1e-6);
  float idx = floor(ang / stepA + 0.5);
  float ca = idx * stepA;
  float sn = sin(ca);
  float cs = cos(ca);
  vec2 tp = vec2(uv.x * cs - uv.y * sn, uv.x * sn + uv.y * cs);
  float thw = max(p_tickW * 0.5, 0.55 * PIXEL * step(0.008, p_tickW));
  float thl = max(p_tickLen * 0.5, 0.75 * PIXEL * step(0.008, p_tickLen));
  // Ticks extend cleanly outward from the track so they remain crisp markers even under a thick active arc.
  vec2 tb = abs(tp - vec2(0.0, p_radius + p_tickLen * 0.55)) - vec2(thw, thl);
  float dTick = length(max(tb, 0.0)) + min(max(tb.x, tb.y), 0.0);

  // Keep a crisp 1-art-pixel rail in pixel themes while standing, and cut cleanly to 0 as close thins width toward 0.
  float ringVis = step(0.006, hw);
  float tickVis = hasTicks * step(0.006, min(p_tickW * 0.5, p_tickLen * 0.5));
  float ringMask = (p_solid > 0.5
    ? stroke(dr, max(hw, 0.6 * PIXEL))
    : fillw(dRing, max(hw * 2.5, 0.07))) * ringVis;
  float tickMask = fillw(dTick, max(p_tickLen * 1.4, 0.1)) * tickVis;

  float edgeFade = 1.0 - smoothstep(0.86, 0.98, r);
  float softGlow = (1.0 - p_solid) * EDGE * 0.36 * halo(max(dRing, 0.0), hw * 2.5 + 0.035) * edgeFade * ringVis;
  float tickGlow = (1.0 - p_solid) * EDGE * 0.45 * halo(max(dTick, 0.0), p_tickW * 1.6 + 0.03) * edgeFade * tickVis;

  float ringA = max(ringMask * mix(p_fill, 1.0, p_solid), softGlow);
  float tickA = max(tickMask, tickGlow);
  float a = max(ringA, tickA);

  float inkRing = dRing * max(1.0, 0.14 / max(hw, 1e-4));
  float inkTick = dTick * max(1.0, 0.10 / max(thw, 1e-4));
  vec3 ringRgb = inked(mix(c0, c2, 0.14 * (1.0 - clamp(abs(dr) / max(hw, 1e-4), 0.0, 1.0))), inkRing);
  vec3 tickRgb = inked(c1, inkTick);
  float pickTick = clamp(tickMask + (1.0 - ringMask) * step(ringA, tickA), 0.0, 1.0);
  vec3 rgb = mix(ringRgb, tickRgb, pickTick);
  return vec4(rgb, a);
}`,
});

/**
 * A bold clockwise-draining ring arc with smooth rounded caps (exact arc SDF, no angular seam).
 * p_left is the remaining share (1 full circle down to 0 empty), draining clockwise from 12 o'clock.
 * c0 is the normal colour, c1 the warning colour (blended by p_warn), and c2 the hot inner highlight.
 */
export const timerArc = defineShape({
  name: 'timer-arc',
  about: 'A clockwise-draining timer arc with rounded caps; c0 normal, c1 warning, c2 hot core.',
  params: { radius: 0.72, width: 0.108, left: 1, warn: 0, pulse: 0, bloom: 1, solid: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float rem = clamp(p_left, 0.0, 1.0);
  float r = length(uv);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = smoothstep(0.0, 0.015, rem);
  float hw = p_width * 0.5 * (1.0 + 0.42 * p_pulse) * vis;

  float midAng = (1.0 - 0.5 * rem) * 6.2831853;
  float cm = cos(midAng);
  float sm = sin(midAng);
  vec2 q = vec2(abs(uv.x * cm - uv.y * sm), uv.x * sm + uv.y * cm);
  float ap = rem * 3.14159265;
  vec2 sc = vec2(sin(ap), cos(ap));
  float fullCircle = step(0.997, rem);
  float capSide = step(q.y * sc.x, q.x * sc.y) * (1.0 - fullCircle);
  float dCenter = mix(abs(r - p_radius), length(q - sc * p_radius), capSide);
  float drawHw = max(hw, 0.75 * PIXEL * step(0.008, hw));
  float d = dCenter - drawHw;

  float cw = fract(atan(uv.x, uv.y + 1e-6) / 6.2831853);
  float startCw = 1.0 - rem;
  float along = clamp((cw - startCw) / max(rem, 0.001), 0.0, 1.0);
  float nearHead = (1.0 - smoothstep(0.0, 0.28, along)) * (1.0 - smoothstep(0.94, 1.0, rem));

  vec3 baseRgb = mix(c0, c1, p_warn);
  float ridge = 1.0 - clamp(dCenter / max(drawHw, 1e-4), 0.0, 1.0);
  // Crisp inner highlight ridge makes the active arc pop cleanly off the slim track in both soft and flat themes.
  float ridgeCore = mix(smoothstep(0.55, 0.92, ridge) * 0.48, ridge * 0.48, EDGE);
  float hotMix = clamp(ridgeCore + nearHead * 0.32 + p_pulse * 0.42, 0.0, 0.85);
  vec3 fillRgb = mix(baseRgb, c2, hotMix);
  float inkD = d * max(1.0, 0.11 / max(drawHw, 1e-4));
  vec3 inkedRgb = inked(fillRgb, inkD);

  float body = fillw(d, max(drawHw * 2.4, 0.08)) * step(0.008, hw) * step(0.45 * px, drawHw);
  float edgeFade = 1.0 - smoothstep(0.86, 0.98, r);
  float glowAmt = (1.0 - p_solid) * EDGE * p_bloom * (0.6 + 0.4 * p_pulse) * halo(max(d, 0.0), hw * 2.8 + 0.05) * edgeFade * vis;
  float a = max(body, glowAmt);
  vec3 outRgb = mix(baseRgb, inkedRgb, clamp(body / max(a, 0.0001), 0.0, 1.0));
  return vec4(outRgb, a);
}`,
});

/**
 * The bright pointer bead riding the moving draining tip of the timer ring: a crisp orb with a four-point
 * sparkle glint. Sized with generous room inside its quad so even strong warning pulses never touch the quad border.
 * c0 is its accent body, c1 its hot core, c2 its warning tint.
 */
export const timerDot = defineShape({
  name: 'timer-dot',
  about: 'A bright pointer bead with a crisp glint for the draining head of a timer ring; c0 body, c1 core, c2 warning.',
  params: { radius: 0.32, warn: 0, pulse: 0, solid: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rad = p_radius * (1.0 + 0.28 * p_pulse);
  float dOrb = r - rad;
  vec2 auv = abs(uv);
  float glintR = rad * 1.44;
  float dStar = (auv.x + auv.y + 1.35 * min(auv.x, auv.y) - glintR) * 0.55;
  float d = min(dOrb, dStar);

  float body = fillw(d, max(rad * 1.8, 0.12)) * step(0.55 * px, rad);
  float edgeFade = 1.0 - smoothstep(0.72, 0.95, r);
  float glowAmt = (1.0 - p_solid) * EDGE * (0.72 + 0.28 * p_pulse) * halo(max(d, 0.0), 0.34) * edgeFade;
  float a = max(body, glowAmt);

  vec3 baseRgb = mix(c0, c2, p_warn);
  float hot = 1.0 - smoothstep(0.0, max(rad * 0.78, 0.04), r);
  vec3 rgb = mix(baseRgb, c1, clamp(hot * 0.88 + p_pulse * 0.22, 0.0, 0.94));
  float inkD = d * max(1.0, 0.13 / max(rad, 1e-4));
  vec3 inkedRgb = inked(rgb, inkD);
  vec3 outRgb = mix(baseRgb, inkedRgb, clamp(body / max(a, 0.0001), 0.0, 1.0));
  return vec4(outRgb, a);
}`,
});
