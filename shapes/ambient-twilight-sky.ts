// Screen shapes for ambient.twilight-sky: the smooth amber-to-violet vertical sky gradient, the warm horizon
// afterglow, the mid-sky alpenglow transition belt, and drifting high-altitude cirrus cloud wisps. Each shape is its
// own named part with its own colour roles. uv spans -1..1 across the screen with y pointing up.
import { defineShape } from '../core/define.ts';

/**
 * Shared GLSL helpers. `cel()` is 1 in flat or pixel-art themes (hard edges or art pixels), where gradients step into
 * crisp cel bands instead of smooth ramps. `aboveHorizon(uv)` masks below `p_horizon` unless `p_horizon` is at the
 * bottom edge of the screen.
 */
const COMMON = `float cel() {
  return max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
}
float skyHeight(vec2 uv) {
  return clamp((uv.y - p_horizon) / max(0.25, 1.0 - p_horizon), 0.0, 1.0);
}
`;

/**
 * The main sky gradient: warm lower sky (`c0`) deepening smoothly from the zenith downward into twilight (`c1`),
 * bridged along the descending frontier by a luminous mid-sky band (`c2`). Below `p_horizon`, the sky wraps
 * seamlessly into a soft dusky reflection mist so the frame never shows an abrupt cropped bar.
 */
export const twilightGradient = defineShape({
  name: 'twilight-gradient',
  about: 'Full-screen vertical sky gradient from warm c0 near the horizon through mid-sky c2 into deepening c1 overhead.',
  params: { horizon: -0.78, progress: 0.45, soften: 1.0, sunX: 0.0, px: 0 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float h = skyHeight(uv);
  float dx = (uv.x - p_sunX) * 0.48;
  // Slight natural atmospheric dome: warmth reaches higher above the setting sun and deepens sooner toward the sides.
  float y = clamp(h + 0.08 * dx * dx, 0.0, 1.0);
  float mid = clamp(1.0 - p_progress, 0.10, 0.94);
  float w = 0.17 + 0.21 * p_soften;
  float kSoft = smoothstep(mid - w, mid + w, y);
  float beltW = max(0.13, w * 0.78);
  float dMid = (y - mid) / beltW;
  float beltSoft = exp(-dMid * dMid);

  float bands = floor(4.0 + p_soften * 2.0);
  float kFlat = floor(kSoft * bands + 0.5) / bands;
  float beltFlat = step(0.44, beltSoft) * 0.68;

  float k = mix(kSoft, kFlat, cel());
  float belt = mix(beltSoft, beltFlat, cel());
  vec3 base = mix(c0, c1, k);
  vec3 col = mix(base, c2, 0.54 * belt);

  // Seamless dusky mist below the horizon line when horizon is raised above the bottom edge.
  float below = clamp((p_horizon - uv.y) / max(0.12, p_horizon + 1.02), 0.0, 1.0);
  float mistK = mix(smoothstep(0.0, 0.85, below), step(0.15, below) * (0.45 + 0.45 * step(0.55, below)), cel());
  vec3 groundTint = mix(c0, c1, 0.62 + 0.25 * p_progress);
  col = mix(col, groundTint, mistK * step(-0.98, p_horizon));
  return vec4(col, 1.0);
}`,
});

/**
 * The solar horizon afterglow: a wide, graceful luminous fan of `c0` at the heart and `c1` along the horizon,
 * settling closer to the horizon as twilight deepens.
 */
export const horizonGlow = defineShape({
  name: 'horizon-glow',
  about: 'Wide elliptical afterglow resting on the horizon: c0 at the bright solar heart fanning outward into c1.',
  params: { horizon: -0.78, sunX: 0.0, reach: 0.6, sink: 0.0, soften: 1.0, px: 0 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float dy = uv.y - p_horizon;
  float dx = (uv.x - p_sunX) * ASPECT * 0.34;
  float rx = 1.08 + 0.58 * p_reach;
  float ry = max(0.14, (0.26 + 0.44 * p_reach) * (1.0 - 0.46 * p_sink));
  // Smooth arch above the horizon with a soft, natural atmospheric reflection fade below it (no hard horizontal seam).
  float vy = max(0.0, dy) / ry;
  float r = length(vec2(dx / rx, vy));
  float belowSoft = smoothstep(-ry * 0.55, 0.06, dy);
  float belowFlat = step(-ry * 0.18, dy);
  float belowMask = mix(belowSoft, belowFlat, cel());

  float expPow = 1.35 + 0.50 / max(0.25, p_soften);
  float softA = pow(clamp(1.0 - r, 0.0, 1.0), expPow) * belowMask;
  float flatA = step(r, 0.92) * (0.36 + 0.32 * step(r, 0.62) + 0.32 * step(r, 0.34)) * belowMask;
  float body = mix(softA, flatA, cel());

  float toneSoft = smoothstep(0.10, 0.72, r);
  float toneFlat = step(0.42, r);
  vec3 col = mix(c0, c1, mix(toneSoft, toneFlat, cel()));
  return vec4(col, body);
}`,
});

/**
 * The mid-sky alpenglow belt: a glowing atmospheric scatter ribbon (`c0`) bordered by `c2` below and `c1` above,
 * gliding smoothly down across the sky as twilight deepens.
 */
export const alpenglowBand = defineShape({
  name: 'alpenglow-band',
  about: 'Luminous mid-sky twilight scatter band riding the frontier between warm horizon and deep zenith: c0 at the belt heart, c2 below, c1 above.',
  params: { horizon: -0.78, progress: 0.45, width: 0.34, sunX: 0.0, soften: 1.0, px: 0 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float h = skyHeight(uv);
  float dx = (uv.x - p_sunX) * 0.48;
  float y = clamp(h + 0.08 * dx * dx, 0.0, 1.0);
  float mid = clamp(1.0 - p_progress, 0.12, 0.90);
  float halfW = max(0.08, p_width * (0.55 + 0.35 * p_soften));
  float rel = (y - mid) / halfW;

  float softA = exp(-rel * rel * 1.55);
  float flatA = step(abs(rel), 0.92) * (0.52 + 0.48 * step(abs(rel), 0.42));
  float body = mix(softA, flatA, cel());

  float side = smoothstep(-0.8, 0.8, rel);
  float sideFlat = step(0.0, rel);
  vec3 edgeCol = mix(c2, c1, mix(side, sideFlat, cel()));
  float coreMix = mix(exp(-rel * rel * 2.5), step(abs(rel), 0.42), cel());
  vec3 col = mix(edgeCol, c0, 0.74 * coreMix);
  float above = mix(smoothstep(-0.08, 0.06, uv.y - p_horizon), step(-0.02, uv.y - p_horizon), cel());
  return vec4(col, body * above);
}`,
});

/**
 * High-altitude wispy cirrus cloud strata drifting smoothly across the twilight sky. Built as sleek, stretched
 * horizontal filaments with lit undersides (`c1`), glowing backlit bodies (`c0`), and deepening upper ridges (`c2`).
 */
export const cirrusBands = defineShape({
  name: 'cirrus-bands',
  about: 'Sleek horizontal cirrus cloud wisps lit warm (c1) below, glowing (c0) across the middle and shaded (c2) above as dusk deepens.',
  params: { horizon: -0.78, progress: 0.45, density: 0.6, drift: 0.5, seed: 0.25, sunX: 0.0, px: 0 },
  glsl: `${COMMON}
float streakField(vec2 p) {
  vec2 q = mod(p, 64.0);
  float a = vnoise(q);
  float b = vnoise(mod(q * vec2(2.2, 1.8) + vec2(9.1, 4.3), 64.0));
  return a * 0.66 + b * 0.34;
}
vec4 shape(vec2 uv) {
  float h = skyHeight(uv);
  // Keep cirrus strata in the mid-to-upper sky with clear breathing room near horizon and zenith.
  float bandMask = smoothstep(0.12, 0.30, h) * (1.0 - smoothstep(0.76, 0.96, h));
  float sPhase = p_seed * 6.28318;
  float travel = mod(p_drift * T * 0.22 + p_seed * 31.7 + PLAY * 13.3, 64.0);
  // Gentle altitude-varying wind wave so upper and lower cirrus shelves curve independently.
  float wave = 0.030 * sin(uv.x * 1.9 + sPhase + h * 3.4) + 0.015 * cos(uv.x * 3.9 - sPhase * 1.7 + h * 5.1);
  float yShaped = h + wave;

  // High aspect ratio: sleek horizontal filaments modulated by broader cloud-shelf clusters.
  vec2 st = vec2(uv.x * ASPECT * 0.68 - travel, yShaped * 15.5 + p_seed * 23.0);
  vec2 envSt = vec2(uv.x * ASPECT * 0.36 - travel * 0.62, yShaped * 4.2 + p_seed * 17.0);
  float fine = streakField(st);
  float fineUp = streakField(st + vec2(0.0, 0.45));
  float env = streakField(envSt);
  float field = fine * 0.62 + env * 0.38;

  // Density shifts threshold smoothly from sparse wispy threads to rich twilight strata.
  float lo = 0.68 - 0.22 * p_density;
  float hi = lo + 0.20;
  float softWisp = smoothstep(lo, hi, field) * bandMask;
  float flatWisp = step(lo + 0.08, field) * (0.55 + 0.45 * step(lo + 0.16, field)) * step(0.22, bandMask);
  float body = mix(softWisp, flatWisp, cel());

  // Underside catches warm c1 from the low sun; mid glows c0; upper ridge deepens to c2 as dusk advances.
  float under = clamp(0.48 + (fineUp - fine) * 2.8 - p_progress * 0.32 + (1.0 - h) * 0.32, 0.0, 1.0);
  float shade = clamp(h * 0.60 + p_progress * 0.52 - under * 0.42, 0.0, 1.0);
  float underK = mix(under, step(0.50, under), cel());
  float shadeK = mix(shade, step(0.52, shade), cel());
  vec3 warmLit = mix(c0, c1, underK * 0.68);
  vec3 col = mix(warmLit, c2, shadeK * 0.72);
  float above = mix(smoothstep(-0.04, 0.05, uv.y - p_horizon), step(0.0, uv.y - p_horizon), cel());
  return vec4(col, body * above);
}`,
});
