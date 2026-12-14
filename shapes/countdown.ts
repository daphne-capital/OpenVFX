// A pulsing arcade/race countdown gauge ring with optional radial stopwatch tick marks.
import { defineShape } from '../core/define.ts';

export const countdownRing = defineShape({
  name: 'countdown-ring',
  about:
    'A pulsing countdown gauge ring with crisp stopwatch tick marks around its rim (c0 main colour, c1 bright ' +
    'inner highlight). Animate radius outward and width down to 0 so flat themes thin cleanly with no ghost.',
  params: {
    /** Ring radius as a fraction of the quad half-size. */
    radius: 0.72,
    /** Ring band thickness in uv units; 0 draws nothing. */
    width: 0.08,
    /** Number of radial stopwatch tick marks around the ring; 0 draws a plain ring. Rounded to an integer. */
    ticks: 12,
    /** Radial length of each tick mark outside/inside the ring, in uv units. */
    tickLen: 0.11,
    /** 1 for the final GO! beat (adds an inner accent ring); 0 for normal countdown beats. */
    finale: 0,
    /** 1 for flat/stepped themes with no translucent paint; 0 for soft glowing rings. */
    solid: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = p_width * 0.5;
  if (w <= mix(0.0015, 0.7 * px, S)) return vec4(0.0);

  float r = length(uv);
  float dRing = abs(r - p_radius) - w;

  // Inner concentric accent ring for the celebratory GO! beat (cut cleanly in flat mode before turning to a hairline).
  float innerR = p_radius * 0.78;
  float innerW = w * 0.65;
  float innerOn = p_finale > 0.5 ? step(mix(0.001, 1.1 * px, S), innerW) : 0.0;
  float dInner = innerOn > 0.5 ? abs(r - innerR) - innerW : 10.0;
  float dRings = min(dRing, dInner);

  // Radial stopwatch tick marks around the ring perimeter, aligned to the 4 cardinal axes.
  // Edge softness uses analytical px (never fwidth of polar atan) so there is zero branch-cut seam at 9 o'clock.
  float N = floor(p_ticks + 0.5);
  float dTick = 10.0;
  float tickFill = 0.0;
  float tickGlow = 0.0;
  float ticksOn = step(mix(0.005, 0.036, S), p_width);
  if (N >= 2.0 && ticksOn > 0.5) {
    float ang = atan(uv.y, uv.x);
    float cellF = (ang / TURN + 0.5) * N + 0.5;
    float uAng = (fract(cellF) - 0.5) * (TURN / N);
    float idx = mod(floor(cellF), N);
    float qStep = max(1.0, floor(N * 0.25 + 0.5));
    float major = step(mod(idx + 0.1, qStep), 0.25);
    float tLen = p_tickLen * (0.8 + 0.45 * major) * clamp(p_width / 0.055, 0.35, 1.35);
    float tHalfW = max(w * (0.55 + 0.2 * major), mix(0.008, 0.8 * px, S));
    float dAng = abs(uAng * r) - tHalfW;
    float dRad = abs(r - (p_radius + tLen * 0.26)) - tLen * 0.5;
    dTick = max(dAng, dRad);
    float tSoft = max(px * 0.9, EDGE * 0.042);
    tickFill = PIXEL > 0.0 ? step(dTick, 0.0) : 1.0 - smoothstep(-2.0 * tSoft, 0.0, dTick);
    tickGlow = (1.0 - S) * EDGE * 0.55 * halo(max(dTick, 0.0), w * 2.0 + 0.025);
  }

  float ringFill = fillw(dRing, 0.45);
  float innerFill = innerOn > 0.5 ? fillw(dInner, 0.4) : 0.0;
  float ringCov = max(ringFill, (1.0 - S) * EDGE * 0.62 * halo(max(dRing, 0.0), p_width * 1.8 + 0.03));
  float innerCov = innerOn > 0.5
    ? max(innerFill, (1.0 - S) * EDGE * 0.5 * halo(max(dInner, 0.0), p_width * 1.4 + 0.02))
    : 0.0;
  float tickCov = max(tickFill, tickGlow);
  float cov = clamp(max(max(ringCov, innerCov), tickCov), 0.0, 1.0);
  if (S > 0.5) cov = max(max(ringFill, innerFill), tickFill);

  // Colour: c0 inner half of the ring shading smoothly to c1 on its outer half/halo, and c2 on the stopwatch ticks and inner accent ring.
  float radialMix = smoothstep(-w, w, r - p_radius);
  vec3 ringCol = mix(c0, c1, clamp(0.15 + 0.7 * radialMix, 0.0, 1.0));
  vec3 accentCol = c2;
  float isAccent = max(step(dTick, dRing), step(dInner, dRing));
  vec3 col = mix(ringCol, accentCol, isAccent);
  // Keep toon ink outline proportional using analytical px so polar ticks never get a branch-cut seam.
  float dAll = min(dRings, dTick);
  float inkScale = max(1.0, 0.12 / max(w, 0.005));
  float dInk = dAll * inkScale;
  if (uStyle.z > 0.0) {
    float o = uStyle.z * 0.22;
    float aa = max(px * inkScale * 0.9, 0.001);
    float inkAmt = PIXEL > 0.0 ? step(-o, dInk) : smoothstep(-o - aa, -o + aa, dInk);
    col = mix(col, INK, inkAmt);
  }
  return vec4(col, cov);
}`,
});
