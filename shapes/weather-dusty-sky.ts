// Screen shapes for weather.dusty-sky: the vertical sky vault gradient, billowing lower dust haze veil,
// diffused hazy sun halo, and wind-sheared high dust strata. Every shape is its own named part painted only
// through c0, c1 and c2, and every scrolling pattern loops seamlessly over U 0..1.
import { defineShape } from '../core/define.ts';

/**
 * Shared GLSL helpers: `cel()` detects flat/pixel styles for crisp stepped bands; `skyHeight()` maps y above
 * `p_horizon` to 0..1; `pnoise()` is periodic value noise that tiles seamlessly across `per` so scrolling by
 * an integer multiple of `per.x` over U 0..1 closes the loop with zero seam.
 */
const COMMON = `float cel() {
  return max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
}
float skyHeight(vec2 uv) {
  return clamp((uv.y - p_horizon) / max(0.25, 1.0 - p_horizon), 0.0, 1.0);
}
float pnoise(vec2 p, vec2 per) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 i0 = mod(i, per);
  vec2 i1 = mod(i + vec2(1.0), per);
  float a = hash21(vec2(i0.x, i0.y));
  float b = hash21(vec2(i1.x, i0.y));
  float c = hash21(vec2(i0.x, i1.y));
  float d = hash21(vec2(i1.x, i1.y));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
`;

/**
 * The vertical dusty sky vault: open upper sky (`c0`, e.g. blue) grading downward into a warm dusty lower sky
 * (`c1`, e.g. yellow-ochre), bridged across the dust frontier by a pale atmospheric scatter belt (`c2`).
 * Below `p_horizon` it settles smoothly into warm dusty ground haze so raising the horizon never leaves a hard bar.
 */
export const dustySkyVault = defineShape({
  name: 'dusty-sky-vault',
  about: 'Full-screen dusty sky dome: open upper sky (c0) grading into a warm dusty lower sky (c1) across a luminous mid-sky scatter belt (c2).',
  params: { horizon: -0.75, dustHeight: 0.48, soften: 1.0, sunX: 0.22, px: 0 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float h = skyHeight(uv);
  float dx = (uv.x - p_sunX) * 0.42;
  // Subtle atmospheric dome: the dusty horizon glow lifts slightly higher toward the sun's azimuth.
  float y = clamp(h + 0.06 * dx * dx, 0.0, 1.0);
  float frontier = clamp(p_dustHeight, 0.14, 0.88);
  float w = 0.16 + 0.20 * p_soften;
  // k = 0 in the dusty lower sky (c1), k = 1 in the clear upper vault (c0).
  float kSoft = smoothstep(frontier - w, frontier + w, y);
  float beltW = max(0.14, w * 0.82);
  float dBelt = (y - frontier) / beltW;
  float beltSoft = exp(-dBelt * dBelt * 1.15);

  float bands = floor(4.0 + p_soften * 2.0);
  float kFlat = floor(kSoft * bands + 0.5) / bands;
  float beltFlat = step(0.42, beltSoft) * 0.72;

  float k = mix(kSoft, kFlat, cel());
  float belt = mix(beltSoft, beltFlat, cel());
  vec3 base = mix(c1, c0, k);
  vec3 col = mix(base, c2, 0.56 * belt);

  // Soft dusty mist below the horizon when horizon is above the bottom edge.
  float below = clamp((p_horizon - uv.y) / max(0.12, p_horizon + 1.02), 0.0, 1.0);
  float mistK = mix(smoothstep(0.0, 0.85, below), step(0.18, below) * (0.5 + 0.5 * step(0.55, below)), cel());
  vec3 lowHaze = mix(c1, c2, 0.30);
  col = mix(col, lowHaze, mistK * step(-0.98, p_horizon));
  return vec4(col, 1.0);
}`,
});

/**
 * Rolling, layered curtains of airborne dust drifting horizontally across the lower and mid sky.
 * Built from 2-octave periodic value noise scrolled by integer cycles over U 0..1 for a seamless loop.
 * Painted with `c0` (rich dust body), `c1` (sunlit upper dust crests) and `c2` (thin upper wisp tint).
 */
export const dustyHazeVeil = defineShape({
  name: 'dusty-haze-veil',
  about: 'Billowing airborne dust curtains drifting across the lower sky: body in c0, sunlit upper crests in c1, thinning into c2.',
  params: { horizon: -0.75, dustHeight: 0.48, density: 0.72, cycles: 1.0, shear: 1.0, soften: 1.0, seed: 0.2, px: 0 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float h = skyHeight(uv);
  float bandTop = clamp(p_dustHeight + 0.34, 0.42, 1.05);
  float vertical = 1.0 - smoothstep(0.05, bandTop, h);

  // Wind shear stretches dust clouds horizontally as drift increases.
  float stretch = mix(0.85, 0.42, clamp((p_shear - 0.25) / 2.25, 0.0, 1.0));
  vec2 per1 = vec2(6.0, 12.0);
  vec2 per2 = vec2(12.0, 16.0);
  float drift1 = U * per1.x * p_cycles;
  float drift2 = U * per2.x * p_cycles;
  float yOff = p_seed * 7.0 + PLAY * 5.0;

  // Gently curving atmospheric billows plus fine wind-sheared horizontal dust streaks.
  float wave = 0.05 * sin(uv.x * 2.2 + p_seed * 6.28318 + h * 3.0);
  vec2 q1 = vec2(uv.x * ASPECT * 1.35 * stretch - drift1, (h + wave) * 3.8 + yOff);
  vec2 q2 = vec2(uv.x * ASPECT * 2.70 * stretch - drift2, (h - wave * 0.6) * 7.4 + yOff * 1.4);
  vec2 qStreak = vec2(uv.x * ASPECT * 0.65 * stretch - drift1, (h + wave * 0.35) * 16.0 + yOff * 1.9);

  float n1 = pnoise(q1, per1);
  float n2 = pnoise(q2, per2);
  float nStreak = pnoise(qStreak, per1);
  float nUp = pnoise(q1 + vec2(0.0, 0.38), per1);
  float billows = n1 * 0.54 + n2 * 0.28 + nStreak * 0.18;

  // Thick, billowing dust banks near the horizon sculpting into drifting wind-swept crests higher up.
  float bankTop = bandTop * (0.50 + 0.58 * billows) * (0.62 + 0.38 * p_density);
  float lowShelf = bandTop * (0.28 + 0.32 * n2) * (0.65 + 0.35 * p_density);
  float edgeW = 0.11 + 0.11 * clamp(p_soften, 0.25, 2.2);
  float lo = clamp(0.46 - 0.28 * p_density + h * 0.22, 0.06, 0.70);
  float softCloud = smoothstep(lo, lo + edgeW, billows) * (0.25 + 0.75 * vertical);
  float softShelf = smoothstep(lowShelf + edgeW, max(0.0, lowShelf - 0.08), h) * (0.45 + 0.55 * n1);
  float softStreaks = smoothstep(0.56, 0.86, nStreak) * vertical * 0.32 * p_density;
  float softMask = clamp(max(softCloud, softShelf * 0.85) + softStreaks, 0.0, 1.0);
  // Flat/pixel themes get sculpted rolling dust bank silhouettes (two crisp atmospheric depth tiers).
  float flatUpper = step(h, bankTop) * step(lo + 0.02, billows);
  float flatLower = step(h, lowShelf);
  float flatMask = clamp(flatUpper * 0.58 + flatLower * 0.42, 0.0, 1.0) * step(h, bandTop * 0.96);
  float body = mix(softMask, flatMask, cel());

  // Upper sunlit rim of each dust billow catches c1; thin upper wisps blend gently toward c2.
  float crest = clamp(0.45 + (n1 - nUp) * 2.6 + (nStreak - 0.5) * 0.65, 0.0, 1.0);
  float crestK = mix(crest, step(0.50, crest) * (1.0 - flatLower * 0.45), cel());
  vec3 col = mix(c0, c1, 0.64 * crestK);
  float upperK = mix(smoothstep(0.28, 0.82, h), step(0.52, h), cel());
  col = mix(col, c2, 0.30 * upperK);

  float above = mix(smoothstep(-0.18, 0.04, uv.y - p_horizon), step(-0.04, uv.y - p_horizon), cel());
  return vec4(col, body * above);
}`,
});

/**
 * Diffused hazy sun halo scattered through airborne dust: warm solar disc (`c0`) surrounded by a dusty
 * atmospheric corona (`c1` -> `c2`) and subtle horizontal dust-glare bands, pulsing softly over U 0..1.
 */
export const hazySunGlow = defineShape({
  name: 'hazy-sun-glow',
  about: 'Diffused sun glare scattered through dusty air: solar disc in c0, inner dust corona in c1 and wide outer scatter in c2.',
  params: { horizon: -0.75, sunX: 0.22, dustHeight: 0.48, strength: 0.72, haze: 0.72, calm: 0.0, px: 0 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float skySpan = max(0.35, 1.0 - p_horizon);
  // Sit the sun above the main dust frontier so its dusty halo bridges the upper vault and lower haze.
  float sunY = p_horizon + skySpan * clamp(0.46 + 0.30 * p_dustHeight, 0.44, 0.80);
  vec2 d = vec2((uv.x - p_sunX) * ASPECT, uv.y - sunY);
  // Slight horizontal stretch on the outer scatter from low-angle dust forward-scattering.
  float rDisc = length(d);
  float rHalo = length(vec2(d.x * 0.78, d.y));

  float breath = mix(1.0 + 0.05 * sin(U * 6.2831853 + PLAY * 6.2831853), 1.0, p_calm);
  float haloR = (0.36 + 0.34 * p_strength + 0.18 * p_haze) * breath;
  float discR = (0.08 + 0.045 * p_strength) * breath;

  float uR = rHalo / max(0.14, haloR);
  float coronaSoft = pow(clamp(1.0 - uR, 0.0, 1.0), 1.85) * 0.70;
  float discSoft = smoothstep(discR * 2.0, discR * 0.3, rDisc);
  // Subtle horizontal atmospheric dust-scatter gleam through the sun's altitude.
  float glareBand = exp(-abs(d.y) / max(0.06, discR * 1.45)) * exp(-abs(d.x) / max(0.30, haloR * 1.15)) * (0.18 + 0.22 * p_haze);
  float softA = clamp(coronaSoft + discSoft * 0.72 + glareBand, 0.0, 1.0);

  // Clean stylized sun disc plus a restrained dusty halo ring in flat/pixel themes.
  float flatDisc = step(rDisc, discR * 1.22);
  float flatHalo = step(uR, 0.56) * 0.28;
  float flatA = clamp(max(flatHalo, flatDisc), 0.0, 1.0);
  float body = mix(softA, flatA, cel());

  float innerK = mix(smoothstep(discR * 0.6, haloR * 0.48, rHalo), step(discR * 1.22, rDisc), cel());
  float outerK = mix(smoothstep(haloR * 0.35, haloR * 0.92, rHalo), step(uR, 0.56) * step(discR * 1.22, rDisc) * 0.45, cel());
  vec3 col = mix(c0, c1, innerK * 0.82);
  col = mix(col, c2, 0.45 * outerK);

  float above = mix(smoothstep(-0.12, 0.06, uv.y - p_horizon), step(-0.02, uv.y - p_horizon), cel());
  return vec4(col, body * above);
}`,
});

/**
 * Wind-sheared high-altitude dust ribbons and arid cloud strata drifting across the mid and upper sky.
 * Lit dusty-warm underneath (`c1`), glowing across the body (`c0`), and shading into the upper vault (`c2`).
 */
export const highDustStrata = defineShape({
  name: 'high-dust-strata',
  about: 'Wind-sheared high dust ribbons and arid sky strata: glowing body in c0, warm dust-lit underside in c1, upper edge in c2.',
  params: { horizon: -0.75, density: 0.62, cycles: 1.0, shear: 1.0, seed: 0.4, px: 0 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float h = skyHeight(uv);
  float bandMask = smoothstep(0.16, 0.36, h) * (1.0 - smoothstep(0.80, 0.98, h));

  float stretch = mix(1.0, 0.48, clamp((p_shear - 0.25) / 2.25, 0.0, 1.0));
  vec2 per1 = vec2(6.0, 16.0);
  vec2 per2 = vec2(12.0, 20.0);
  float drift1 = U * per1.x * p_cycles;
  float drift2 = U * per2.x * p_cycles;
  float sPhase = p_seed * 6.2831853 + PLAY * 3.14159;

  float wave = 0.026 * sin(uv.x * 2.1 + sPhase + h * 3.6) + 0.012 * cos(uv.x * 4.3 - sPhase + h * 5.2);
  float yShaped = h + wave;

  vec2 st1 = vec2(uv.x * ASPECT * 0.72 * stretch - drift1, yShaped * 13.0 + p_seed * 9.0);
  vec2 st2 = vec2(uv.x * ASPECT * 1.44 * stretch - drift2, yShaped * 6.0 + p_seed * 13.0);

  float fine = pnoise(st1, per1);
  float fineUp = pnoise(st1 + vec2(0.0, 0.42), per1);
  float broad = pnoise(st2, per2);
  float field = fine * 0.60 + broad * 0.40;

  float lo = clamp(0.67 - 0.24 * p_density, 0.35, 0.72);
  float hi = lo + 0.19;
  float softWisp = smoothstep(lo, hi, field) * bandMask;
  float flatWisp = step(lo + 0.07, field) * (0.56 + 0.44 * step(lo + 0.15, field)) * step(0.24, bandMask);
  float body = mix(softWisp, flatWisp, cel());

  float under = clamp(0.50 + (fineUp - fine) * 2.6 + (1.0 - h) * 0.28, 0.0, 1.0);
  float upper = clamp(h * 0.62 - under * 0.35, 0.0, 1.0);
  float underK = mix(under, step(0.50, under), cel());
  float upperK = mix(upper, step(0.48, upper), cel());

  vec3 lit = mix(c0, c1, underK * 0.68);
  vec3 col = mix(lit, c2, upperK * 0.62);
  float above = mix(smoothstep(-0.04, 0.05, uv.y - p_horizon), step(0.0, uv.y - p_horizon), cel());
  return vec4(col, body * above);
}`,
});
