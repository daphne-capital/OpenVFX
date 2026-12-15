// A directional star-shaped pistol muzzle flash: 3 to 7 sharp flame points longest along +x,
// with a hot core at the barrel tip and optional twin right-angle muzzle-brake side petals.
import { defineShape } from '../core/define.ts';

export const muzzleStar = defineShape({
  name: 'muzzle-star',
  about: 'A bright directional star muzzle flash pointing along +x with 3 to 7 sharp flame petals and optional right-angle muzzle-brake vents.',
  params: {
    /** Barrel tip offset along x in uv units (-1..1). Set to -posX / hw to pin the barrel tip to world (0, 0). */
    originX: -0.44,
    /** Number of star points (3..7, rounded to a whole number). */
    petals: 4,
    /** Forward reach of the longest +x flame tongue in uv units. */
    reach: 1.32,
    /** Overall scale multiplier (0..1); animate cleanly to 0 at the end of the flash. */
    scale: 1,
    /** Twin right-angle (+y / -y) muzzle-brake side petals: 0 off, 1 full side vents. */
    brake: 0,
    /** Soft halo strength on glowing themes. */
    bloom: 1,
  },
  glsl: `float muzzleSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float muzzlePetal(vec2 q, float ang, float len, float wid) {
  vec2 dir = vec2(cos(ang), sin(ang));
  float along = dot(q, dir);
  float t = clamp(along / max(len, 1e-4), 0.0, 1.0);
  vec2 segP = dir * (t * len);
  // Crisp flame-point profile: full at the barrel base, sharpening smoothly to a needle tip at t = 1.
  float w = wid * pow(1.0 - t, 1.3) * smoothstep(-0.08, 0.14, t);
  return length(q - segP) - w;
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_originX, 0.0);
  float sc = clamp(p_scale, 0.0, 1.4);
  float live = step(0.02, sc);
  float count = clamp(floor(p_petals + 0.5), 3.0, 7.0);
  float isEven = 1.0 - mod(count, 2.0);
  float sidePairs = floor((count - 1.0 - isEven) * 0.5 + 0.5);
  float seed = floor(SEED * 97.0) * 0.67 + 2.1;

  float reach = p_reach * sc;
  // Hot muzzle hub right at the barrel tip.
  float d = length(q - vec2(0.06 * reach, 0.0)) - 0.155 * reach;

  // Point 0: dominant razor-sharp forward flame tongue along +x.
  float j0 = (hash21(vec2(1.0, seed)) - 0.5) * 0.06;
  d = muzzleSmin(d, muzzlePetal(q, j0, reach, 0.185 * reach), 0.07 * reach);

  // Side flame petals fanning symmetrically above and below +x (at most 3 pairs = 6 petals).
  // Kept inside +-1.08 rad so twin +-90 deg muzzle-brake vents stand cleanly apart when active.
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float pairIdx = floor(fi * 0.5);
    float sgn = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
    float on = step(pairIdx, sidePairs - 0.5);
    float hA = hash21(vec2(fi + 5.0, seed));
    float hL = hash21(vec2(fi + 19.0, seed));

    float frac = (pairIdx + 1.0) / max(sidePairs + 0.3, 1.0);
    float baseA = mix(0.42, 1.06, frac);
    float ang = sgn * (baseA + (hA - 0.5) * 0.12);
    float pLen = reach * mix(0.66, 0.44, frac) * (0.86 + 0.26 * hL);
    float pWid = pLen * 0.24;

    float dp = mix(9.0, muzzlePetal(q, ang, pLen, pWid), on);
    d = muzzleSmin(d, dp, 0.06 * reach);
  }

  // Even petal counts (4, 6) get a compact rear breech flare for a classic directional 4-point star.
  float rearLen = reach * 0.3 * (0.88 + 0.24 * hash21(vec2(31.0, seed)));
  float dRear = mix(9.0, muzzlePetal(q, 3.14159265, rearLen, 0.24 * rearLen), isEven);
  d = muzzleSmin(d, dRear, 0.05 * reach);

  // Optional twin right-angle (+90 / -90 deg) muzzle-brake side petals venting cleanly at the barrel collar.
  float brk = clamp(p_brake, 0.0, 1.0);
  if (brk > 0.05) {
    float bLen = reach * 0.58 * brk * (0.9 + 0.2 * hash21(vec2(47.0, seed)));
    float bWid = 0.135 * reach * brk;
    vec2 qb = q - vec2(-0.04 * reach, 0.0);
    float dUp = muzzlePetal(qb, 1.5707963, bLen, bWid);
    float dDn = muzzlePetal(qb, -1.5707963, bLen, bWid);
    d = muzzleSmin(d, min(dUp, dDn), 0.035 * reach);
  }

  float bodyA = fill(d) * live;
  float glowA = EDGE * 0.72 * p_bloom * halo(max(d, 0.0), 0.18 * max(sc, 0.2)) * live;
  float a = max(bodyA, glowA);

  // Hot c1 core in the middle, rich c0 main colour along the flame petals, c2 at the sharp tips.
  float distNorm = length((q - vec2(0.14 * reach, 0.0)) * vec2(0.76, 1.25)) / max(reach, 0.01);
  float innerHot = clamp(1.0 - distNorm * 1.55, 0.0, 1.0);
  float tipMix = smoothstep(0.42, 0.96, distNorm);
  vec3 flame = mix(c0, c2, tipMix * 0.55);
  flame = mix(flame, c1, smoothstep(0.14, 0.74, innerHot));
  vec3 rgb = mix(c0, flame, bodyA);
  rgb = inked(rgb, d * 1.5);

  return vec4(rgb, a);
}`,
});
