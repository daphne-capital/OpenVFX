// Forward-biased burst of radial light streaks and a sharp directional muzzle flare, for energy releases.
// At narrow p_angle it shoots a focused cone along +x; as p_angle approaches PI it opens into a full 360-degree burst.
// Streaks sweep out from p_tail to p_head and thin down with p_shrink, so flat themes exit cleanly without fading ghosts.
import { defineShape } from '../core/define.ts';

export const releaseCone = defineShape({
  name: 'release-cone',
  about: 'A fan of tapered radial light streaks and a sharp directional energy flare pointing along +x, opening to a full radial burst at angle PI.',
  params: {
    /** Origin offset along x in uv units (-1..1). Set to -posX / hw so the origin stays pinned to world (0, 0). */
    originX: -0.68,
    /** Half-angle of the cone in radians (0.15..3.1416). Above ~3.0 opens to a 360-degree radial burst. */
    angle: 0.78,
    /** Number of radial streaks across the fan (rounded to a whole number). */
    rays: 9,
    /** Maximum reach of the streaks in uv units from the origin. */
    reach: 1.55,
    /** Normalized leading edge of the streaks (0..1). */
    head: 1,
    /** Normalized trailing edge of the streaks (0..1); raise toward head to wipe streaks forward and out. */
    tail: 0,
    /** Base half-width of each streak at its thickest point, in uv units. */
    width: 0.068,
    /** Overall thickness multiplier (0..1); animate to 0 to shrink streaks cleanly away. */
    shrink: 1,
    /** Scale of the hot muzzle flare at the base of the cone (0..1); 0 hides the flare. */
    wedge: 0.75,
    /** Soft halo strength on glowing themes. */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float PI = 3.14159265;
  const float TAU = 6.2831853;
  vec2 q = uv - vec2(p_originX, 0.0);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float cone = clamp(p_angle, 0.15, PI);
  float isRound = step(3.02, cone);
  float count = max(3.0, floor(p_rays + 0.5));
  float seed = floor(SEED * 97.0) * 0.73 + 1.3;

  // Angular spacing and nearest ray index for a 3-neighbor check (exact smooth SDF, no polar seams).
  float stepA = isRound > 0.5 ? (TAU / count) : (2.0 * cone / max(count - 1.0, 1.0));
  float rotOff = isRound > 0.5 ? SEED * TAU : 0.0;
  float relA = isRound > 0.5 ? mod(ang - rotOff + TAU, TAU) : (ang + cone);
  float baseIdx = floor(relA / max(stepA, 1e-4) + 0.5);

  float dStreaks = 9.0;
  float streakHot = 0.0;
  float streakTip = 0.0;

  for (int j = -1; j <= 1; j++) {
    float rawIdx = baseIdx + float(j);
    float valid = 1.0;
    float idx = rawIdx;
    if (isRound > 0.5) {
      idx = mod(rawIdx + count * 4.0, count);
    } else {
      valid = step(-0.5, rawIdx) * step(rawIdx, count - 0.5);
      idx = clamp(rawIdx, 0.0, count - 1.0);
    }

    float h1 = hash21(vec2(idx + 1.0, seed));
    float h2 = hash21(vec2(idx + 17.0, seed));
    float h3 = hash21(vec2(idx + 37.0, seed));

    float jitterA = (h1 - 0.5) * stepA * 0.3;
    float rayA = isRound > 0.5
      ? (idx * stepA + rotOff + jitterA)
      : clamp(-cone + idx * stepA + jitterA, -cone, cone);

    // Centre streaks shoot furthest in directional mode, creating a forceful spearhead silhouette.
    float normA = isRound > 0.5 ? 0.0 : clamp(abs(rayA) / max(cone, 0.01), 0.0, 1.0);
    float centerBias = isRound > 0.5 ? 1.0 : (0.52 + 0.48 * cos(normA * 1.5708));
    float rLen = p_reach * centerBias * (0.72 + 0.28 * h2);

    float rTail = rLen * clamp(p_tail * (0.8 + 0.34 * h3), 0.0, 1.0);
    float rHead = rLen * clamp(p_head * (0.9 + 0.14 * h2), 0.0, 1.0);
    float segLen = rHead - rTail;

    vec2 dir = vec2(cos(rayA), sin(rayA));
    float along = dot(q, dir);
    float t = clamp((along - rTail) / max(segLen, 0.001), 0.0, 1.0);
    vec2 segP = dir * mix(rTail, rHead, t);

    // Sharp needle-lance profile: broad toward the rear-middle, razor tip ahead.
    float taper = pow(sin(t * PI), 0.72) * (1.22 - 0.52 * t);
    float wRay = p_width * (0.75 + 0.45 * h3) * taper * p_shrink;
    wRay = max(wRay, PIXEL * 0.65 * step(0.12, p_shrink) * step(0.08, taper));

    float live = valid * step(0.02, segLen) * step(0.04, p_shrink);
    float dRay = mix(9.0, length(q - segP) - wRay, live);
    if (dRay < dStreaks) {
      dStreaks = dRay;
      streakHot = clamp(1.0 - t * 0.8, 0.0, 1.0) * (1.0 - smoothstep(0.0, max(wRay, 0.005), length(q - segP)));
      streakTip = t;
    }
  }

  // Sleek directional spear-core along +x (only early in the burst; morphs to a tight core disc at angle PI).
  float wedgeLen = p_reach * 0.52 * p_wedge;
  float wt = clamp(q.x / max(wedgeLen, 0.001), 0.0, 1.0);
  // Concave tapering cone: widest near the origin, sharpening rapidly to a needle tip.
  float wRad = wedgeLen * (0.14 + 0.12 * sin(min(cone, 1.4))) * (1.0 - wt) * pow(1.0 - wt * 0.65, 0.7) * smoothstep(0.0, 0.08, wt + 0.04);
  float dSpear = length(q - vec2(wt * wedgeLen, 0.0)) - wRad;
  float dRoundCore = r - wedgeLen * 0.38;
  float roundMix = smoothstep(2.2, 3.0, cone);
  float dWedge = p_wedge > 0.04 ? mix(dSpear, dRoundCore, roundMix) : 9.0;

  float d = min(dStreaks, dWedge);
  float bodyA = fillw(d, max(p_width * 2.0, 0.11));
  float wedgeA = fillw(dWedge, 0.16);
  float glowA = EDGE * 0.62 * p_bloom * halo(max(d, 0.0), 0.12);
  float a = max(bodyA, glowA);

  // Colour: hot c1 core along the spear and streak spines, shading out through c0 to c2 tips.
  vec3 streakCol = mix(c0, c2, smoothstep(0.42, 1.0, streakTip));
  streakCol = mix(streakCol, c1, clamp(streakHot * 0.9, 0.0, 1.0));
  vec3 wedgeCol = mix(c0, c1, clamp(1.0 - r / max(wedgeLen, 0.01) * 0.75, 0.0, 1.0));
  vec3 rgb = mix(streakCol, wedgeCol, wedgeA);
  rgb = mix(c0, rgb, bodyA);
  // Crisp thin outline so toon streaks keep bright colour inside the ink edge.
  rgb = inked(rgb, d * 2.2);

  return vec4(rgb, a);
}`,
});
