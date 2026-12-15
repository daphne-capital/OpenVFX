// Custom shapes for ice.skijoring-rope-run: snowy winter start gate with dropping starter flag & frost breath clouds.
import { defineShape } from '../core/define.ts';

/**
 * Snowy alpine start-gate post with a bright starter pennant flag that stands raised, flutters
 * in the cold air, then drops sharply downward across the starting line to launch the skijoring run!
 * Uses c0 (snow-capped timber gate post & frost sheen), c1 (timber frame & shadowed snow bank) and c2 (starter flag).
 */
export const startGateFlag = defineShape({
  name: 'start-gate-flag',
  about: 'Snow-capped alpine skijoring start-gate post with a bright starter flag that drops on launch.',
  thin: '',
  params: {
    drop: 0.0,
    cold: 1.0,
    flutter: 1.0,
    bloom: 0.65,
  },
  glsl: `float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  // Scale inward so both raised and dropped flag arcs stay comfortably inside the quad borders.
  vec2 p = uv * 1.28;

  // 1. Snow-banked start line mound + sturdy alpine wooden gate post with horizontal start bar.
  float dMound = length((p - vec2(0.0, -0.68)) * vec2(0.68, 2.2)) - 0.36;
  float dPost = sdRoundBox(p - vec2(-0.14, -0.06), vec2(0.085, 0.62), 0.025);
  float dCap = sdRoundBox(p - vec2(-0.14, 0.56), vec2(0.13, 0.06), 0.025);
  float dRail = sdRoundBox(p - vec2(-0.46, -0.24), vec2(0.32, 0.055), 0.02);
  float dGate = min(min(dPost, dCap), min(dRail, dMound));

  // 2. Starter flag pole & waving triangular pennant dropping cleanly clockwise downward (+x -> -y) as p_drop goes 0 -> 1!
  vec2 pivot = vec2(-0.08, 0.34);
  float dropAng = clamp(p_drop, 0.0, 1.0) * 1.95;
  vec2 fp = rot2(-dropAng) * (p - pivot);
  float dStaff = sdRoundBox(fp - vec2(0.0, 0.24), vec2(0.036, 0.28), 0.015);

  // Fluttering pennant cloth extending right (+x) from the upper staff.
  float wave = 0.035 * p_flutter * sin(U * 6.2831853 * 3.0 + fp.x * 9.0) * clamp(fp.x / 0.46, 0.0, 1.0);
  vec2 clothP = fp - vec2(0.03, 0.36 + wave);
  float taperH = 0.16 * (1.0 - 0.84 * clamp(clothP.x / 0.48, 0.0, 1.0));
  float dCloth = max(max(-clothP.x, clothP.x - 0.48), abs(clothP.y) - max(taperH, 0.016));
  float dPivotPin = length(p - pivot) - 0.056;

  float moundMask = fillw(dMound, 0.32);
  float gateMask = fillw(min(min(dPost, dCap), dRail), 0.32);
  float staffMask = fillw(dStaff, 0.16);
  float clothMask = fillw(dCloth, 0.22);
  float pinMask = fillw(dPivotPin, 0.14);

  float frostRim = smoothstep(-0.15, 0.55, p.y + 0.3) * clamp(0.2 + 0.42 * p_cold, 0.0, 0.95);
  vec3 moundCol = inked(mix(c1, c0, 0.45 + 0.5 * frostRim), dMound);
  vec3 postCol = inked(mix(c1, c0, 0.25 + 0.55 * frostRim), min(min(dPost, dCap), dRail));
  vec3 staffCol = inked(mix(c1, c0, 0.5), dStaff);
  float stripe = 1.0 - smoothstep(0.02, 0.06, abs(clothP.y));
  vec3 clothCol = inked(mix(c2, c0, stripe * 0.28), dCloth * max(1.0, 0.09 / max(taperH, 0.02)));
  vec3 pinCol = inked(c0, dPivotPin);

  float dUnion = min(dGate, min(dStaff, min(dCloth, dPivotPin)));
  float solid = max(max(moundMask, gateMask), max(staffMask, max(clothMask, pinMask)));
  vec3 solidCol = moundCol;
  solidCol = mix(solidCol, postCol, gateMask);
  solidCol = mix(solidCol, staffCol, staffMask);
  solidCol = mix(solidCol, clothCol, clothMask);
  solidCol = mix(solidCol, pinCol, pinMask);

  float borderFade = 1.0 - smoothstep(0.82, 0.96, max(abs(uv.x), abs(uv.y)));
  float glow = EDGE * p_bloom * (0.28 + 0.22 * p_cold) * halo(max(dUnion, 0.0), 0.14) * borderFade;
  float alpha = max(solid, glow);
  vec3 glowCol = mix(c0, c2, 0.4);
  return vec4(mix(glowCol, solidCol, clamp(solid / max(alpha, 0.0001), 0.0, 1.0)), alpha);
}`,
});

/**
 * Layered cold-air breath vapour clouds that puff out slowly beside the snowy start line,
 * hang briefly in still air, then shear and dissipate cleanly into the blue cold when the flag drops.
 * Uses c0 (pale icy vapour body), c1 (cool winter underside shadow) and c2 (frosty sunlit rim).
 */
export const breathPlume = defineShape({
  name: 'breath-plume',
  about: 'Layered winter breath clouds that puff, hang in cold air, then shear back and dissolve cleanly.',
  thin: '',
  params: {
    puffs: 2.0,
    scatter: 0.0,
    cold: 1.0,
    bloom: 0.72,
  },
  glsl: `float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// One sculpted organic breath cloud built from 3 overlapping billowy puffs that stretch horizontally on scatter.
float sdCloudLobe(vec2 p, float r, float stretch) {
  vec2 q = vec2(p.x / max(stretch, 1.0), p.y * (1.0 + 0.32 * (stretch - 1.0)));
  float lobeA = length(q) - r;
  float lobeB = length(q - vec2(-r * 0.82, -r * 0.1)) - r * 0.72;
  float lobeC = length(q - vec2(r * 0.7, r * 0.18)) - r * 0.64;
  return smin(lobeA, smin(lobeB, lobeC, r * 0.36), r * 0.36);
}

vec4 shape(vec2 uv) {
  vec2 p = uv * 1.28;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float count = clamp(floor(p_puffs + 0.5), 1.0, 3.0);
  float sc = clamp(p_scatter, 0.0, 1.0);
  float stretch = 1.0 + 0.72 * sc;
  // Shrink and fade completely to zero before sc hits 1.0 so no faint ghosts linger at the end!
  float lifeLeft = clamp(1.0 - sc * 1.15, 0.0, 1.0);
  float shrink = pow(lifeLeft, 0.85);

  float d = 10.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, count);
    // Natural staggered cloud offsets rather than a uniform diagonal line.
    vec2 base = vec2(
      0.22 - fi * 0.28 - sc * (0.28 + fi * 0.16),
      0.16 - 0.18 * mod(fi, 2.0) + 0.09 * fi * (0.5 + sc)
    );
    float rad = (0.31 - 0.035 * fi) * max(shrink, 0.001);
    float dc = sdCloudLobe(p - base, rad, stretch);
    d = min(d, mix(10.0, dc, on));
  }

  float minCut = EDGE < 0.2 ? max(2.2 * px, 0.06) : max(1.2 * px, 0.025);
  float cut = step(minCut, 0.31 * shrink);
  float softFade = EDGE >= 0.2 ? lifeLeft : 1.0;
  float body = fillw(d, 0.36) * cut * softFade;

  float shadeY = smoothstep(-0.35, 0.35, p.y);
  float rim = 1.0 - smoothstep(0.0, 0.09 + 0.04 * p_cold, abs(d + 0.04));
  vec3 cloudCol = mix(c1, c0, 0.28 + 0.58 * shadeY);
  cloudCol = mix(cloudCol, c2, clamp(0.12 * (p_cold - 0.3) + rim * (0.25 + 0.35 * p_cold), 0.0, 0.9));
  vec3 inkedCol = inked(cloudCol, d);

  float borderFade = 1.0 - smoothstep(0.82, 0.96, max(abs(uv.x), abs(uv.y)));
  float glow = EDGE * p_bloom * (0.4 + 0.25 * p_cold) * lifeLeft * halo(max(d, 0.0), 0.16) * borderFade * cut;
  float alpha = max(body, glow);
  vec3 glowCol = mix(c0, c2, 0.45);
  return vec4(mix(glowCol, inkedCol, clamp(body / max(alpha, 0.0001), 0.0, 1.0)), alpha);
}`,
});
