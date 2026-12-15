// Shapes for water.ink-cake-wash: a shallow clay dish of clear water holding a dark carved block of ink cake,
// with curling ink wash clouds lifting off its edges and fading into a soft tint across the water.
import { defineShape } from '../core/define.ts';

/** Shallow hand-thrown clay dish filled with clear water and a soft meniscus highlight. */
export const inkClayDish = defineShape({
  name: 'ink-clay-dish',
  about: 'A shallow bevelled clay dish holding clear water with a bright meniscus sheen and ceramic rim.',
  params: {
    clarity: 0.72,
    tint: 0.0,
    open: 1.0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.001) return vec4(0.0);

  vec2 p = uv / max(op, 0.08);
  float r = length(p);
  float outerR = 0.86;
  float innerR = 0.69;
  float dDish = r - outerR;
  float dishMask = fillw(dDish * op, 0.45);

  // Inner shallow water pool recessed inside the raised clay lip.
  float dPool = r - innerR;
  float poolMask = fillw(dPool * op, 0.40);
  float rimMask = clamp(dishMask - poolMask, 0.0, 1.0);

  // Subtle 3/4 bevel lighting: upper-left light source warms the outer clay lip and casts a soft inner lip shadow.
  float lightDir = clamp(0.55 - 0.35 * p.x + 0.45 * p.y, 0.0, 1.0);
  float rimCurve = sin(clamp((r - innerR) / max(outerR - innerR, 0.01), 0.0, 1.0) * 3.14159);
  float lipBevel = smoothstep(innerR - 0.04, innerR + 0.05, r) * (1.0 - smoothstep(innerR + 0.05, outerR, r));

  // Earthenware clay dish rim painted in c0 (accent), deepened on the lower shadow side with c2 (secondary).
  vec3 clayCol = mix(c2 * 0.56, c0 * (0.64 + 0.36 * lightDir), 0.45 + 0.55 * rimCurve);
  clayCol = mix(clayCol, c1, lipBevel * (0.28 + 0.36 * lightDir));

  // Clear shallow water pool: high clarity starts bright & glassy with a crisp meniscus glint,
  // then softly deepens into an ink-tinted wash as p_tint rises.
  float clar = clamp(p_clarity, 0.0, 1.0);
  float washTint = clamp(p_tint, 0.0, 1.0);
  float radialDepth = clamp(r / innerR, 0.0, 1.0);
  float innerShadow = smoothstep(0.58, 1.0, radialDepth) * clamp(0.5 + 0.5 * p.y / max(innerR, 0.01), 0.0, 1.0);

  // Delicate curved water meniscus specular arc along the upper-left inside rim.
  float ang = atan(p.y, p.x);
  float arcBand = smoothstep(innerR - 0.14, innerR - 0.045, r) * (1.0 - smoothstep(innerR - 0.035, innerR, r));
  float arcSpan = smoothstep(0.55, 1.30, ang) * (1.0 - smoothstep(2.25, 2.95, ang));
  float waterSheen = arcBand * arcSpan * (0.42 + 0.58 * clar);

  // Subtle concentric water caustic ripple near the outer edge.
  float caustic = (0.5 + 0.5 * sin(r * 24.0 - T * 2.2)) * smoothstep(0.28, 0.86, radialDepth) * clar * 0.14;

  vec3 clearWater = mix(c1 * (0.64 + 0.30 * clar), c0 * (0.48 + 0.28 * clar), 0.28 + 0.34 * radialDepth);
  vec3 tintedWater = mix(clearWater, c2 * (0.38 + 0.22 * clar), washTint * (0.64 - 0.18 * clar) + (1.0 - clar) * 0.44);
  tintedWater = mix(tintedWater, c2 * 0.34, innerShadow * 0.40);
  tintedWater = mix(tintedWater, c1, clamp(waterSheen + caustic, 0.0, 0.90));

  if (EDGE < 0.2) {
    tintedWater = mix(tintedWater, c1, step(0.42, waterSheen) * 0.78);
  }

  vec3 bodyCol = mix(clayCol, tintedWater, poolMask);
  float haloA = EDGE * 0.09 * op * halo(max(dDish * op, 0.0), 0.06)
    * (1.0 - smoothstep(0.86, 0.99, abs(uv.x)))
    * (1.0 - smoothstep(0.86, 0.99, abs(uv.y)));
  float a = max(dishMask, haloA);
  vec3 finalCol = mix(c0, inked(bodyCol, dDish * op), clamp(dishMask / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/** Slow curling clouds of dissolving ink lifting off the ink cake edges and spreading across the dish water. */
export const inkWashCloud = defineShape({
  name: 'ink-wash-cloud',
  about: 'Swirling fluid clouds of ink lifting from the cake edges, curling outward and dissolving into the water.',
  params: {
    spread: 0.6,
    curl: 1.0,
    fade: 1.0,
    cake: 0.28,
    open: 1.0,
  },
  glsl: `
float sdBox2(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + vec2(r);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  float fd = clamp(p_fade, 0.0, 1.0);
  if (op <= 0.001 || fd <= 0.005) return vec4(0.0);

  vec2 p = uv / max(op, 0.08);
  float r = length(p);
  // Clip cleanly inside the shallow dish water pool (inner radius 0.67).
  float basinBound = 0.66 - r;
  if (basinBound <= -0.10) return vec4(0.0);

  // Distance outward from the tilted rectangular ink cake edges.
  vec2 cp = rot2(0.14) * p;
  vec2 cakeHalf = vec2(p_cake * 0.88, p_cake * 0.58);
  float dCake = sdBox2(cp, cakeHalf, 0.06);

  // Smooth, low-frequency spiral ink lobes (painterly sumi-e curls instead of noisy speckles).
  float ang = atan(p.y, p.x);
  float swirlAng = p_curl * 1.55 * smoothstep(0.0, 0.68, r);
  vec2 sp = rot2(swirlAng) * p;
  float seedOff = fract(PLAY * 13.7) * 6.0;
  float smoothFlow = fbm(sp * 2.15 + vec2(seedOff, -T * 0.16));
  float spiralWave = 0.5 + 0.5 * sin(ang * 3.0 - r * (4.8 + 2.4 * p_curl) + p_curl * 1.6 + seedOff);
  float eddyWave = 0.5 + 0.5 * sin(ang * 2.0 + r * 3.4 - p_curl * 1.1 - seedOff * 0.6);
  float curlField = 0.52 * smoothFlow + 0.32 * spiralWave + 0.16 * eddyWave;

  // Sweeping ink lobes expand outward from the cake edges as p_spread grows.
  float reach = clamp(p_spread, 0.05, 0.95) * 0.56;
  float lobe = (curlField - 0.44) * (0.30 + 0.14 * p_curl);
  float dCloud = dCake - reach - lobe;
  float dContained = max(dCloud, r - 0.66);

  // Dense ink hugs the submerged cake rim while outer curls marble softly into the clear water.
  float distNorm = clamp(max(dCake, 0.0) / max(reach + 0.14, 0.05), 0.0, 1.0);
  float marble = smoothstep(0.30, 0.78, 0.55 * spiralWave + 0.45 * smoothFlow);

  float coverage;
  if (EDGE < 0.2) {
    // Flat styles (toon/pixel): clean smooth sumi-e cloud silhouette that shrinks/erodes smoothly as fade drops.
    float erode = (1.0 - fd) * 0.34;
    float dFlat = dContained + erode;
    coverage = fillw(dFlat * op, 0.38) * step(0.16, fd);
  } else {
    float softEdge = 1.0 - smoothstep(-0.07, 0.17, dContained);
    float wispBreak = smoothstep(0.18, 0.82, curlField + 0.34 * (1.0 - distNorm));
    float basinSoft = smoothstep(-0.02, 0.08, basinBound);
    coverage = softEdge * (0.46 + 0.54 * wispBreak) * basinSoft * fd * (1.0 - 0.32 * distNorm);
  }

  // Paint dense near-cake ink in c1 (secondary), sweeping mid curls in c0 (primary), diluted edge sheen in c2 (core).
  vec3 col = mix(c1 * 0.58, c0 * (0.70 + 0.30 * marble), smoothstep(0.06, 0.66, distNorm));
  col = mix(col, mix(c0, c2, 0.56), smoothstep(0.44, 0.94, distNorm) * (0.45 + 0.55 * marble));
  if (EDGE < 0.2) {
    col = mix(c1 * 0.66, c0, step(0.28, distNorm));
    col = mix(col, mix(c0, c2, 0.46), step(0.66, distNorm));
    col = inked(col, (dContained + (1.0 - fd) * 0.34) * op);
  }
  return vec4(col, clamp(coverage, 0.0, 0.95));
}`,
});

/** Dark bevelled rectangular block of carved ink cake resting in the shallow clay dish. */
export const inkCakeBlock = defineShape({
  name: 'ink-cake-block',
  about: 'A bevelled rectangular block of solid carved ink cake with a moulded border and wet glistening edge.',
  params: {
    dissolve: 0.0,
    open: 1.0,
  },
  glsl: `
float sdCake(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + vec2(r);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.001) return vec4(0.0);

  vec2 p = vec2(uv.x * ASPECT, uv.y) / max(op, 0.08);
  // Gently softens its outer corner edge slightly as ink dissolves into the water.
  float dis = clamp(p_dissolve, 0.0, 1.0);
  float halfW = (ASPECT - 0.24) * (1.0 - 0.05 * dis);
  float halfH = 0.66 * (1.0 - 0.05 * dis);
  float cornerR = 0.12 + 0.05 * dis;
  // Subtle lower-right 3D extruded slab wall so the ink cake reads as a solid physical block in shallow water.
  float dTop = sdCake(p - vec2(-0.03, 0.04), vec2(max(halfW, 0.12), max(halfH, 0.12)), cornerR);
  float dBase = sdCake(p - vec2(0.05, -0.08), vec2(max(halfW, 0.12), max(halfH, 0.12)), cornerR);
  float dBlock = min(dTop, dBase);
  float body = fillw(dBlock * op, 0.36);
  float topMask = fillw(dTop * op, 0.34) * body;
  float sideMask = clamp(body - topMask, 0.0, 1.0);

  // Raised bevel border frame and carved central tablet recess on the upper face of the ink cake.
  vec2 tp = p - vec2(-0.03, 0.04);
  float dInner = sdCake(tp, vec2(max(halfW - 0.17, 0.06), max(halfH - 0.15, 0.06)), 0.06);
  float frameRidge = (1.0 - smoothstep(0.0, 0.065, abs(dInner))) * topMask;
  float recess = fillw(dInner * op, 0.30) * topMask;

  // Embossed horizontal calligraphic seal bars inside the central recessed tablet.
  float bar1 = fillw(sdCake(tp - vec2(0.0, 0.14), vec2(halfW * 0.38, 0.048), 0.02) * op, 0.24) * recess;
  float bar2 = fillw(sdCake(tp - vec2(0.0, -0.02), vec2(halfW * 0.26, 0.048), 0.02) * op, 0.24) * recess;
  float bar3 = fillw(sdCake(tp - vec2(0.0, -0.18), vec2(halfW * 0.34, 0.048), 0.02) * op, 0.24) * recess;
  float motif = clamp(bar1 + bar2 + bar3, 0.0, 1.0);

  // Top-left specular sheen + glistening wet waterline rim along the submerged edge.
  float bevelLight = clamp(0.50 - 0.36 * tp.x / max(halfW, 0.1) + 0.42 * tp.y / max(halfH, 0.1), 0.0, 1.0);
  float wetRim = (1.0 - smoothstep(0.0, 0.11, abs(dBlock))) * body * (0.45 + 0.55 * dis);

  // Dark rich ink block in c0 (secondary), deep shadowed side wall, wet edge in c1 (primary), embossed seal in c2 (core).
  vec3 col = c0 * (0.30 + 0.26 * bevelLight);
  col = mix(col, c0 * 0.20, recess * 0.58);
  col = mix(col, c0 * 0.18, sideMask * 0.72);
  col = mix(col, mix(c1, c2, 0.48), frameRidge * (0.50 + 0.35 * bevelLight));
  col = mix(col, c2, motif * (0.62 + 0.28 * bevelLight));
  col = mix(col, mix(c1, c2, 0.35), wetRim * 0.56);

  float haloA = EDGE * 0.24 * op * halo(max(dBlock * op, 0.0), 0.11)
    * (1.0 - smoothstep(0.84, 0.99, abs(uv.x)))
    * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));
  float a = max(body, haloA);
  vec3 finalCol = mix(c1, inked(col, dBlock * op), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});
