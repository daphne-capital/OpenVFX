// Shapes for weather.heat-haze: a rising convection scene warp, a fallback of wavy horizontal shimmer lines,
// and a ground-level mirage sheen. Every continuous motion reads U in whole turns so a 2 s loop joins with no seam.
import { defineShape } from '../core/define.ts';

/**
 * Rising convection warp over hot ground: bends the scene behind the effect primarily sideways in slow, rising
 * horizontal waves, strongest near the floor (y = 0) and fading upward to `height`. Uses U in whole cycles so the
 * loop is seamless, and PLAY for per-play phase offset.
 */
export const heatHazeWarp = defineShape({
  name: 'heat-haze-warp',
  about: 'Rising heat-shimmer scene warp: wavers the picture behind hot ground in slow rising ripples, strongest low down.',
  params: {
    /** Width of the hot ground region in effect units. */
    width: 3.6,
    /** Height of the shimmering air column in effect units. */
    height: 2.4,
    /** Bend amplitude in effect units. */
    strength: 0.1,
    /** Vertical wave density (bands over height); rounded to a whole number. */
    waves: 5,
    /** Horizontal waviness / spatial frequency multiplier. */
    curl: 1,
  },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  float nx = q.x / max(p_width * 0.5, 0.01);
  float ny = q.y / max(p_height, 0.01);
  float inX = 1.0 - smoothstep(0.55, 1.0, abs(nx));
  float inBottom = smoothstep(-0.08, 0.06, ny);
  float inTop = pow(clamp(1.0 - ny, 0.0, 1.0), 1.3) * step(0.0, 1.0 - ny);
  float mask = inX * inBottom * inTop;
  if (mask <= 0.0005) return vec2(0.0);
  float tau = 6.2831853;
  float phase = U * tau;
  float k = max(2.0, floor(p_waves + 0.5));
  float seedA = PLAY * tau;
  float seedB = PLAY * 12.56637;
  float w1 = sin(ny * k * 4.4 - phase * 2.0 + sin(nx * 2.4 * p_curl + seedA) * 1.35);
  float w2 = sin(ny * k * 7.6 - phase * 3.0 - nx * 3.0 * p_curl + seedB);
  float w3 = cos(ny * k * 2.8 - phase + nx * 1.8 * p_curl + seedA * 1.7);
  float dx = w1 * 0.58 + w2 * 0.28 + w3 * 0.14;
  float dy = w2 * 0.20 - w3 * 0.15;
  return vec2(dx, dy) * mask * p_strength * UNIT * 0.5;
}`,
});

/**
 * Fallback heat-haze visual (and calm reduced-motion shimmer): wavy, organically broken horizontal light lines
 * drifting upward, strongest near the bottom of the quad and tapering smoothly upward and toward the sides.
 * Each band takes a clean pure role from (c0, c1, c2) modulo 3 (matching drift = 3 cycles per period for zero seam),
 * avoiding muddy cross-colour blends. On flat themes (p_solid > 0.5) draws crisp solid inked wavy heat arcs.
 */
export const heatHazeLines = defineShape({
  name: 'heat-haze-lines',
  about: 'Wavy horizontal heat-shimmer lines drifting upward from hot ground, strongest near the floor and tapering upward.',
  params: {
    /** Number of horizontal shimmer bands across the quad height; rounded to a whole number. */
    waves: 5,
    /** Horizontal waviness frequency. */
    curl: 1,
    /** Base line thickness in normalised quad units. */
    thick: 0.05,
    /** Wave bend amplitude multiplier. */
    strength: 1,
    /** Whole band-cycles risen per layer period (3 matches the 3-colour cycle seamlessly; 0 holds still). */
    drift: 3,
    /** 0 for soft luminous lines, 1 for crisp solid flat-theme lines. */
    solid: 0,
  },
  thin: 'thick',
  glsl: `vec4 shape(vec2 uv) {
  float ny = (uv.y + 1.0) * 0.5;
  float ex = 1.0 - smoothstep(0.56, 0.94, abs(uv.x));
  float ey = smoothstep(0.04, 0.14, ny) * (1.0 - smoothstep(0.68, 0.95, ny));
  float heightFade = pow(clamp(1.0 - ny, 0.0, 1.0), 0.65);
  float env = ex * ey * (0.36 + 0.64 * heightFade);
  float tau = 6.2831853;
  float k = max(2.0, floor(p_waves + 0.5));
  float cycles = floor(p_drift + 0.5);
  float travel = U * cycles;
  float seedA = PLAY * tau;
  float seedB = PLAY * 12.56637;
  // Undulating horizontal wave bend.
  float sway = sin(uv.x * 3.6 * p_curl + ny * 3.6 - travel * tau + seedA) * 0.65
    + sin(uv.x * 6.4 * p_curl - ny * 2.2 + travel * tau + seedB) * 0.35;
  float bend = 0.042 * p_strength * sway * ex;
  float bandCoord = (ny + bend) * k - travel;
  float bandIdx = floor(bandCoord + 0.5);
  float dist = abs(bandCoord - bandIdx) / k;
  // Staggered horizontal shimmer pockets so the lines read as organic rising air ripples, not solid zebra stripes.
  float pocketRaw = sin(uv.x * 2.5 * p_curl + ny * 5.2 - travel * tau + seedA * 1.3) * 0.58
    + cos(uv.x * 4.3 - ny * 3.4 + travel * tau + seedB) * 0.42;
  float pocket = 0.25 + 0.75 * smoothstep(-0.55, 0.65, pocketRaw);
  float weight = env * pocket;
  float halfW = p_thick * weight;
  // Clean per-band role selection (modulo 3 matches drift = 3 seamlessly) so complementary theme roles never muddy.
  float slot = mod(bandIdx + 300.0, 3.0);
  vec3 col = slot < 0.5 ? c0 : (slot < 1.5 ? c1 : c2);
  float isHard = step(0.5, p_solid);
  // Soft themes: glowing luminous horizontal shimmer line + gentle vertical refraction halo.
  float softCore = stroke(dist, halfW * 0.58);
  float softHalo = EDGE * 0.52 * halo(dist, halfW * 2.5 + 0.02);
  float softA = clamp((softCore * 0.85 + softHalo) * weight * 0.92, 0.0, 1.0);
  // Flat themes: crisp solid wavy heat arcs cleanly spaced vertically, vanishing cleanly without pixel crumbs.
  float flatW = p_thick * (0.48 + 0.52 * heightFade) * ex * ey * smoothstep(0.22, 0.68, pocket);
  float hardW = max(flatW * 0.72, 0.55 * PIXEL);
  float hardA = stroke(dist, hardW) * step(0.011, flatW * 0.72);
  float inkD = (dist - hardW) * max(1.0, 0.14 / max(hardW, 0.0001));
  vec3 hardCol = inked(col, inkD);
  vec3 finalCol = mix(col, hardCol, isHard);
  float finalA = mix(softA, hardA, isHard);
  return vec4(finalCol, finalA);
}`,
});

/**
 * Ground-level mirage sheen hugging the hot floor (drawn with space: 'ground'). Draws sleek undulating horizontal
 * mirage refraction streaks tapering cleanly at both ends, well inside its quad border.
 */
export const heatMirage = defineShape({
  name: 'heat-mirage',
  about: 'Shimmering horizontal mirage refraction streaks hugging hot ground, rippling gently in place.',
  params: {
    /** Horizontal waviness frequency. */
    curl: 1,
    /** Wave undulation strength. */
    strength: 1,
    /** Band thickness factor (0..1.5); shrinks cleanly on close. */
    thick: 0.75,
    /** Whole wave cycles per period (0 holds still for reduced motion). */
    drift: 1,
    /** 0 for soft glowing mirage sheen, 1 for crisp solid flat-theme mirage streaks. */
    solid: 0,
  },
  thin: 'thick',
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float cycles = floor(p_drift + 0.5);
  float seedA = PLAY * tau;
  float ex = 1.0 - smoothstep(0.42, 0.92, abs(uv.x));
  float ey = 1.0 - smoothstep(0.72, 0.95, abs(uv.y));
  float w1 = 0.11 * p_strength * sin(uv.x * 4.2 * p_curl - U * tau * cycles + seedA);
  float w2 = 0.09 * p_strength * cos(uv.x * 6.6 * p_curl + U * tau * cycles + seedA * 1.7);
  // Sleek intertwined horizontal mirage glints hugging the hot floor (no hard ring border).
  float dMain = abs(uv.y - w1 * 0.7);
  float dSub = abs(uv.y - 0.34 - w2 * 0.55);
  float dLow = abs(uv.y + 0.32 + w2 * 0.5);
  float bw = max(0.001, 0.24 * p_thick * ex);
  float subW = max(0.001, 0.13 * p_thick * ex * (1.0 - smoothstep(0.25, 0.85, abs(uv.x - 0.12))));
  float lowW = max(0.001, 0.12 * p_thick * ex * (1.0 - smoothstep(0.25, 0.85, abs(uv.x + 0.14))));
  float isHard = step(0.5, p_solid);
  // Keep c0/c1 on the main ground streak and crisp c2 on the upper glint so complementary roles stay vibrant.
  float blendSub = stroke(dSub, subW);
  float blendLow = stroke(dLow, lowW);
  vec3 softRgb = mix(mix(c0, c1, smoothstep(bw * 1.8, 0.0, dMain)), c2, clamp(blendSub * 0.9, 0.0, 1.0));
  float mainGlow = stroke(dMain, bw * 0.75) * 0.65 + EDGE * 0.48 * halo(dMain, bw * 2.8 + 0.08) * ex;
  float sideGlow = (blendSub * 0.58 + blendLow * 0.42) + EDGE * 0.3 * (halo(dSub, subW * 2.4 + 0.05) + halo(dLow, lowW * 2.4 + 0.05)) * ex;
  float softA = clamp((mainGlow + sideGlow) * ey * step(0.02, p_thick), 0.0, 1.0);
  // Flat themes: sleek solid undulating horizontal mirage bar (c0 secondary) with primary lower and accent upper glints.
  float mW = max(bw * 0.68, 0.55 * PIXEL);
  float sW = max(subW * 0.80, 0.52 * PIXEL);
  float lW = max(lowW * 0.78, 0.52 * PIXEL);
  float mainHard = stroke(dMain, mW) * step(0.024, bw * 0.68);
  float subHard = stroke(dSub, sW) * step(0.018, subW * 0.80);
  float lowHard = stroke(dLow, lW) * step(0.018, lowW * 0.78);
  float hardA = max(mainHard, max(subHard, lowHard)) * ey;
  vec3 hardBase = mix(c0, c1, lowHard * (1.0 - mainHard));
  vec3 hardCol = mix(hardBase, c2, subHard);
  float dMin = min(dMain - mW, min(dSub - sW, dLow - lW));
  float inkD = dMin * max(1.0, 0.14 / max(mW, 0.0001));
  return vec4(mix(softRgb, inked(hardCol, inkD), isHard), mix(softA, hardA, isHard));
}`,
});
