// Custom shapes for light.coin-weighing-balance: a walled rest-house courtyard arcade with pointed stone arches,
// paved flagstones illuminated by warm flickering lamp pools, hanging brass oil lamps with sun-like flames, and
// glowing miniature-sun arch coronas.
import { defineShape } from '../core/define.ts';

const ARCH_HELPER_GLSL = `
float sdRestBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}
// Deterministic per-lamp seamless 2-second flicker wave (exact match at U=0 and U=1).
float lampWave(float idx, float depth) {
  float a = 6.2831853 * U;
  float w = 0.55 * sin(a * 2.0 + idx * 1.9 + PLAY * 6.283) +
            0.30 * sin(a * 3.0 - idx * 2.7 + PLAY * 4.1) +
            0.15 * cos(a * 5.0 + idx * 1.1);
  return 1.0 + clamp(depth, 0.0, 1.3) * 0.44 * w;
}
`;

export const courtyardFlagstones = defineShape({
  name: 'courtyard-flagstones',
  about:
    'A paved rest-house courtyard terrace of weathered flagstones illuminated by warm flickering pools beneath a ' +
    'row of hanging arch oil lamps. Painted with c0 dusk flagstone base, c1 warm pool light, c2 sun-pool centre.',
  thin: '',
  params: {
    /** Number of hanging lamps casting warm pools along x (2..5). */
    count: 3,
    /** Flicker depth 0..1.2. */
    flicker: 0.65,
    /** Warm tint and spread multiplier 0.35..1.6. */
    warm: 1,
    /** Forward reach of the courtyard flagstone terrace (0.55..1.5). */
    reach: 1,
  },
  glsl: `${ARCH_HELPER_GLSL}
vec4 shape(vec2 uv) {
  float n = clamp(floor(p_count + 0.5), 2.0, 5.0);
  // Gently tapered 3/4 courtyard terrace slab lying forward from the arcade wall (top y = +0.72, front y = -0.78).
  float ySpan = clamp(0.62 + 0.14 * p_reach, 0.55, 0.80);
  float dSlab = sdRestBox(uv, vec2(0.84, ySpan), 0.14);
  float edgeGuard = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float slabA = fill(dSlab) * edgeGuard;

  // Interlocking stone flagstone grid (staggered brick bond).
  vec2 fg = vec2(uv.x * (3.2 + n * 0.7), (uv.y + ySpan) * 4.2);
  float rowIdx = floor(fg.y);
  fg.x += mod(rowIdx, 2.0) * 0.5;
  vec2 cell = floor(fg);
  vec2 f = fract(fg);
  float grout = 1.0 - smoothstep(0.03, 0.085, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
  float stoneVar = hash21(vec2(mod(cell.x + 17.0, 29.0), mod(cell.y + 11.0, 23.0)));

  // Accumulate warm flickering pools beneath every hanging arch lamp (at most 5 steps).
  float poolGlow = 0.0;
  float poolHot = 0.0;
  float spanX = 1.38;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    if (fi < n) {
      float lx = -spanX * 0.5 + spanX * ((fi + 0.5) / n);
      float flk = lampWave(fi, p_flicker);
      float rx = (0.34 + 0.28 / n) * (0.78 + 0.28 * p_warm) * (0.9 + 0.12 * flk);
      float ry = (0.44 + 0.18 * p_reach) * (0.82 + 0.22 * p_warm);
      vec2 dp = vec2((uv.x - lx) / max(rx, 0.08), (uv.y - 0.12) / max(ry, 0.08));
      float d2 = dot(dp, dp);
      float p = exp(-d2 * 1.45) * flk;
      poolGlow = max(poolGlow, p);
      poolHot = max(poolHot, exp(-d2 * 3.8) * flk);
    }
  }

  float warmK = clamp(p_warm, 0.35, 1.6);
  vec3 duskStone = c0 * (0.40 + 0.20 * stoneVar);
  vec3 litStone = mix(duskStone, c1 * (0.82 + 0.20 * stoneVar), clamp(poolGlow * (0.58 + 0.35 * warmK), 0.0, 1.0));
  litStone = mix(litStone, c2, clamp(poolHot * (0.48 + 0.34 * warmK), 0.0, 0.92));
  litStone = mix(litStone, c0 * 0.24, grout * 0.70);

  if (EDGE < 0.2) {
    vec3 flatCol = mix(c0 * 0.48, c0 * 0.64, step(0.5, stoneVar));
    flatCol = mix(flatCol, c1, step(0.42, poolGlow * (0.65 + 0.30 * warmK)));
    flatCol = mix(flatCol, c2, step(0.54, poolHot * (0.72 + 0.25 * warmK)));
    flatCol = mix(flatCol, c0 * 0.26, step(0.5, grout));
    return vec4(inked(flatCol, dSlab), fill(dSlab));
  }

  float softA = max(slabA * (0.55 + 0.45 * clamp(poolGlow, 0.0, 1.0)), EDGE * 0.22 * halo(max(dSlab, 0.0), 0.14) * edgeGuard);
  return vec4(inked(litStone, dSlab), clamp(softA, 0.0, 1.0));
}`,
});

export const caravanseraiArcade = defineShape({
  name: 'caravanserai-arcade',
  about:
    'A walled rest-house courtyard arcade with a row of glowing stone arches and parapet coping. Each arched bay ' +
    'radiates warm oil-lamp light like a row of small suns. Painted with c0 twilight stone piers, c1 warm interior ' +
    'vault glow, c2 sunlit arch rim.',
  thin: '',
  params: {
    /** Number of arched bays in the courtyard wall (2..5). */
    count: 3,
    /** Flicker depth 0..1.2. */
    flicker: 0.65,
    /** Warm interior arch glow 0.35..1.6. */
    warm: 1,
  },
  glsl: `${ARCH_HELPER_GLSL}
vec4 shape(vec2 uv) {
  float n = clamp(floor(p_count + 0.5), 2.0, 5.0);
  // Outer walled arcade facade with a carved parapet cornice and stepped caravanserai merlons along the roofline.
  float dWall = sdRestBox(uv - vec2(0.0, -0.04), vec2(0.84, 0.70), 0.05);
  float dCornice = sdRestBox(uv - vec2(0.0, 0.67), vec2(0.87, 0.065), 0.02);
  float merlonCell = fract((uv.x + 0.84) * 5.2);
  float merlonX = abs(merlonCell - 0.5) * 2.0;
  float inMerlonSpan = step(abs(uv.x), 0.84);
  float dMerlon = max(max(merlonX - 0.54, 0.0) * 0.14, abs(uv.y - 0.755) - 0.045) + (1.0 - inMerlonSpan) * 0.5;
  float dFacade = min(min(dWall, dCornice), dMerlon);
  float facadeA = fill(dFacade);

  // Masonry stone courses across the facade.
  vec2 brick = vec2(uv.x * 7.5, uv.y * 6.5);
  brick.x += mod(floor(brick.y), 2.0) * 0.5;
  vec2 bf = fract(brick);
  float mortar = 1.0 - smoothstep(0.03, 0.08, min(min(bf.x, 1.0 - bf.x), min(bf.y, 1.0 - bf.y)));
  float blockVar = hash21(vec2(mod(floor(brick.x) + 19.0, 31.0), mod(floor(brick.y) + 7.0, 19.0)));

  // Carve n arched courtyard bays across the facade and illuminate each vaulted recess like a small sun!
  float spanX = 1.38;
  float bayW = (spanX / n) * 0.37;
  float bayH = 0.44;
  float bayMask = 0.0;
  float rimMask = 0.0;
  float vaultGlow = 0.0;
  float warmK = clamp(p_warm, 0.35, 1.6);

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    if (fi < n) {
      float lx = -spanX * 0.5 + spanX * ((fi + 0.5) / n);
      vec2 ap = uv - vec2(lx, -0.22);
      // Pointed/rounded caravanserai arch: rectangular doorway topped by a smooth semicircle crown.
      float dRect = sdRestBox(ap - vec2(0.0, -0.10), vec2(bayW, bayH * 0.72), 0.02);
      float dCrown = length(vec2(ap.x, (ap.y - 0.16) * 0.92)) - bayW;
      float dArch = min(dRect, dCrown);
      float inBay = fillw(dArch, 0.20);
      float onRim = fillw(abs(dArch) - 0.036, 0.16);
      float flk = lampWave(fi, p_flicker);
      float lampDist = length(ap - vec2(0.0, 0.14)) / max(bayW * 1.45, 0.12);
      float g = exp(-lampDist * lampDist * 1.65) * flk * (0.65 + 0.35 * warmK);
      bayMask = max(bayMask, inBay);
      rimMask = max(rimMask, onRim);
      vaultGlow = max(vaultGlow, g * max(inBay, onRim * 0.85));
    }
  }

  vec3 stoneCol = c0 * (0.46 + 0.22 * blockVar);
  stoneCol = mix(stoneCol, c0 * 0.28, mortar * 0.55);
  // Parapet cornice catches subtle warm dusk rim light.
  stoneCol = mix(stoneCol, mix(c0 * 0.62, c2, 0.35), fillw(dCornice, 0.18) * 0.65);

  // Recessed bay vault glows warmly from deep twilight shadow at the base up to bright small-sun warmth near the lamp!
  vec3 vaultCol = mix(c0 * 0.28, c1, clamp(vaultGlow * 0.95, 0.0, 1.0));
  vaultCol = mix(vaultCol, c2, clamp(vaultGlow * vaultGlow * 0.78, 0.0, 0.95));

  vec3 col = mix(stoneCol, vaultCol, bayMask);
  col = mix(col, mix(c1, c2, 0.65), rimMask * (0.48 + 0.42 * clamp(vaultGlow, 0.0, 1.2)));

  if (EDGE < 0.2) {
    vec3 flatStone = mix(c0 * 0.50, c0 * 0.66, step(0.5, blockVar));
    flatStone = mix(flatStone, c0 * 0.30, step(0.5, mortar));
    vec3 flatVault = mix(c0 * 0.32, c1, step(0.32, vaultGlow));
    flatVault = mix(flatVault, c2, step(0.70, vaultGlow));
    vec3 flatCol = mix(flatStone, flatVault, step(0.5, bayMask));
    flatCol = mix(flatCol, c2, step(0.5, rimMask));
    col = flatCol;
  }

  float edgeGuard = 1.0 - smoothstep(0.86, 0.98, max(abs(uv.x), abs(uv.y)));
  float softHalo = EDGE * 0.16 * halo(max(dFacade, 0.0), 0.10) * edgeGuard;
  return vec4(inked(col, dFacade), max(facadeA, softHalo));
}`,
});

export const hangingOilLamps = defineShape({
  name: 'hanging-oil-lamps',
  about:
    'A row of brass oil lamps hanging on fine chains from the courtyard arch keystones, each burning with a steady ' +
    'flickering teardrop flame. Painted with c0 hot flame core, c1 dark brass lamp body, c2 golden flame & rim.',
  thin: '',
  params: {
    /** Number of hanging oil lamps across the arcade (2..5). */
    count: 3,
    /** Flame flicker depth & gentle sway (0..1.2). */
    flicker: 0.65,
    /** Warmth & flame scale 0.35..1.6. */
    warm: 1,
  },
  glsl: `${ARCH_HELPER_GLSL}
vec4 shape(vec2 uv) {
  float n = clamp(floor(p_count + 0.5), 2.0, 5.0);
  float spanX = 1.38;
  float warmK = clamp(p_warm, 0.35, 1.6);

  float chainA = 0.0;
  float brassA = 0.0;
  float flameOuterA = 0.0;
  float flameCoreA = 0.0;
  float dMin = 10.0;

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    if (fi < n) {
      float lx = -spanX * 0.5 + spanX * ((fi + 0.5) / n);
      float flk = lampWave(fi, p_flicker);
      float sway = 0.022 * clamp(p_flicker, 0.0, 1.2) * sin(6.2831853 * U + fi * 2.1 + PLAY * 6.283);
      vec2 lp = uv - vec2(lx + sway, -0.15);

      // Thin hanging brass chain dropping from arch keystone (y = +0.44) down to lamp bowl (y = +0.05).
      float chW = max(0.015, 0.5 * PIXEL);
      float dChain = max(abs(lp.x) - chW, abs(lp.y - 0.24) - 0.20);
      chainA = max(chainA, fillw(dChain, 0.14));

      // Hanging saucer/bowl brass oil lamp vessel with curved rim lip.
      float scale = clamp(1.22 - 0.11 * n, 0.72, 1.06);
      vec2 bowlP = vec2(lp.x / (0.115 * scale), (lp.y - 0.01) / (0.062 * scale));
      float dBowl = (length(bowlP) - 1.0) * 0.062 * scale;
      brassA = max(brassA, fillw(dBowl, 0.16));

      // Teardrop flickering oil-lamp flame sitting just above the brass bowl.
      float fScale = (0.078 + 0.032 * warmK) * scale * (0.86 + 0.20 * flk);
      vec2 fp = lp - vec2(0.0, 0.065 * scale + fScale * 0.45);
      float taper = 1.0 - 0.45 * clamp(fp.y / max(fScale, 0.02), -0.4, 1.0);
      vec2 fq = vec2(fp.x / max(fScale * 0.65 * taper, 0.01), fp.y / max(fScale * 1.15, 0.02));
      float dFlame = (length(fq) - 1.0) * fScale * 0.7;
      float dCore = (length(fq * 1.85 + vec2(0.0, 0.32)) - 1.0) * fScale * 0.45;

      flameOuterA = max(flameOuterA, max(fillw(dFlame, 0.16), EDGE * 0.65 * halo(max(dFlame, 0.0), fScale * 1.4)));
      flameCoreA = max(flameCoreA, fillw(dCore, 0.14));
      dMin = min(dMin, min(dBowl, dFlame));
    }
  }

  float edgeGuard = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float a = max(max(chainA, brassA), flameOuterA) * edgeGuard;

  vec3 col = mix(c1 * 0.55, c2, 0.28);
  col = mix(col, c2, clamp(flameOuterA, 0.0, 1.0));
  col = mix(col, c0, clamp(flameCoreA, 0.0, 1.0));

  if (EDGE < 0.2) {
    float flatA = max(max(chainA, brassA), step(0.45, flameOuterA));
    vec3 flatCol = c1 * 0.48;
    flatCol = mix(flatCol, c2, step(0.45, flameOuterA));
    flatCol = mix(flatCol, c0, step(0.45, flameCoreA));
    return vec4(flatCol, flatA);
  }

  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});

export const archSunHalos = defineShape({
  name: 'arch-sun-halos',
  about:
    'Warm miniature sun coronas radiating softly from each hanging oil lamp across the courtyard arches. ' +
    'Painted with c0 bright sun core, c1 golden accent halo, c2 warm outer glow.',
  thin: 'scale',
  params: {
    /** Number of hanging lamps in the row (2..5). */
    count: 3,
    /** Flicker depth 0..1.2. */
    flicker: 0.65,
    /** Corona spread & brightness 0.35..1.6. */
    warm: 1,
    /** Overall corona scale (animates to 0 for clean flat-theme close). */
    scale: 1,
  },
  glsl: `${ARCH_HELPER_GLSL}
vec4 shape(vec2 uv) {
  float n = clamp(floor(p_count + 0.5), 2.0, 5.0);
  float sc = max(p_scale, 0.0);
  float alive = smoothstep(0.02, 0.12, sc);
  float spanX = 1.38;
  float warmK = clamp(p_warm, 0.35, 1.6);

  float glowSum = 0.0;
  float rayA = 0.0;
  float coreSum = 0.0;

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    if (fi < n) {
      float lx = -spanX * 0.5 + spanX * ((fi + 0.5) / n);
      float flk = lampWave(fi, p_flicker);
      vec2 dp = uv - vec2(lx, -0.04);
      float rad = length(dp);
      float ang = atan(dp.y, dp.x);
      float baseR = (0.18 + 0.18 / n) * (0.72 + 0.30 * warmK) * sc * (0.86 + 0.22 * flk);

      // Gentle miniature-sun rays & soft radial corona.
      float rays = 0.82 + 0.18 * cos(ang * 8.0 + fi * 1.3);
      float softSun = halo(rad, max(baseR * 1.78 * rays, 0.06)) * (0.52 + 0.42 * flk);
      // Crisp small-sun 4-point sparkle + upper crown arc for flat themes (keeps brass bowl clean).
      vec2 sp = rot2(0.0) * dp;
      float sVal = sqrt(abs(sp.x)) + sqrt(abs(sp.y));
      float dStar = (sVal * sVal - baseR * 0.68) * 0.5;
      float upperArc = step(-0.15, dp.y) * fillw(abs(rad - baseR * 0.78) - max(0.016 * sc, 0.5 * PIXEL), 0.16);
      glowSum = max(glowSum, softSun);
      rayA = max(rayA, max(fillw(dStar, 0.16), upperArc));
      coreSum = max(coreSum, halo(rad, max(baseR * 0.65, 0.04)));
    }
  }

  float edgeGuard = 1.0 - smoothstep(0.78, 0.96, max(abs(uv.x), abs(uv.y)));
  float a = max(glowSum * 0.80, rayA * 0.32) * alive * edgeGuard;
  vec3 col = mix(c2, c1, clamp(glowSum * 1.1, 0.0, 1.0));
  col = mix(col, c0, clamp(coreSum * 0.85, 0.0, 1.0));

  if (EDGE < 0.2) {
    // Crisp small-sun crown glints inside each arch on flat themes, disappearing cleanly as scale reaches 0.
    float flatA = rayA * smoothstep(0.18, 0.35, sc) * edgeGuard;
    return vec4(mix(c1, c0, step(0.45, coreSum)), flatA);
  }

  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});
