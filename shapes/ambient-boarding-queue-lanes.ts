// Shapes for ambient.boarding-queue-lanes: a chevron-striped boarding-hall carpet mat, weighted chrome
// stanchion posts with glowing beacon caps, and overhead-light latch rings where each unspooling rope clips on.
// Every shape keeps generous inset margins inside its quad so nothing ever clips a quad border.
import { defineShape } from '../core/define.ts';

export const boardingCarpet = defineShape({
  name: 'boarding-carpet',
  about:
    'A boarding-hall carpet mat marked with parallel lane dividers and directional forward chevrons that light up ' +
    'lane by lane as the ropes deploy: carpet body in c0, lane stripes in c1, directional chevrons and trim in c2.',
  params: {
    /** Number of parallel boarding lanes across the carpet (2..4). */
    lanes: 3,
    /** Normalized lane-by-lane reveal progress, 0..1. */
    reveal: 1,
    /** Brightness multiplier of the painted floor stripes and chevrons, 0..1.6. */
    glowAmt: 1,
    /** Overall scale 0..1 for clean emergence and close without alpha ghosts in flat themes. */
    scale: 1,
  },
  thin: '',
  glsl: `
float bcBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float gStr = clamp(p_glowAmt, 0.0, 1.8);
  float minSc = EDGE < 0.2 ? 0.18 : 0.02;
  if (sc < minSc || gStr < 0.02) return vec4(0.0);

  // Generous inset inside the quad ([-0.78..+0.78] x [-0.74..+0.74]) so nothing clips a quad border.
  vec2 halfMat = vec2(0.76 * sc, 0.72 * sc);
  float dMat = bcBox(uv, halfMat) - 0.04 * sc;
  float matCov = fillw(dMat, 0.20);
  if (matCov < 0.002 && EDGE < 0.2) return vec4(0.0);

  float N = clamp(floor(p_lanes + 0.5), 2.0, 4.0);
  // Map y inside the mat from 0 (top lane) to N (bottom lane).
  float yNorm = clamp((halfMat.y - uv.y) / max(2.0 * halfMat.y, 0.01), 0.0, 1.0);
  float laneCoord = yNorm * N;
  float laneIdx = clamp(floor(laneCoord), 0.0, N - 1.0);
  float laneLocal = fract(laneCoord); // 0..1 within one lane

  // Lane-by-lane progressive illumination as each stanchion row and rope unrolls.
  float laneRev = clamp(p_reveal * N - laneIdx, 0.0, 1.0);

  // Outer perimeter carpet trim stripe in c2.
  float trimW = max(0.034 * sc, PIXEL * 1.1);
  float dTrim = abs(dMat + trimW * 1.35) - trimW * 0.55;
  float trimCov = fillw(dTrim, 0.18) * matCov;

  // Horizontal lane divider lines separating the parallel lanes in c1.
  float lineDist = abs(laneLocal - 0.5) > 0.45 ? min(laneLocal, 1.0 - laneLocal) : 1.0;
  float divW = max(0.024 * sc * N * 0.35, PIXEL * 1.0);
  float dDiv = lineDist * (2.0 * halfMat.y / N) - divW;
  float divCov = fillw(dDiv, 0.18) * step(0.06, yNorm) * step(yNorm, 0.94) * matCov;

  // Directional painted floor chevrons tucked cleanly along the lower walking path of each serpentine lane
  // so they sit beneath the sagging velvet ropes instead of colliding with them.
  float dirSign = mod(laneIdx, 2.0) < 0.5 ? 1.0 : -1.0;
  float xNorm = (uv.x + halfMat.x) / max(2.0 * halfMat.x, 0.01);
  float chevRepeat = 4.0;
  float chevCell = fract(xNorm * chevRepeat - 0.5) - 0.5;
  float laneY = (laneLocal - 0.68) * 3.0; // centred cleanly in the walking corridor below each rope
  float chevShape = abs(chevCell * dirSign + abs(laneY) * 0.22) - 0.085;
  float inChev = step(abs(laneY), 0.72) * step(0.11, xNorm) * step(xNorm, 0.89);
  float chevCov = fillw(chevShape * (2.0 * halfMat.x / chevRepeat), 0.16) * inChev * matCov;

  // Subtle woven carpet texture on soft themes only.
  float weave = EDGE > 0.2 ? (0.92 + 0.08 * sin(uv.x * 50.0) * sin(uv.y * 50.0)) : 1.0;

  vec3 baseCol = c0 * (0.58 + 0.22 * laneRev) * weave;
  vec3 col = mix(baseCol, c1, divCov * (0.55 + 0.40 * laneRev));
  col = mix(col, c2, clamp(max(trimCov * 0.85, chevCov * (0.35 + 0.65 * laneRev)), 0.0, 0.95));

  float borderGuard = 1.0 - smoothstep(0.86, 0.96, max(abs(uv.x), abs(uv.y)));
  if (EDGE > 0.2) {
    float a = matCov * (0.46 + 0.34 * max(trimCov, max(divCov, chevCov * laneRev))) * min(0.55 + 0.45 * gStr, 1.0) * borderGuard;
    float outerHalo = EDGE * 0.24 * min(gStr, 1.4) * halo(max(dMat, 0.0), 0.10 * sc) * borderGuard;
    return vec4(col, clamp(max(a, outerHalo), 0.0, 0.94));
  }
  return vec4(inked(col, dMat), matCov * borderGuard);
}`,
});

export const stanchionPost = defineShape({
  name: 'stanchion-post',
  about:
    'A weighted boarding-hall stanchion post with a round floor base, chrome pole and glowing overhead beacon cap: ' +
    'weighted base and shaft in c0, beacon cap and collar ring in c1, specular metallic sheen in c2.',
  params: {
    /** Beacon pulse brightness when its rope clips taut, 0..1.5. */
    pulse: 0.4,
    /** Overall open/close scale 0..1. */
    scale: 1,
  },
  thin: '',
  glsl: `
float spBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float minSc = EDGE < 0.2 ? 0.18 : 0.02;
  if (sc < minSc) return vec4(0.0);

  // Weighted flattened-oval floor base at bottom of quad (y = -0.44 * sc).
  vec2 baseP = (uv - vec2(0.0, -0.44 * sc)) / vec2(0.46 * sc, 0.18 * sc);
  float dBase = (length(baseP) - 1.0) * 0.18 * sc;

  // Vertical chrome stanchion pole from base up to the rope collar (y = -0.42 .. +0.34).
  float poleHalfW = max(0.115 * sc, PIXEL * 1.0);
  float dPole = spBox(uv - vec2(0.0, -0.04 * sc), vec2(poleHalfW, 0.38 * sc));

  // Brass/glowing rope-attachment collar & rounded beacon cap at top (y = +0.36 * sc).
  float capR = max(0.20 * sc, PIXEL * 1.4);
  float dCap = length(uv - vec2(0.0, 0.36 * sc)) - capR;

  float dAll = min(min(dBase, dPole), dCap);
  float bodyCov = fillw(dAll, 0.22);

  // Metallic vertical sheen along the left-centre of the pole and bright highlight on the cap beacon.
  float sheen = 1.0 - smoothstep(0.0, poleHalfW * 0.75, abs(uv.x + poleHalfW * 0.28));
  float inCap = fillw(dCap, 0.20);
  float inBase = fillw(dBase, 0.20);
  float pls = clamp(p_pulse, 0.0, 1.5);

  vec3 shaftCol = mix(c0 * 0.85, c2, sheen * 0.62);
  vec3 baseCol = mix(c0 * 0.68, c1, 0.28 * (1.0 - smoothstep(0.0, 0.07 * sc, abs(dBase + 0.03 * sc))));
  vec3 capCol = mix(c1, c2, clamp(0.32 + 0.52 * pls, 0.0, 0.96));

  vec3 col = mix(shaftCol, baseCol, inBase * (1.0 - fillw(dPole, 0.16)));
  col = mix(col, capCol, inCap);

  float borderGuard = 1.0 - smoothstep(0.84, 0.95, max(abs(uv.x), abs(uv.y)));
  float beaconHalo = EDGE * (0.35 + 0.52 * min(pls, 1.3)) * halo(max(dCap, 0.0), (0.24 + 0.14 * pls) * sc) * borderGuard;
  vec3 outCol = mix(mix(c1, c2, 0.5), inked(col, dAll), clamp(bodyCov * 1.4, 0.0, 1.0));
  return vec4(outCol, clamp(max(bodyCov * borderGuard, beaconHalo), 0.0, 1.0));
}`,
});

export const latchGlint = defineShape({
  name: 'latch-glint',
  about:
    'A crisp overhead light ring and four-point glint popping at a stanchion cap when its queue rope pulls taut: ' +
    'ring in c0, hot centre glint in c1, outer sparkle points in c2.',
  params: {
    /** Expanding ring radius in uv space (<= 0.72). */
    radius: 0.45,
    /** Ring half-width in uv space. */
    width: 0.06,
    /** Glint star arm length in uv space. */
    starLen: 0.52,
    /** Strength 0..1. */
    strength: 1,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float str = clamp(p_strength, 0.0, 1.0);
  if (str < 0.04) return vec4(0.0);

  float r = length(uv);
  float w = max(p_width * str, PIXEL * 0.9);
  float dRing = abs(r - p_radius) - w;

  // Crisp 4-point overhead light glint centred on the stanchion latch.
  float sl = p_starLen * str;
  float armW = max(0.036 * str, PIXEL * 0.85);
  float dStarH = max(abs(uv.y) - armW * (1.0 - clamp(abs(uv.x) / max(sl, 0.01), 0.0, 0.85)), abs(uv.x) - sl);
  float dStarV = max(abs(uv.x) - armW * (1.0 - clamp(abs(uv.y) / max(sl, 0.01), 0.0, 0.85)), abs(uv.y) - sl);
  float dStar = min(dStarH, dStarV);

  float borderGuard = 1.0 - smoothstep(0.84, 0.95, max(abs(uv.x), abs(uv.y)));
  float ringCov = fillw(dRing, 0.14) * borderGuard;
  float starCov = fillw(dStar, 0.12) * borderGuard;
  float bodyCov = max(ringCov, starCov);

  vec3 col = mix(c0, c2, clamp(starCov * 0.7 / max(bodyCov, 0.001), 0.0, 1.0));
  col = mix(col, c1, clamp((1.0 - smoothstep(0.0, 0.22 * str, r)) * 0.85, 0.0, 0.95));

  float glowA = EDGE * 0.55 * str * halo(max(min(dRing, dStar), 0.0), 0.14 * str) * borderGuard;
  return vec4(col, clamp(max(bodyCov, glowA) * (EDGE < 0.2 ? 1.0 : str), 0.0, 1.0));
}`,
});
