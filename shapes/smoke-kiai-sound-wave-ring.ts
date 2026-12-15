// Shapes for smoke.kiai-sound-wave-ring (dojo-breath-gathering-haze):
// 1. dojoPlankFloor: grounded rounded-rectangle wooden dojo floor hall with parallel timber plank seams and tatami border.
// 2. dojoBreathRow: clean row of standing students' warm breath plumes puffing upward-inward into the cold dojo air.
// 3. dojoCentralHaze: wide airy warm breath cloud hanging over the dojo centre that splits open when the kiai shout fires.
// 4. kiaiShoutRing: quiet breath-focus ring while sustained, exploding into a crisp double acoustic shockwave ring on stop().
import { defineShape } from '../core/define.ts';

const KIAI_SHARED = `
vec4 kiOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float kiRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - max(b - r, 0.0);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`;

export const dojoPlankFloor = defineShape({
  name: 'dojo-plank-floor',
  about:
    'Grounded rectangular wooden dojo floor mat with parallel timber floorboards, staggered end-joints and tatami trim: ' +
    'c0 wooden floor boards, c1 warm plank gleam, c2 outer dojo border binding.',
  params: {
    /** Half-width scale of the dojo floor in uv units (default 0.68). */
    radius: 0.68,
    /** Number of horizontal timber planks across the floor (3..10). */
    planks: 6,
    /** Warm lamplight sheen on the wood (0.25..1.8). */
    warm: 1,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${KIAI_SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.1);
  vec2 halfBox = vec2(R * 1.12, R * 0.76);
  float d = kiRoundBox(uv, halfBox, R * 0.12);
  float mask = fillw(d, 0.24);
  if (mask <= 0.001) return vec4(c0, 0.0);

  float nPlanks = max(3.0, floor(p_planks + 0.5));
  float yNorm = (uv.y / halfBox.y) * 0.5 + 0.5;
  float pCoord = yNorm * nPlanks;
  float pIdx = floor(pCoord);
  float seamDist = abs(fract(pCoord) - 0.5) * 2.0;
  float seamW = max(0.015, 0.85 * PIXEL);
  float dSeam = (1.0 - seamDist) * (halfBox.y / nPlanks) - seamW * 0.5;
  float seamA = fillw(dSeam, 0.16);

  // Staggered timber end-joints along each floorboard.
  float jointOff = fract(pIdx * 0.41 + PLAY * 0.5);
  float jCoord = fract((uv.x / halfBox.x) * 0.9 + jointOff);
  float dJoint = abs(jCoord - 0.5) * (halfBox.x / 0.9) - seamW * 0.45;
  float jointA = fillw(dJoint, 0.16) * 0.72;

  // Per-plank natural tone variation + warm centre sheen.
  float plankTone = hash21(vec2(pIdx + 2.0, floor(PLAY * 31.0)));
  float warmGlow = smoothstep(R * 1.05, 0.0, length(uv)) * clamp(p_warm * 0.55, 0.15, 0.85);
  vec3 boardRgb = mix(c0 * (0.84 + 0.24 * plankTone), c1, S > 0.5 ? step(0.55, warmGlow) * 0.35 : warmGlow * 0.45);
  boardRgb = mix(boardRgb, c0 * 0.46, clamp(max(seamA, jointA) * 0.78, 0.0, 1.0));

  // Clean tatami/dojo perimeter binding border in c2.
  float rimW = max(0.026, 0.95 * PIXEL);
  float dRim = abs(d + rimW * 0.55) - rimW * 0.5;
  float rimA = fillw(dRim, 0.18);

  vec4 col = vec4(boardRgb, mask * mix(0.68, 1.0, S));
  col = kiOver(vec4(c2, rimA * mix(0.86, 1.0, S)), col);

  float inkD = d * max(1.0, 0.1 / max(R * 0.35, 1e-4));
  return vec4(inked(col.rgb, inkD), clamp(col.a, 0.0, 1.0));
}`,
});

export const dojoBreathRow = defineShape({
  name: 'dojo-breath-row',
  about:
    'A clear row of standing students along the lower dojo floor exhaling distinct warm breath clouds that drift upward toward the centre: ' +
    'c0 warm breath plumes, c1 bright warm breath core, c2 trailing cool mist & quiet stance marks.',
  params: {
    /** Half-width scale of the dojo in uv units (default 0.68). */
    radius: 0.68,
    /** Number of standing students in the row (2..7). */
    count: 5,
    /** Breath puff density/size multiplier (0.35..1.8). */
    density: 1,
    /** Warm tint strength inside each breath cloud (0.25..1.8). */
    warm: 1,
    /** Whole breath cycles per period (1..3). */
    cycles: 1,
    /** Outward scatter split 0..1.4 on stop() when the kiai shout breaks the clouds apart. */
    split: 0,
    /** 1 for reduced motion. */
    calm: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${KIAI_SHARED}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.1);
  float n = clamp(floor(p_count + 0.5), 2.0, 7.0);
  float dens = clamp(p_density, 0.3, 2.0);
  float warm = clamp(p_warm, 0.2, 2.0);
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float sp = clamp(p_split, 0.0, 1.5);

  vec4 col = vec4(c0, 0.0);
  float dMin = 10.0;

  // Even horizontal row of standing students near the lower wooden dojo floor edge, facing inward (+y).
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    if (fi < n) {
      float frac = n > 1.5 ? (fi / (n - 1.0)) * 2.0 - 1.0 : 0.0;
      vec2 origin = vec2(frac * R * 0.84, -R * 0.52 + 0.06 * R * (1.0 - frac * frac));
      vec2 toCenter = normalize(vec2(-origin.x * 0.45, R * 0.68));

      // Quiet warm stance-point breath emitter bead along the row (vanishes as the shout breaks stillness).
      float markR = max(0.026, 0.9 * PIXEL) * max(0.0, 1.0 - sp * 1.1);
      if (markR > 0.004) {
        float dMark = length(uv - origin) - markR;
        dMin = min(dMin, dMark);
        float mA = max(fillw(dMark, 0.2), (1.0 - S) * EDGE * 0.45 * halo(max(dMark, 0.0), markR * 1.8));
        col = kiOver(vec4(c1, mA * mix(0.75, 1.0, S)), col);
      }

      // Staggered seamless breath puff drifting upward and inward toward the hanging central haze!
      float phase = p_calm > 0.5
        ? 0.48
        : fract(U * cyc + fi * 0.17 + PLAY * 0.5);
      float drift = mix(0.08, 0.56, phase) - sp * 0.48;
      vec2 center = origin + toCenter * (R * drift);
      center.x += frac * sp * R * 0.32;

      float lifeEnv = p_calm > 0.5 ? 0.9 : sin(clamp(phase, 0.0, 1.0) * 3.14159);
      float puffR = (0.072 + 0.052 * dens) * (0.55 + 0.55 * lifeEnv) * max(0.0, 1.0 - sp * 0.88);
      if (puffR > 0.008) {
        vec2 dp = uv - center;
        // Organic twin-puff breath plume stretching gently from the student toward the centre.
        float d1 = length(dp) - puffR;
        float d2 = length(dp + toCenter * puffR * 0.72) - puffR * 0.68;
        float d3 = length(dp - vec2(0.32 * puffR, 0.22 * puffR)) - puffR * 0.62;
        float dPlume = min(d1, min(d2, d3));
        dMin = min(dMin, dPlume);

        float pA = S > 0.5
          ? fillw(dPlume, 0.18) * step(0.16, lifeEnv)
          : max(fillw(dPlume, 0.32), EDGE * 0.65 * halo(max(dPlume, 0.0), puffR * 0.9)) * (0.35 + 0.65 * lifeEnv);

        float coreT = smoothstep(puffR, 0.0, length(dp)) * clamp(0.45 + 0.55 * warm, 0.25, 1.2);
        vec3 pRgb = mix(c2, c0, smoothstep(-0.02, puffR * 0.9, puffR - length(dp)));
        pRgb = mix(pRgb, c1, S > 0.5 ? step(0.55, coreT) * 0.8 : coreT * 0.82);

        col = kiOver(vec4(pRgb, clamp(pA * mix(0.86, 1.0, S), 0.0, 1.0)), col);
      }
    }
  }

  float inkD = dMin * max(1.0, 0.09 / max(0.075 * dens, 1e-4));
  return vec4(inked(col.rgb, inkD), clamp(col.a, 0.0, 1.0));
}`,
});

export const dojoCentralHaze = defineShape({
  name: 'dojo-central-haze',
  about:
    'Wide airy warm breath mist hanging over the centre of the dojo floor that breaks open from within on the kiai shout: ' +
    'c0 main hanging mist body, c1 warm glowing breath heart, c2 tinted outer vapour curls.',
  params: {
    /** Base horizontal cloud half-width in uv units (default 0.44). */
    radius: 0.44,
    /** Density and puffiness of the gathered cloud (0.35..1.8). */
    density: 1,
    /** Warm inner glow strength (0.25..1.8). */
    warm: 1,
    /** Whole breathing cycles per period (1..3). */
    cycles: 1,
    /** Shout-break central hole expansion 0..1.4 on stop(). */
    split: 0,
    /** 1 for reduced motion. */
    calm: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  glsl: `${KIAI_SHARED}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float dens = clamp(p_density, 0.3, 2.0);
  float warm = clamp(p_warm, 0.2, 2.0);
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float sp = clamp(p_split, 0.0, 1.5);
  if (sp >= 1.12) return vec4(c0, 0.0);

  // Hangs gracefully over the middle-upper dojo floor as a multi-lobed horizontal breath mist bank.
  vec2 cUv = uv - vec2(0.0, 0.11);
  float breath = p_calm > 0.5 ? 0.5 : 0.5 + 0.5 * cos(U * cyc * TURN);
  float R = p_radius * (0.74 + 0.22 * dens) * (0.94 + 0.08 * breath + 0.32 * sp);
  float driftX = p_calm > 0.5 ? 0.0 : 0.025 * sin(U * cyc * TURN);
  vec2 p = cUv - vec2(driftX, 0.0);

  // Multi-lobe billowing mist cloud (wide horizontal bank rather than a stiff 4-pointed star!).
  float dMid = length(p / vec2(1.22, 0.72)) * 0.86 - R * 0.78;
  float dLeft = length((p - vec2(-R * 0.62, -R * 0.06)) / vec2(1.05, 0.78)) * 0.88 - R * 0.52;
  float dRight = length((p - vec2(R * 0.62, 0.05 * R)) / vec2(1.05, 0.78)) * 0.88 - R * 0.50;
  float dTop = length((p - vec2(0.06 * R, R * 0.28)) / vec2(1.15, 0.76)) * 0.88 - R * 0.44;
  float dOuter = min(min(dMid, dLeft), min(dRight, dTop));

  // Only carve the expanding kiai shout hole when sp > 0.01 (never leaves a pinhole ink dot at rest!).
  float holeR = sp * R * 1.15;
  float dCloud = sp > 0.01 ? max(dOuter, holeR - length(p)) : dOuter;

  float bodyA = S > 0.5
    ? fillw(dCloud, 0.22) * step(sp, 0.92)
    : max(fillw(dCloud, 0.42), EDGE * 0.72 * halo(max(dCloud, 0.0), R * 0.45)) * clamp(1.0 - sp * 0.95, 0.0, 1.0);

  vec2 nUv = p * 3.0 + vec2(PLAY * 4.0, PLAY * 2.5);
  float swirl = fbm(nUv + vec2(0.16 * cos(U * TURN), 0.12 * sin(U * TURN)) * (1.0 - p_calm));
  float radial = smoothstep(R * 1.1, 0.0, length(p * vec2(0.82, 1.25)));
  float warmLvl = clamp((radial * 0.62 + swirl * 0.44) * clamp(0.45 + 0.55 * warm, 0.25, 1.35), 0.0, 1.0);

  vec3 rgb = mix(c2, c0, smoothstep(0.1, 0.62, radial + 0.22 * swirl));
  rgb = mix(rgb, c1, S > 0.5 ? step(0.62, warmLvl) * 0.78 : smoothstep(0.35, 0.95, warmLvl) * 0.85);

  float a = clamp(bodyA * mix(clamp(0.56 + 0.30 * dens, 0.42, 0.92), 1.0, S), 0.0, 1.0);
  float inkD = dCloud * max(1.0, 0.1 / max(R * 0.38, 1e-4));
  return vec4(inked(rgb, inkD), a);
}`,
});

export const kiaiShoutRing = defineShape({
  name: 'kiai-shout-ring',
  about:
    'Acoustic sound-wave ring on the dojo floor: a subtle breath-focus ring while holding, bursting into a crisp double shockwave ring on stop(): ' +
    'c0 main acoustic wave ring, c1 sharp shock crest core, c2 trailing resonance ring.',
  params: {
    /** Current ring radius in uv units. */
    radius: 0.45,
    /** Ring half-width in uv units. */
    width: 0.045,
    /** Ring visibility/intensity 0..1. */
    strength: 1,
    /** Secondary trailing harmonic ring presence 0..1 (1 on shout burst, 0 while holding). */
    harmonic: 0,
    /** 1 for flat themes. */
    solid: 0,
  },
  thin: 'width',
  glsl: `${KIAI_SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float str = clamp(p_strength, 0.0, 1.0);
  if (str <= 0.005) return vec4(c0, 0.0);

  float w = max(p_width, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  if (step(mix(1e-4, 0.55 * px, S), w) < 0.5) return vec4(c0, 0.0);

  float R = max(p_radius, 0.02);
  float len = length(uv);
  float wSafe = max(w, 0.9 * PIXEL);
  float dMain = abs(len - R) - wSafe;

  float hOn = clamp(p_harmonic, 0.0, 1.0);
  float dHarm = abs(len - R * 0.76) - max(wSafe * 0.52, 0.8 * PIXEL);

  float mainA = max(fill(dMain), (1.0 - S) * EDGE * 0.8 * halo(max(dMain, 0.0), wSafe * 2.8 + 0.04));
  float harmA = hOn > 0.05 ? max(fill(dHarm), (1.0 - S) * EDGE * 0.55 * halo(max(dHarm, 0.0), wSafe * 1.8 + 0.025)) * hOn : 0.0;

  float coreLip = stroke(len - R, max(wSafe * 0.36, 0.75 * PIXEL));
  vec4 col = vec4(c2, clamp(harmA * mix(0.75, 1.0, S), 0.0, 1.0));
  vec3 mainRgb = mix(c0, c1, clamp(coreLip * 0.85, 0.0, 1.0));
  col = kiOver(vec4(mainRgb, clamp(mainA, 0.0, 1.0)), col);

  float a = clamp(col.a * mix(str, 1.0, S), 0.0, 1.0);
  float dAll = hOn > 0.05 ? min(dMain, dHarm) : dMain;
  float inkD = dAll * max(1.0, 0.085 / max(wSafe, 1e-4));
  return vec4(inked(col.rgb, inkD), a);
}`,
});
