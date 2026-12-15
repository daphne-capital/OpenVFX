// Clockwise chest gauge shapes for mana restoration: a ticked backing track and a filling arc with a bright head.
import { defineShape } from '../core/define.ts';

/**
 * The backing gauge frame around the chest: a crisp circle in c0 with evenly spaced radial tick marks in c1.
 * On flat themes (bloom 0) it stays solid and leaves by thinning `width` and `tickLen` to 0.
 */
export const manaTrack = defineShape({
  name: 'mana-track',
  about: 'A circular gauge track in c0 with cardinal tick marks in c1. Thin width and tickLen to 0 to close cleanly.',
  params: { radius: 0.72, width: 0.068, ticks: 4, tickLen: 0.13, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float hw = p_width * 0.5;
  // Keep at least one art pixel wide in pixel themes while active, then disappear cleanly as width approaches 0.
  float shown = step(0.008, p_width);
  float drawW = max(hw, max(0.68 * PIXEL, 0.92 * px * step(EDGE, 0.2)));
  float dRing = abs(r - p_radius) - drawW;
  float ringFill = fill(dRing) * shown;

  // Evenly spaced radial tick marks around the track, anchored at 12 o'clock.
  float hasTicks = step(0.5, p_ticks) * step(0.01, p_tickLen) * shown;
  float nTicks = max(1.0, floor(p_ticks + 0.5));
  float sector = 6.2831853 / nTicks;
  float a = atan(uv.x, uv.y);
  float ta = floor(a / sector + 0.5) * sector;
  vec2 ty = vec2(sin(ta), cos(ta));
  vec2 tx = vec2(cos(ta), -sin(ta));
  vec2 tp = vec2(abs(dot(uv, tx)), dot(uv, ty) - p_radius);
  float tickW = max(drawW * 0.9, 0.65 * PIXEL);
  float tickH = max(p_tickLen * 0.5, 0.7 * PIXEL);
  vec2 td = abs(tp) - vec2(tickW, tickH);
  float dTick = length(max(td, 0.0)) + min(max(td.x, td.y), 0.0);
  float tickFill = fillw(dTick, max(p_tickLen * 2.4, 0.18)) * hasTicks;

  float dAll = hasTicks > 0.5 ? min(dRing, dTick) : dRing;
  float solidA = max(ringFill, tickFill);
  float bloomA = EDGE * p_bloom * 0.45 * halo(max(dAll, 0.0), p_width * 2.2 + 0.05) * (1.0 - smoothstep(0.88, 1.0, r)) * shown;
  float cover = max(solidA, bloomA);

  // Scale ink outline gently on thin tracks so toon themes keep a vivid coloured body instead of pure ink.
  float inkD = dAll * max(1.0, 0.15 / max(drawW, 1e-4));
  vec3 baseRgb = mix(c0, c1, clamp(tickFill * 0.85, 0.0, 1.0));
  vec3 solidRgb = inked(baseRgb, inkD);
  vec3 finalRgb = mix(c0, solidRgb, clamp(solidA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * A clockwise radial fill gauge starting at 12 o'clock. Uses an exact signed distance to the arc so there is no
 * angular seam, shades from c1 along the filled tail into c0 toward the leading edge, and carries a bright c2 head
 * orb and completion pulse.
 */
export const manaGauge = defineShape({
  name: 'mana-gauge',
  about: 'A ring that fills clockwise from 12 o\'clock, shaded c1 to c0 with a bright c2 head orb and lock-in pulse.',
  params: { radius: 0.72, width: 0.14, fill: 0, head: 0.11, pulse: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float hw = p_width * 0.5;
  float f = clamp(p_fill, 0.0, 1.0);

  // Exact signed distance to a clockwise circular arc from 12 o'clock (+y) across angle f * TAU.
  float halfA = f * 3.14159265;
  vec2 ey = vec2(sin(halfA), cos(halfA));
  vec2 ex = vec2(cos(halfA), -sin(halfA));
  vec2 q = vec2(abs(dot(uv, ex)), dot(uv, ey));
  vec2 sc = vec2(sin(halfA), cos(halfA));
  float dCenter = (sc.y * q.x < sc.x * q.y) ? abs(length(q) - p_radius) : length(q - p_radius * sc);
  float dFull = abs(r - p_radius);
  dCenter = mix(dCenter, dFull, smoothstep(0.992, 0.999, f));
  float drawW = max(hw, max(0.68 * PIXEL, 0.92 * px * step(EDGE, 0.2)));
  float dArc = dCenter - drawW;

  float shown = smoothstep(0.002, 0.018, f) * step(0.008, p_width);
  float arcFill = fill(dArc) * shown;
  float arcBloom = EDGE * p_bloom * 0.6 * halo(max(dArc, 0.0), p_width * 1.85 + 0.05) * (1.0 - smoothstep(0.88, 1.0, r)) * shown;

  // Smooth progress along the arc (0 at 12 o'clock start, 1 at leading edge) measured from the arc's midpoint
  // so there is no angular wrap across the 12 o'clock start cap, blending smoothly once the ring closes.
  float rel = atan(dot(uv, ex), dot(uv, ey));
  float arcAlong = clamp((rel + halfA) / max(2.0 * halfA, 0.001), 0.0, 1.0);
  float cw = mod(atan(uv.x, uv.y), 6.2831853) / 6.2831853;
  float along = mix(arcAlong, 0.5 + 0.5 * sin(cw * 6.2831853), smoothstep(0.95, 1.0, f));

  // Bright leading head orb riding the tip of the clockwise fill.
  float headA = f * 6.2831853;
  vec2 headPos = p_radius * vec2(sin(headA), cos(headA));
  float headR = max(p_head, 0.93 * PIXEL);
  float dHead = length(uv - headPos) - headR;
  float headShown = smoothstep(0.005, 0.03, f) * step(0.008, p_head);
  float headFill = fillw(dHead, max(headR * 2.5, 0.18)) * headShown;
  float headBloom = EDGE * p_bloom * 0.85 * halo(max(dHead, 0.0), headR * 2.3 + 0.08) * (1.0 - smoothstep(0.88, 1.0, r)) * headShown;

  float solidA = max(arcFill, headFill);
  float bloomA = max(arcBloom, headBloom);
  float cover = max(solidA, bloomA);

  vec3 arcCol = mix(c1, c0, smoothstep(0.12, 0.86, along));
  float ridge = EDGE * (1.0 - clamp(dCenter / max(drawW, 0.001), 0.0, 1.0));
  arcCol = mix(arcCol, c2, clamp(ridge * 0.35 + p_pulse * 0.52, 0.0, 1.0));

  float inkD = dArc * max(1.0, 0.13 / max(drawW, 1e-4));
  vec3 arcInked = inked(arcCol, inkD);
  vec3 headCol = inked(mix(c0, c2, 0.68), dHead * max(1.0, 0.12 / max(headR, 1e-4)));
  vec3 solidRgb = mix(arcInked, headCol, clamp(headFill / max(solidA, 1e-4), 0.0, 1.0));
  vec3 haloRgb = mix(arcCol, c2, clamp(headBloom / max(bloomA, 1e-4) * 0.55, 0.0, 1.0));
  vec3 finalRgb = mix(haloRgb, solidRgb, clamp(solidA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
