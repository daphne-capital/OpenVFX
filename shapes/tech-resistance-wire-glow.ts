// Shapes for tech.resistance-wire-glow ("Resistance Wire First Blush"):
// 1. coilMount: horizontal ceramic insulator rod and twin brass binding terminals catching bounce light from heated loops.
// 2. resistanceCoil: exact-Euclidean 3D-shaded helical spring coil whose loops blush outward one turn at a time from the middle loop.
// 3. coilHeatHalo: expanding thermal radiance aura & arched rising convection wisps lifting above the blushed loops.
import { defineShape } from '../core/define.ts';

/**
 * Horizontal ceramic insulator core and twin brass terminal posts holding the resistance coil.
 * Paint with color 'secondary' (ceramic body), color2 'primary' (warm coil bounce light), color3 'accent' (terminal caps & specular).
 * Stays cleanly inside |uv.x| <= 0.84, |uv.y| <= 0.84.
 */
export const coilMount = defineShape({
  name: 'coil-mount',
  about: 'A ceramic heater core rod and twin terminal posts catching warm glow from the resistance coil.',
  params: { spread: 0, peak: 1, whole: 0, px: 0 },
  glsl: `float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  // Central ceramic cylinder rod (uv.x in [-0.73, +0.73], uv.y in [-0.15, +0.15])
  float dRod = sdBox(uv, vec2(0.73, 0.15), 0.045);
  // Left & right ceramic/brass terminal posts at x = +/- 0.75
  float dPostL = sdBox(uv - vec2(-0.75, 0.0), vec2(0.072, 0.26), 0.028);
  float dPostR = sdBox(uv - vec2(0.75, 0.0), vec2(0.072, 0.26), 0.028);
  float dPosts = min(dPostL, dPostR);
  float dAll = min(dRod, dPosts);
  float mask = fillw(dAll, 0.3);
  if (mask <= 0.002) return vec4(0.0);

  float isPost = fillw(dPosts, 0.22);
  float cylY = clamp(uv.y / 0.15, -1.0, 1.0);
  float cylShade = mix(0.5 + 0.5 * sqrt(max(0.0, 1.0 - cylY * cylY)), 0.65 + 0.35 * step(-0.18, cylY), cel);
  float xNorm = abs(uv.x) / 0.72;
  float sp = clamp(p_spread, 0.0, 1.35);
  float bounce = (1.0 - smoothstep(max(sp - 0.26, 0.0), sp + 0.12, xNorm)) * smoothstep(0.02, 0.24, sp) * clamp(p_peak, 0.35, 2.0);
  float postSpec = exp(-pow(abs(uv.y - 0.12) / 0.09, 2.0)) * isPost;

  float l0 = dot(c0, VFX_LUMA);
  vec3 ceramic = p_whole > 0.5
    ? c0 * (0.55 + 0.45 * cylShade)
    : mix(vec3(l0 * 0.26 + 0.18), c0 * 0.64, 0.48) * cylShade;
  vec3 postCol = mix(c0 * 0.72, c2, 0.62 + 0.32 * postSpec);
  vec3 col = mix(ceramic, postCol, isPost);
  col = mix(col, mix(c1, c2, 0.28), clamp(bounce * 0.62 * (1.0 - isPost * 0.7), 0.0, 0.72));
  col = inked(col, dAll);
  return vec4(col, mask);
}`,
});

/**
 * Exact-Euclidean 3D-shaded helical resistance wire coil wound around the ceramic core.
 * Starts dull cold metallic grey; a glowing blush begins at the middle loop and spreads outward one loop at a time!
 * Paint with color 'primary' (blushing glowing coil), color2 'secondary' (cold metallic wire), color3 'accent' (hot filament centre).
 * Uses a 3-neighbour local cell Euclidean segment SDF: zero glow spikes, silky rounded spring coils, 100% WGSL-portable.
 */
export const resistanceCoil = defineShape({
  name: 'resistance-coil',
  about: 'A helical resistance wire coil whose loops blush from cold grey to glowing red outward from the middle loop.',
  params: { loops: 7, spread: 0, peak: 1, gauge: 1, whole: 0, px: 0 },
  glsl: `float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  if (abs(uv.x) > 0.86 || abs(uv.y) > 0.68) return vec4(0.0);
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float nLoops = clamp(floor(p_loops + 0.5), 4.0, 11.0);
  float halfSpan = 0.68;
  float cell = (2.0 * halfSpan) / nLoops;
  float amp = 0.22;
  float g = clamp(p_gauge, 0.6, 1.75);
  float thick = max((0.025 + 0.013 * g) * (1.0 + 0.16 * cel), PIXEL * 0.78);

  // Evaluate exact Euclidean distance to nearest helical coil turns (current cell +/- 1: 3-step loop, WGSL-portable!)
  float baseIdx = floor((uv.x + halfSpan) / cell);
  float dFrontRaw = 1e4;
  float dBackRaw = 1e4;
  for (int j = -1; j <= 1; j++) {
    float k = baseIdx + float(j);
    if (k >= 0.0 && k < nLoops - 0.1) {
      float x0 = -halfSpan + k * cell;
      float xMid = x0 + cell * 0.5;
      float x1 = x0 + cell;
      // Front diagonal wire wrapping upward from bottom-left to top-centre of the turn
      vec2 fA = vec2(x0 + cell * 0.08, -amp);
      vec2 fB = vec2(xMid + cell * 0.08, amp);
      dFrontRaw = min(dFrontRaw, sdSeg(uv, fA, fB));
      // Back diagonal wire returning downward behind the ceramic rod from top-centre to bottom-right
      vec2 bA = fB;
      vec2 bB = vec2(x1 + cell * 0.08, -amp);
      if (k < nLoops - 1.1) {
        dBackRaw = min(dBackRaw, sdSeg(uv, bA, bB));
      } else {
        // Final half-turn connects neatly to the right terminal lead
        dBackRaw = min(dBackRaw, sdSeg(uv, bA, vec2(halfSpan + 0.06, 0.0)));
      }
      if (k < 0.5) {
        // Lead wire from left terminal post into first bottom elbow
        dBackRaw = min(dBackRaw, sdSeg(uv, vec2(-halfSpan - 0.06, 0.0), fA));
      }
    }
  }

  float dFront = dFrontRaw - thick;
  float dBack = dBackRaw - thick * 0.88;

  float backMask = fillw(dBack, 0.22);
  float frontMask = fillw(dFront, 0.22);
  float wireMask = max(frontMask, backMask);

  // Per-loop blush progression: starts at the middle loop and steps outward ONE LOOP AT A TIME!
  float x01 = clamp((uv.x / halfSpan + 1.0) * 0.5, 0.0, 1.0);
  float loopPos = x01 * nLoops;
  float midLoop = nLoops * 0.5;
  float loopIdx = floor(abs(loopPos - midLoop));
  float maxIdx = max(floor(midLoop), 1.0);
  float loopStep = loopIdx / maxIdx;
  float smoothDist = abs(uv.x) / halfSpan;
  float thermalCoord = mix(loopStep, smoothDist, 0.28);

  float sp = clamp(p_spread, 0.0, 1.35);
  float pk = clamp(p_peak, 0.35, 2.0);
  float heat = smoothstep(thermalCoord - 0.14, thermalCoord + 0.12, sp - 0.05) * smoothstep(0.01, 0.16, sp);
  float hotCore = clamp(heat * (0.42 + 0.58 * (1.0 - 0.42 * smoothDist)) * (0.52 + 0.48 * pk), 0.0, 1.0);

  // Smooth rounded radiant heat glow around each blushed turn in soft themes (zero spikes because dMin is exact Euclidean!)
  float dMin = min(dFront, dBack);
  float softGlow = mix(halo(max(dMin, 0.0), 0.14 * (0.72 + 0.28 * pk)) * heat * 0.65, 0.0, cel);
  float a = clamp(max(wireMask, softGlow), 0.0, 1.0);
  if (a <= 0.002) return vec4(0.0);

  float tubeCenter = clamp(1.0 - max(dFront, -thick) / max(thick, 0.01), 0.0, 1.0);
  float isFront = step(dFront, dBack + 0.012);

  // Cold dull metallic wire (derived from c1 = secondary so recolours transform 100% cleanly)
  float l1 = dot(c1, VFX_LUMA);
  vec3 coldWire = p_whole > 0.5
    ? mix(c1 * 0.42, c1 * 0.92, 0.38 + 0.46 * isFront + 0.16 * tubeCenter)
    : mix(vec3(l1 * 0.24 + 0.22), c1 * 0.54, 0.34) * (0.6 + 0.4 * isFront + 0.14 * tubeCenter);

  // Heated blushing wire: rich primary glow with incandescent accent core sheen along wire centreline
  float coreAccent = mix(hotCore * (0.32 + 0.44 * tubeCenter), step(0.52, hotCore * tubeCenter) * 0.72, cel);
  vec3 blushCol = mix(c0 * (0.76 + 0.24 * isFront), c2, clamp(coreAccent, 0.0, 0.78));
  vec3 col = mix(coldWire, blushCol, clamp(heat * (0.88 + 0.12 * pk), 0.0, 1.0));

  if (wireMask < 0.4 && cel < 0.5) {
    col = mix(c0, c2, clamp(hotCore * 0.55, 0.0, 1.0));
  } else {
    col = inked(col, dMin);
  }
  return vec4(col, a);
}`,
});

/**
 * Expanding radiant heat aura & organically domed rising convection shimmer lifting above the blushed loops.
 * Paint with color 'accent', color2 'primary', color3 'secondary'.
 * Stays cleanly inside |uv.x| <= 0.84, |uv.y| <= 0.84.
 */
export const coilHeatHalo = defineShape({
  name: 'coil-heat-halo',
  about: 'A warm thermal bloom and rising convection shimmer lifting above the blushing resistance wire loops.',
  params: { spread: 0, peak: 1, shimmer: 1, phase: 0, calm: 0, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float sp = clamp(p_spread, 0.0, 1.35);
  if (sp <= 0.03 || abs(uv.x) > 0.86 || abs(uv.y) > 0.86) return vec4(0.0);
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float ph = fract(p_phase) * 6.2831853;
  float pk = clamp(p_peak, 0.35, 2.0);
  float sh = clamp(p_shimmer, 0.25, 2.0);
  float tMove = p_calm > 0.5 ? 0.0 : T * 2.6;

  float halfW = max(0.14, min(0.74, sp * 0.66));
  float xEnv = exp(-pow(abs(uv.x) / halfW, 2.0));

  // 1) Radiant heat aura directly around the blushed coil (centered near uv.y = -0.18)
  float yAura = (uv.y + 0.18) * 1.9;
  float rAura = length(vec2(uv.x / max(halfW * 1.15, 0.2), yAura / 0.52));
  float softAura = halo(rAura, 1.0) * 0.52 * smoothstep(0.04, 0.35, sp) * clamp(pk * 0.78, 0.3, 1.2);

  // 2) Organically domed rising convection shimmer above the heated loops (higher at hottest centre loops)
  float y01 = clamp((uv.y + 0.12) / 0.88, 0.0, 1.0);
  float domeY = y01 + abs(uv.x) * 0.32;
  float vEnv = smoothstep(0.0, 0.24, y01) * (1.0 - smoothstep(0.45, 0.96, domeY));
  float n1 = fbm(vec2(uv.x * 3.0 + 10.0 + fract(p_phase) * 5.0, y01 * 3.4 - tMove * 0.55 + 4.0));
  float ripple = 0.5 + 0.5 * sin(y01 * 16.0 - tMove * 1.8 + sin(uv.x * 5.5 + ph));
  float softPlume = xEnv * vEnv * smoothstep(0.24, 0.78, n1 + 0.16 * ripple) * 0.48 * sh * smoothstep(0.12, 0.45, sp);

  // Flat themes (toon/pixel): 100% solid crisp staggered rising thermal wavelets
  float flatWisps = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float xOff = (fi - 1.5) * 0.34;
    float visI = step(abs(xOff), halfW * 1.05) * step(0.18, sp);
    float life = fract(fi * 0.27 + (p_calm > 0.5 ? 0.4 : U * 1.6));
    float yPos = mix(0.08, 0.68, life);
    vec2 wq = uv - vec2(xOff + sin(life * 6.2831853 + ph + fi) * 0.035, yPos);
    float arch = 0.025 * sin(wq.x * 18.0 + fi * 1.3);
    float wLen = (0.1 + 0.028 * sh) * (1.0 - 0.4 * life);
    float dSeg = length(vec2(max(0.0, abs(wq.x) - wLen), abs(wq.y - arch)));
    float thick = max(0.024 * (1.0 - 0.45 * life), PIXEL * 0.78);
    float wLife = step(0.1, life) * step(life, 0.85) * visI;
    flatWisps = max(flatWisps, fillw(dSeg - thick, 0.22) * wLife);
  }

  float borderGuard = (1.0 - smoothstep(0.7, 0.84, abs(uv.x))) * (1.0 - smoothstep(0.7, 0.84, abs(uv.y)));
  float a = clamp(mix(max(softAura, softPlume) * borderGuard, flatWisps, cel), 0.0, 1.0);
  if (a <= 0.002) return vec4(0.0);

  vec3 col = mix(c1, c0, clamp(y01 * 0.76 + ripple * 0.25, 0.0, 1.0));
  col = mix(col, c2, clamp((1.0 - xEnv) * 0.32, 0.0, 1.0));
  if (cel > 0.5) col = mix(c0, c1, step(y01, 0.42) * 0.45);
  return vec4(col, a);
}`,
});
