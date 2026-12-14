// Screen shatter shapes (transition.shatter): a watertight jittered-triangle mesh of glass shards that crack outward
// from an impact origin, then burst, spin, tilt in 3D foreshortening, and fall away under gravity and wind.
// uv is -1..1 across the screen; q = uv * vec2(ASPECT, 1.0) gives round screen-centred coordinates of height 2.
import { defineShape } from '../core/define.ts';

/**
 * Shared triangle-mesh shatter solver. Each unit cell (ix, iy) of a jittered lattice is split along a seeded diagonal
 * into two irregular triangles (tri 0 and tri 1), partitioning the plane with zero gaps at prog = 0 and no boxy grid
 * lines. During the shatter (prog > 0) an inverse affine estimate locates the 3x3 neighbourhood of cells whose moving
 * triangles can cover screen point g, then every triangle in that 3x3 neighbourhood is tested in its rest space.
 */
const SHATTER_CORE = `
vec2 shHash2(vec2 p) {
  vec2 q = mod(p + vec2(PLAY * 23.17, PLAY * 41.31), 97.0);
  float h1 = fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453);
  float h2 = fract(sin(dot(q, vec2(269.5, 183.3))) * 43758.5453);
  return vec2(h1, h2);
}

vec4 shHash4(vec2 p, float id) {
  vec2 a = shHash2(p + vec2(id * 13.7, id * 7.3));
  vec2 b = shHash2(p + vec2(31.4 + id * 5.9, 17.2 + id * 11.1));
  return vec4(a, b);
}

vec2 shVert(vec2 ij) {
  // Jitter <= 0.34 per axis keeps every quad convex (no inverted triangles) while giving varied sharp glass shards.
  return ij + (shHash2(ij + vec2(19.3, 47.1)) - 0.5) * 0.68;
}

// Signed distance to a single directed edge from a to b (negative to the left of a -> b).
float shEdgeDist(vec2 p, vec2 a, vec2 b) {
  vec2 e = b - a;
  float elen = max(length(e), 0.0001);
  vec2 n = vec2(e.y, -e.x) / elen;
  return dot(p - a, n);
}

// Signed distance to a CCW triangle (a, b, c): negative inside, 0 on the boundary. Also outputs outward edge normal
// of the nearest edge for directional 3D glass bevel lighting.
float shTriDist(vec2 p, vec2 a, vec2 b, vec2 c, out vec2 edgeNorm) {
  float area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  vec2 tb = area >= 0.0 ? b : c;
  vec2 tc = area >= 0.0 ? c : b;
  float d0 = shEdgeDist(p, a, tb);
  float d1 = shEdgeDist(p, tb, tc);
  float d2 = shEdgeDist(p, tc, a);

  vec2 e0 = tb - a;
  vec2 n0 = vec2(e0.y, -e0.x) / max(length(e0), 0.0001);
  vec2 e1 = tc - tb;
  vec2 n1 = vec2(e1.y, -e1.x) / max(length(e1), 0.0001);
  vec2 e2 = a - tc;
  vec2 n2 = vec2(e2.y, -e2.x) / max(length(e2), 0.0001);

  float d = d0;
  edgeNorm = n0;
  if (d1 > d) { d = d1; edgeNorm = n1; }
  if (d2 > d) { d = d2; edgeNorm = n2; }
  return d;
}

struct ShardHit {
  float inside;     // 1.0 when a shard covers this point, else 0.0
  float dist;       // signed distance to shard edge in grid units (negative inside)
  float depth;      // front-most shard depth key for deterministic overlap
  float localT;     // per-shard fall progress 0..1
  float facet;      // facet illumination 0..1
  float tiltFlash;  // specular catchlight peak when shard tilts toward viewer
  float edgeScale;  // inverse scale factor so rims keep screen-consistent thickness
  float cDist;      // centroid distance from impact origin in grid units
  float bevelLit;   // directional edge bevel lighting 0..1
  vec2 restG;       // point in original rest grid space (for scene-image warp)
  vec4 rnd;         // per-shard random tuple
};

ShardHit evalShatter(vec2 g, float prog, float blast, float grav, float wind, float spinAmt, float calm, float cel) {
  ShardHit best;
  best.inside = 0.0;
  best.dist = 10.0;
  best.depth = -10.0;
  best.localT = 0.0;
  best.facet = 0.5;
  best.tiltFlash = 0.0;
  best.edgeScale = 1.0;
  best.cDist = length(g);
  best.bevelLit = 0.5;
  best.restG = g;
  best.rnd = vec4(0.5);

  // Inverse of the bulk affine motion (radial expansion + parabolic gravity/wind drift) to centre the 3x3 cell search.
  float sBulk = calm > 0.5 ? 0.0 : clamp(prog, 0.0, 1.0);
  float s2 = sBulk * sBulk;
  float expand = 1.0 + blast * 0.64 * sBulk;
  vec2 drift = vec2(wind * s2, -grav * 0.72 * s2);
  vec2 gEst = (g - drift) / max(expand, 0.25);
  vec2 baseCell = floor(gEst);

  // Crisp cutoff size: flat/pixel themes snap away cleanly before shards become 1-pixel stray dots.
  float minShrink = mix(0.14, 0.24, cel);

  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      vec2 cell = baseCell + vec2(float(dx), float(dy));
      vec2 v00 = shVert(cell);
      vec2 v10 = shVert(cell + vec2(1.0, 0.0));
      vec2 v01 = shVert(cell + vec2(0.0, 1.0));
      vec2 v11 = shVert(cell + vec2(1.0, 1.0));
      float diag = step(0.5, shHash2(cell + vec2(71.7, 13.9)).x);

      for (int tri = 0; tri < 2; tri++) {
        vec2 a = v00;
        vec2 b = tri == 0 ? v10 : (diag > 0.5 ? v11 : v01);
        vec2 c = tri == 0 ? (diag > 0.5 ? v11 : v01) : (diag > 0.5 ? v01 : v11);
        if (diag <= 0.5 && tri == 1) {
          a = v10;
          b = v11;
          c = v01;
        }
        vec2 ctr = (a + b + c) / 3.0;
        vec4 r = shHash4(cell, float(tri) + 1.0);
        float cDist = length(ctr);

        // Shards near the impact origin explode outward first, opening a dramatic expanding hole into the new scene.
        float lag = clamp(cDist * 0.062 + r.x * 0.07, 0.0, 0.28);
        float lt = prog <= 0.0001 ? 0.0 : clamp((prog - lag) / max(1.0 - lag, 0.05), 0.0, 1.0);

        // Shrink cleanly to zero by lt = 0.86 so even stepped 12 fps themes are completely empty well before the end.
        float shrink = 1.0 - smoothstep(0.54, 0.86, lt);
        float alive = step(minShrink, shrink);

        // Motion: bulk affine expansion + gravity/wind + bounded per-shard impulse so shards never clip cell bounds.
        float lt2 = lt * lt;
        vec2 radDir = ctr / max(cDist, 0.001);
        float centreKick = mix(0.36, 0.16, clamp(cDist * 0.35, 0.0, 1.0));
        vec2 kick = (radDir * (centreKick + 0.18 * r.y) + (r.zw - 0.5) * 0.20) * blast * lt;
        vec2 bulkPos = ctr * (1.0 + blast * 0.64 * lt) + vec2(wind * lt2, -grav * 0.72 * lt2);
        vec2 movedCtr = calm > 0.5 ? ctr : (bulkPos + kick);

        // 2D spin and smooth 3D tumble foreshortening around a per-shard axis (one clean turn, no strobing).
        float spinAng = calm > 0.5 ? 0.0 : (r.y - 0.5) * 2.2 * spinAmt * lt;
        float tiltAxis = r.z * 6.2831853;
        float tiltAng = calm > 0.5 ? 0.0 : (0.55 + 0.95 * r.w) * spinAmt * lt;
        float tiltCos = cos(tiltAng);
        float tiltSq = max(0.18, abs(tiltCos));

        // Inverse transform screen point g back into the triangle's rest frame.
        vec2 rel = g - movedCtr;
        rel = rot2(-spinAng) * rel;
        rel = rot2(-tiltAxis) * rel;
        rel.y /= tiltSq;
        rel = rot2(tiltAxis) * rel;
        float invScale = 1.0 / max(shrink, 0.04);
        rel *= invScale;
        vec2 pRest = ctr + rel;

        vec2 eNorm;
        float dRest = shTriDist(pRest, a, b, c, eNorm) * shrink;
        float eScale = max(shrink * sqrt(tiltSq), 0.18);

        // Rotate edge normal into screen space to light top-left glass bevels brighter than bottom-right edges.
        vec2 scrNorm = rot2(spinAng) * eNorm;
        float bLit = clamp(0.5 + 0.5 * dot(scrNorm, vec2(-0.65, 0.76)), 0.0, 1.0);

        // Depth sorting: inner burst shards fly forward over outer shards cleanly.
        float zKey = r.w + lt * (0.7 - 0.16 * min(cDist, 3.0)) + (dRest < 0.0 ? 0.0 : -5.0);
        float take = alive * step(dRest, 0.0) * step(best.depth, zKey);

        // Facet lighting: distinct per-shard base tone smoothly modulated by its 3D tumble angle.
        float litVal = clamp(0.18 + 0.66 * r.x + 0.22 * sin(tiltAng + r.y * 6.2831853), 0.0, 1.0);
        float flash = pow(max(0.0, sin(clamp(lt * 1.35 + r.z * 0.4, 0.0, 1.0) * 3.14159)), 3.0) * smoothstep(0.02, 0.18, lt) * (1.0 - smoothstep(0.58, 0.84, lt));

        best.inside = mix(best.inside, 1.0, take);
        best.dist = mix(best.dist, dRest, take);
        best.depth = mix(best.depth, zKey, take);
        best.localT = mix(best.localT, lt, take);
        best.facet = mix(best.facet, litVal, take);
        best.tiltFlash = mix(best.tiltFlash, flash, take);
        best.edgeScale = mix(best.edgeScale, eScale, take);
        best.cDist = mix(best.cDist, cDist, take);
        best.bevelLit = mix(best.bevelLit, bLit, take);
        best.restG = mix(best.restG, pRest, take);
        best.rnd = mix(best.rnd, r, take);
      }
    }
  }
  return best;
}

// Rest-state crack distance: exact distance to the nearest triangular shard boundary at prog = 0.
float restMeshEdge(vec2 g) {
  vec2 cell = floor(g);
  float best = 10.0;
  vec2 dummyNorm;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      vec2 nc = cell + vec2(float(dx), float(dy));
      vec2 p00 = shVert(nc);
      vec2 p10 = shVert(nc + vec2(1.0, 0.0));
      vec2 p01 = shVert(nc + vec2(0.0, 1.0));
      vec2 p11 = shVert(nc + vec2(1.0, 1.0));
      float dg = step(0.5, shHash2(nc + vec2(71.7, 13.9)).x);
      for (int tri = 0; tri < 2; tri++) {
        vec2 a = p00;
        vec2 b = tri == 0 ? p10 : (dg > 0.5 ? p11 : p01);
        vec2 c = tri == 0 ? (dg > 0.5 ? p11 : p01) : (dg > 0.5 ? p01 : p11);
        if (dg <= 0.5 && tri == 1) {
          a = p10;
          b = p11;
          c = p01;
        }
        float d = abs(shTriDist(g, a, b, c, dummyNorm));
        best = min(best, d);
      }
    }
  }
  return best;
}
`;

/**
 * Scene-image warp: inside each moving, spinning, tilting triangular glass shard, samples the pre-shatter scene image
 * at that shard's rest-space coordinates, carrying pieces of the old picture away as the new scene is uncovered behind.
 */
export const shatterWarp = defineShape({
  name: 'shatter-warp',
  about: 'Carries pieces of the scene image away on tilting, spinning triangular glass shards.',
  params: { prog: 0, shards: 5, ox: 0, oy: 0.05, blast: 0.82, grav: 2.2, wind: 0, spin: 1.2 },
  warp: true,
  glsl: `${SHATTER_CORE}
vec2 warp(vec2 uv) {
  if (p_prog <= 0.001) return vec2(0.0);
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 orig = vec2(p_ox * ASPECT, p_oy);
  float cellScale = max(p_shards * 0.5, 0.5);
  vec2 g = (q - orig) * cellScale;
  ShardHit h = evalShatter(g, p_prog, p_blast, p_grav, p_wind, p_spin, 0.0, 0.0);
  if (h.inside < 0.5) return vec2(0.0);
  vec2 qOrig = orig + h.restG / cellScale;
  return (qOrig - q) * 0.5;
}`,
});

/**
 * The glass shard bodies: locks in irregularly shard-by-shard behind the racing crack web to cover the screen at
 * 'covered', then splits into multifaceted triangular glass shards that tilt, spin and fall away outward.
 * Unrecoloured, draws sleek dark smoked glass tinted by c0/c1/c2; recoloured (whole 1), paints directly with c0
 * (lit facets), c1 (deep shadowed facets) and c2 (diagonal specular glass bands).
 */
export const shatterPanes = defineShape({
  name: 'shatter-panes',
  about: 'Multifaceted triangular glass shards that cover the screen on break and tumble outward to reveal the new scene.',
  params: {
    prog: 0, cover: 0, shards: 5, ox: 0, oy: 0.05, blast: 0.82, grav: 2.2, wind: 0, spin: 1.2, bevel: 1, px: 0, whole: 0, calm: 0,
  },
  glsl: `${SHATTER_CORE}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 orig = vec2(p_ox * ASPECT, p_oy);
  float cellScale = max(p_shards * 0.5, 0.5);
  vec2 g = (q - orig) * cellScale;
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));

  float pxUv = PIXEL > 0.0 ? PIXEL : max(length(vec2(dFdx(uv.y), dFdy(uv.y))), 0.0025);
  float aa = max(pxUv * cellScale * 1.1, EDGE * 0.016);

  ShardHit h = evalShatter(g, p_prog, p_blast, p_grav, p_wind, p_spin, p_calm, cel);
  float shapeCov = h.inside * mix(1.0 - smoothstep(-aa, aa * 0.35, h.dist), 1.0, cel);

  // During the crack phase (prog == 0), reveal glass panes irregularly SHARD-BY-SHARD from the impact origin (never
  // as a round circle!). Soft themes ease each shard in smoothly to prevent abrupt luminance snaps.
  float maxReachG = length(vec2(ASPECT, 1.0) + abs(orig)) * cellScale;
  float shardThreshold = h.cDist / max(maxReachG, 0.5) + (h.rnd.x - 0.35) * 0.22;
  float wavePos = p_cover * 1.28 - 0.14;
  float preSoft = smoothstep(shardThreshold - 0.16, shardThreshold + 0.04, wavePos);
  float preFlat = step(shardThreshold, wavePos);
  float preMask = p_prog > 0.001 ? 1.0 : mix(preSoft, preFlat, cel) * step(0.04, p_cover);

  // Reduced-motion calm dissolve: shards stay in place and dissolve cleanly shard-by-shard from impact outward.
  float calmStart = 0.08 + clamp(h.cDist / max(maxReachG, 0.5), 0.0, 1.0) * 0.32 + h.rnd.x * 0.14;
  float calmDissolve = 1.0 - smoothstep(calmStart, calmStart + 0.34, p_prog);
  float bodyCov = shapeCov * preMask * mix(1.0, calmDissolve, step(0.5, p_calm));
  if (bodyCov <= 0.003) return vec4(c0, 0.0);

  // Facet shading: crisp two-tone glass planes catching primary vs secondary light, plus a smooth diagonal sheen.
  float fBand = mix(h.facet, step(0.48, h.facet), cel);
  float diagCoord = dot(h.restG, vec2(0.766, 0.643)) + h.rnd.z * 3.0 + h.localT * 0.45;
  float sheenWave = abs(fract(diagCoord * 0.55) - 0.5);
  float sheen = mix(1.0 - smoothstep(0.05, 0.18, sheenWave), step(sheenWave, 0.10), cel) * (0.40 + 0.45 * step(0.34, h.rnd.y));

  // Unrecoloured: sleek obsidian-smoked mirror glass (deep INK tinted with c0/c1 and crisp c2 sheen). In reduced
  // motion, keep facets calm and deep so they never cause a brightness flash on dark backgrounds while staying clear
  // on mid and light backgrounds. Recoloured (whole > 0.5): pure c0/c1/c2 facets with zero theme ink left behind.
  float tintLit = p_calm > 0.5 ? 0.26 : 0.46;
  float tintDark = p_calm > 0.5 ? 0.16 : 0.22;
  float sheenAmt = p_whole > 0.5 ? 0.68 : (p_calm > 0.5 ? 0.24 : 0.48);
  vec3 baseLit = p_whole > 0.5 ? c0 : mix(INK, c0, tintLit);
  vec3 baseDark = p_whole > 0.5 ? c1 : mix(INK, c1, tintDark);
  vec3 paneCol = mix(baseDark, baseLit, fBand);
  paneCol = mix(paneCol, c2, sheen * sheenAmt);

  // Crisp ink border on flat/pixel unrecoloured shards so overlapping comic/pixel glass triangles separate cleanly.
  float rimW = (0.036 + 0.015 * p_bevel) * h.edgeScale;
  float outInk = step(-rimW, h.dist);
  if (p_whole < 0.5 && cel > 0.5) paneCol = mix(paneCol, INK, outInk * 0.78);

  // Soft themes: strong cover right at 'covered', easing to ~0.58 smoked glass while flying so a warped scene picture
  // shines clearly through every tumbling shard. Flat/pixel themes stay 100% solid until clean shrink cutoff.
  float softAlpha = mix(0.84, 0.58, smoothstep(0.04, 0.26, h.localT)) * (1.0 - smoothstep(0.66, 0.85, h.localT));
  float preRamp = p_prog > 0.001 ? 1.0 : smoothstep(0.05, 0.75, p_cover);
  float alpha = bodyCov * mix(softAlpha * preRamp, 1.0, cel);
  return vec4(paneCol, clamp(alpha, 0.0, 1.0));
}`,
});

/**
 * Racing crack lines: razor-sharp jagged fracture rays and concentric spiderweb seams racing outward from the impact
 * origin during the crack phase, handing off cleanly to the flying shard bevels right after the break.
 */
export const shatterCracks = defineShape({
  name: 'shatter-cracks',
  about: 'Sharp jagged glass crack lines racing outward from the impact point and tracing the fracture web.',
  params: { reach: 0, shards: 5, ox: 0, oy: 0.05, bevel: 1, px: 0, whole: 0, fade: 1 },
  glsl: `${SHATTER_CORE}
vec4 shape(vec2 uv) {
  if (p_reach <= 0.001 || p_fade <= 0.001) return vec4(c0, 0.0);
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 orig = vec2(p_ox * ASPECT, p_oy);
  vec2 rel = q - orig;
  float r = length(rel);
  float maxReach = length(vec2(ASPECT, 1.0) + abs(orig));
  float front = p_reach * maxReach * 1.1;
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));

  float pxUv = PIXEL > 0.0 ? PIXEL : max(length(vec2(dFdx(uv.y), dFdy(uv.y))), 0.0025);
  // Razor-sharp glass cracks: crisp thin fissures instead of thick neon wireframe bars.
  float lineW = max((0.0055 + 0.0045 * p_bevel), pxUv * 1.0);

  // 1. Primary jagged radial fracture rays (8 uneven zigzag glass cracks racing outward from impact point).
  float rayMin = 10.0;
  float ang = atan(rel.y, rel.x + 1e-5);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float baseA = (fi + 0.14 + 0.72 * shHash2(vec2(fi * 3.7, 9.1)).x) * 0.78539816;
    float seg = floor(r * 6.5 + fi);
    float segF = fract(r * 6.5 + fi);
    float j0 = (shHash2(vec2(seg, fi * 5.3)).x - 0.5) * 0.28;
    float j1 = (shHash2(vec2(seg + 1.0, fi * 5.3)).x - 0.5) * 0.28;
    float kink = mix(j0, j1, segF) * smoothstep(0.015, 0.22, r);
    float da = abs(atan(sin(ang - baseA - kink), cos(ang - baseA - kink)));
    float dRay = da * max(r, 0.05);
    float rayLen = front * (0.80 + 0.30 * shHash2(vec2(fi * 11.3, 2.7)).x);
    float inTip = 1.0 - smoothstep(rayLen - 0.06, rayLen, r);
    float dClipped = mix(10.0, dRay, step(0.001, inTip));
    rayMin = min(rayMin, dClipped);
  }
  float tipTap = clamp(1.0 - r / max(front, 0.05), 0.22, 1.0);
  float rayCov = mix(1.0 - smoothstep(lineW * tipTap, lineW * tipTap + max(pxUv * 1.3, EDGE * 0.008), rayMin), step(rayMin, lineW * 1.15 * tipTap), cel);

  // 2. Straight polygonal spiderweb cross-cracks bridging between adjacent radial sectors (zero circular arcs).
  float oct = floor((ang + 3.14159265) / 0.78539816);
  float octNext = mod(oct + 1.0, 8.0);
  float a0 = oct * 0.78539816 - 3.14159265;
  float a1 = (oct + 1.0) * 0.78539816 - 3.14159265;
  vec2 u0 = vec2(cos(a0), sin(a0));
  vec2 u1 = vec2(cos(a1), sin(a1));
  float r1a = 0.24 + 0.11 * shHash2(vec2(oct, 14.3)).x;
  float r1b = 0.24 + 0.11 * shHash2(vec2(octNext, 14.3)).x;
  float r2a = 0.54 + 0.16 * shHash2(vec2(oct, 29.7)).x;
  float r2b = 0.54 + 0.16 * shHash2(vec2(octNext, 29.7)).x;
  float dRing1 = abs(shEdgeDist(rel, u0 * r1a, u1 * r1b));
  float dRing2 = abs(shEdgeDist(rel, u0 * r2a, u1 * r2b));
  float dWebRing = min(mix(10.0, dRing1, step(max(r1a, r1b), front * 0.76)), mix(10.0, dRing2, step(max(r2a, r2b), front * 0.74)));
  float ringW = max(lineW * 0.70, pxUv * 0.95);
  float ringCov = mix(1.0 - smoothstep(ringW, ringW + max(pxUv * 1.2, EDGE * 0.007), dWebRing), step(dWebRing, ringW * 1.1), cel);

  // 3. Hairline triangular shard seam cracks revealed behind the primary crack rays.
  float cellScale = max(p_shards * 0.5, 0.5);
  vec2 g = rel * cellScale;
  float dMesh = restMeshEdge(g) / cellScale;
  float inWeb = mix(1.0 - smoothstep(front * 0.86 - 0.12, front * 0.86, r), step(r, front * 0.86), cel);
  float seamW = max(lineW * 0.62, pxUv * 0.9);
  float meshCov = mix(1.0 - smoothstep(seamW, seamW + max(pxUv * 1.2, EDGE * 0.007), dMesh), step(dMesh, seamW * 1.08), cel) * inWeb;

  float crackCov = max(max(rayCov, ringCov * 0.9), meshCov * 0.82);
  float haloCov = (1.0 - cel) * halo(min(min(rayMin, dWebRing), mix(10.0, dMesh, inWeb)), lineW * 3.8) * 0.35;

  float cov = clamp(max(crackCov, haloCov) * p_fade, 0.0, 1.0);
  if (cov <= 0.003) return vec4(c0, 0.0);

  // Hot core along impact rays, primary/accent along outer fracture web.
  vec3 col = mix(c2, c1, clamp(r / max(maxReach * 0.75, 0.2), 0.0, 1.0));
  col = mix(col, p_whole > 0.5 ? c1 : c0, rayCov * 0.82);
  return vec4(col, cov);
}`,
});

/**
 * Directional crystalline bevel edges around every flying triangular shard: brighter on the top-left lit glass edge
 * and sleeker on the shadow side, giving genuine 3D cut-glass thickness in neon, toon, pixel, and scene-warp modes.
 */
export const shatterEdges = defineShape({
  name: 'shatter-edges',
  about: 'Directional crystalline fracture bevels framing every breaking triangular glass shard.',
  params: {
    prog: 0, shards: 5, ox: 0, oy: 0.05, blast: 0.82, grav: 2.2, wind: 0, spin: 1.2, bevel: 1, px: 0, calm: 0,
  },
  glsl: `${SHATTER_CORE}
vec4 shape(vec2 uv) {
  if (p_prog <= 0.001) return vec4(c0, 0.0);
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 orig = vec2(p_ox * ASPECT, p_oy);
  float cellScale = max(p_shards * 0.5, 0.5);
  vec2 g = (q - orig) * cellScale;
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  float pxUv = PIXEL > 0.0 ? PIXEL : max(length(vec2(dFdx(uv.y), dFdy(uv.y))), 0.0025);

  ShardHit h = evalShatter(g, p_prog, p_blast, p_grav, p_wind, p_spin, p_calm, cel);
  if (h.inside < 0.5) return vec4(c0, 0.0);

  float maxReachG = length(vec2(ASPECT, 1.0) + abs(orig)) * cellScale;
  float calmStart = 0.08 + clamp(h.cDist / max(maxReachG, 0.5), 0.0, 1.0) * 0.32 + h.rnd.x * 0.14;
  float calmFade = mix(1.0, 1.0 - smoothstep(calmStart, calmStart + 0.32, p_prog), step(0.5, p_calm));

  // Sleek directional glass bevel: crisp bright cut edge on lit side, finer edge on shadow side.
  float dirWidth = mix(0.65, 1.25, h.bevelLit);
  float rimW = max((0.028 * p_bevel * dirWidth) * h.edgeScale, pxUv * cellScale * 1.15);
  float aa = max(pxUv * cellScale * 1.0, EDGE * 0.015);

  float innerEdge = -h.dist;
  float band = mix(1.0 - smoothstep(rimW * 0.6, rimW + aa, innerEdge), step(innerEdge, rimW * 1.12), cel);
  float outerClip = mix(1.0 - smoothstep(-aa, aa * 0.35, h.dist), 1.0, cel);
  float lifeFade = mix(1.0 - smoothstep(0.62, 0.85, h.localT), step(h.localT, 0.82), cel);

  float a = band * outerClip * lifeFade * calmFade;
  if (a <= 0.003) return vec4(c0, 0.0);

  vec3 col = mix(c0, c1, step(0.46, h.rnd.y));
  col = mix(col, c2, clamp(h.bevelLit * 0.55 + h.tiltFlash * 0.65, 0.0, 1.0));
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});

/**
 * Specular mirror glints: sharp catchlights flashing across tumbling shards as their 3D tilt angle sweeps through
 * the light, plus a crisp crystalline starburst gleam at the impact origin right as the screen breaks.
 */
export const shatterGlint = defineShape({
  name: 'shatter-glint',
  about: 'Specular mirror catchlights on tilting glass shards and a crisp impact starburst at the break point.',
  params: {
    prog: 0, impact: 0, shards: 5, ox: 0, oy: 0.05, blast: 0.82, grav: 2.2, wind: 0, spin: 1.2, strength: 1, px: 0, calm: 0,
  },
  glsl: `${SHATTER_CORE}
vec4 shape(vec2 uv) {
  if (p_strength <= 0.001) return vec4(c0, 0.0);
  vec2 q = uv * vec2(ASPECT, 1.0);
  vec2 orig = vec2(p_ox * ASPECT, p_oy);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));

  // 1. Crisp 4-point impact starburst gleam right at the strike origin during the break.
  float starCov = 0.0;
  if (p_impact > 0.002) {
    vec2 r = q - orig;
    float dStar = length(r);
    float spikeX = max(0.0, 1.0 - abs(r.y) / max(0.014 + 0.045 * p_impact, 0.001)) * max(0.0, 1.0 - abs(r.x) / max(0.42 * p_impact, 0.001));
    float spikeY = max(0.0, 1.0 - abs(r.x) / max(0.014 + 0.045 * p_impact, 0.001)) * max(0.0, 1.0 - abs(r.y) / max(0.42 * p_impact, 0.001));
    float coreDot = max(0.0, 1.0 - dStar / max(0.13 * p_impact, 0.001));
    float rawStar = max(max(spikeX, spikeY), coreDot) * p_impact;
    starCov = mix(rawStar, step(0.28, rawStar), cel);
  }

  // 2. Specular mirror sweep glint across tumbling shards whose 3D tilt catches the light.
  float glintCov = 0.0;
  vec3 glintCol = c0;
  if (p_prog > 0.001) {
    float cellScale = max(p_shards * 0.5, 0.5);
    vec2 g = (q - orig) * cellScale;
    ShardHit h = evalShatter(g, p_prog, p_blast, p_grav, p_wind, p_spin, p_calm, cel);
    if (h.inside > 0.5) {
      float maxReachG = length(vec2(ASPECT, 1.0) + abs(orig)) * cellScale;
      float calmStart = 0.08 + clamp(h.cDist / max(maxReachG, 0.5), 0.0, 1.0) * 0.32 + h.rnd.x * 0.14;
      float calmFade = mix(1.0, 1.0 - smoothstep(calmStart, calmStart + 0.28, p_prog), step(0.5, p_calm));
      float stripe = abs(fract(dot(h.restG, vec2(0.866, -0.5)) * 0.72 + h.localT * 0.65 + h.rnd.x) - 0.5);
      float band = mix(1.0 - smoothstep(0.04, 0.18, stripe), step(stripe, 0.11), cel);
      float boost = p_calm > 0.5 ? 0.22 * step(0.55, h.rnd.y) : (0.18 + 0.68 * h.tiltFlash);
      glintCov = band * boost * (1.0 - smoothstep(0.58, 0.84, h.localT)) * calmFade;
      glintCol = mix(c0, c1, clamp(h.tiltFlash * 0.72, 0.0, 1.0));
    }
  }

  float rawA = max(starCov, glintCov * min(p_strength, 1.6));
  float a = clamp(mix(rawA, step(0.26, rawA), cel) * min(p_strength, 1.25), 0.0, 1.0);
  if (a <= 0.003) return vec4(c0, 0.0);
  vec3 col = mix(glintCol, mix(c2, c1, 0.65), starCov);
  return vec4(col, a);
}`,
});
