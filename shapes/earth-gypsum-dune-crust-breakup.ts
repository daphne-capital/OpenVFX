// Shapes for earth.gypsum-dune-crust-breakup: irregular fractured gypsum crust slabs and a branching hairline crack web.
// Pure WGSL-portable GLSL ES 3.00: no loops over 8 steps, no textures, no NaN/Inf, colours purely from c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * Large irregular gypsum crust slabs that fracture and separate outward as a breakup wave sweeps across the dune pan.
 * c0: crust slab face (primary), c1: recessed plate edge / underside bevel (secondary), c2: fresh curled crystal lip (core).
 */
export const gypsumCrust = defineShape({
  name: 'gypsum-crust',
  about:
    'Irregular desert gypsum crust slabs that crack into large polygonal plates and separate outward. ' +
    'c0 is the slab face, c1 the weathered bevel and underside, c2 the bright freshly broken rim.',
  params: {
    /** Outer patch radius in uv units. */
    radius: 0.92,
    /** Fracture wave progress 0..1 from centre to rim. */
    progress: 0.8,
    /** How wide the inter-plate cracks open, 0..1. */
    split: 0.18,
    /** Plate scale across the patch (lower = bigger, fewer desert slabs). */
    plates: 1.85,
    /** Angular irregularity and branching warp of slab boundaries. */
    branch: 1,
    /** Shrink-away dissolve 0..1: 0 full plates, 1 plates retracted cleanly to nothing. */
    retract: 0,
    /** Per-play seed offset 0..1. */
    phase: 0,
    /** 1 for flat/solid themes (no translucent paint), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
// Triangle wave -1..1 for brittle crystalline fracture edges.
float gypCrustTri(float x) {
  return abs(fract(x) - 0.5) * 4.0 - 1.0;
}

// Irregular polygonal slab metric built on a warped hex dual: xy = cell id, z = distance to nearest seam (0..0.5).
vec3 gypSlab(vec2 p) {
  const vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(p, r) - h;
  vec2 b = mod(p - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  vec2 id = p - gv;
  vec2 q = abs(gv);
  float ed = 0.5 - max(dot(q, vec2(0.5, 0.8660254)), q.x);
  return vec3(id, ed);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float seed = fract(p_phase + PLAY * 0.67) * 17.7;

  // Jagged, angular gypsum crust outer boundary (broken sheet silhouette, not a smooth disc).
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float rimShape = 0.84
    + 0.11 * gypCrustTri(ang * 0.47746 + seed * 0.31)
    + 0.07 * sin(4.0 * ang - seed * 1.9)
    + 0.05 * cos(7.0 * ang + seed * 1.1);
  float outerR = p_radius * rimShape;

  // Strong angular domain warp breaks any honeycomb symmetry into irregular desert crust slabs.
  float warpAmt = 0.36 + 0.18 * clamp(p_branch, 0.2, 2.0);
  vec2 wp = uv * p_plates + vec2(seed * 0.43, seed * 0.29);
  vec2 warp = vec2(
    vnoise(wp * 1.35 + vec2(2.3, 6.1)) - 0.5,
    vnoise(wp * 1.35 + vec2(9.7, 3.4)) - 0.5
  ) * warpAmt;
  // Crisp second-order angular kink along slab seams.
  vec2 kink = vec2(
    gypCrustTri(wp.y * 0.85 + seed * 0.17),
    gypCrustTri(wp.x * 0.85 - seed * 0.23)
  ) * (0.065 * clamp(p_branch, 0.2, 2.0));

  vec3 cell = gypSlab(wp + warp + kink);
  vec2 cellPos = (cell.xy - vec2(seed * 0.43, seed * 0.29)) / max(p_plates, 0.5);
  float cellR = clamp(length(cellPos) / max(p_radius, 0.1), 0.0, 1.4);
  float cellH = hash21(mod(cell.xy, 64.0) + vec2(seed, 3.7));

  // Fracture wave sweeps outward across the slabs from the stress origin.
  float reachR = 0.12 + 0.92 * p_progress;
  float front = clamp((reachR - cellR * 0.78) * 2.4, 0.0, 1.0);
  float appear = smoothstep(0.0, 0.22, reachR - cellR * 0.68 + 0.14);

  // Opening gap between broken slabs widens as the fracture front passes.
  float gap = (0.022 + 0.105 * p_split) * front;
  // Dissolve cleanly from the outer slabs inward so plates flake away without leaving scattered polka-dots.
  float outerFirst = clamp(p_retract * 1.55 - (1.0 - clamp(cellR, 0.0, 1.0)) * 0.48 + (cellH - 0.5) * 0.12, 0.0, 1.0);
  float retreat = outerFirst * 0.54;
  float cut = gap + retreat;

  float plateUvScale = 1.0 / max(p_plates, 0.5);
  float dPlate = (cut - cell.z) * plateUvScale;
  float dOuter = r - outerR * (0.28 + 0.72 * smoothstep(0.0, 0.78, p_progress));
  float d = max(dPlate, dOuter);

  float alive = appear * step(cut, 0.46) * step(p_retract, 0.985);
  float body = fillw(d, 0.45) * alive;
  float softGlow = (1.0 - S) * EDGE * 0.22 * halo(max(d, 0.0), 0.07) * alive * (1.0 - p_retract);
  float a = max(body, softGlow);
  if (a < 0.005) return vec4(c0, 0.0);

  // Sun-baked gypsum surface texture and tilted slab shading.
  float grain = vnoise(uv * 9.5 + vec2(seed, 4.3));
  float bevelW = max(0.048, 1.8 * px);
  float nearEdge = 1.0 - smoothstep(0.0, bevelW, -d);
  float lipBand = smoothstep(bevelW * 0.18, bevelW * 0.95, -d) * (1.0 - smoothstep(bevelW * 0.95, bevelW * 2.3, -d));

  // Vary each broken slab's tilt tone cleanly between c0 (sunlit plate) and c1 (shaded underside/bevel).
  float tilt = clamp(0.14 + 0.34 * cellH + 0.22 * cellR + 0.12 * grain, 0.0, 0.84);
  vec3 col = mix(c0, c1, tilt);
  // Darkened recessed bevel along each fracture joint for unmistakable contrast on light & dark backgrounds.
  col = mix(col, c1, nearEdge * (0.55 + 0.35 * front));
  // Crisp fresh curled gypsum lip catching light along newly split plate edges in c2.
  float lip = lipBand * front * (0.55 + 0.45 * cellH);
  col = mix(col, c2, clamp(lip * 0.85, 0.0, 0.92));

  float inkD = d * max(1.0, 0.14 / max(plateUvScale, 0.12));
  return vec4(inked(col, inkD), a);
}
`,
});

/**
 * Branching web of angular hairline cracks racing outward from a central stress break.
 * c0: primary fracture network (accent), c1: hot active crack tips & snap origin (core), c2: deep fracture core (secondary).
 */
export const gypsumCracks = defineShape({
  name: 'gypsum-cracks',
  about:
    'Radial branching hairline cracks with sharp crystalline kinks, secondary forks and cross-seams spreading from the centre. ' +
    'c0 is the main hairline web, c1 the bright advancing crack tips, c2 the deeper inner fracture seams.',
  params: {
    /** Number of primary radial cracks (3..10). */
    cracks: 6,
    /** How far the crack web has spread, in uv units (0..0.95). */
    reach: 0.88,
    /** Base hairline width in uv units (0 vanishes cleanly). */
    width: 0.036,
    /** Branching intensity and kink amplitude (0.2..1.8). */
    branch: 1,
    /** Per-play angle and kink seed 0..1. */
    phase: 0,
    /** Strength of the active crack-tip highlight (0..1). */
    tipGlow: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: 'width',
  glsl: `
// Triangle wave -1..1 for sharp crystalline fracture kinks.
float gypTri(float x) {
  return abs(fract(x) - 0.5) * 4.0 - 1.0;
}

// Distance to a kinked crack ray along +x from 0 to len, returning (distance, widthMultiplier).
vec2 gypRay(vec2 q, float len, float kinkAmp, float s1, float s2) {
  float x = clamp(q.x, 0.0, max(len, 0.0));
  float t = x / max(len, 0.001);
  float kink = kinkAmp * (gypTri(x * 2.4 + s1) * 0.65 + gypTri(x * 5.8 + s2) * 0.35) * smoothstep(0.02, 0.15, x);
  float dy = q.y - kink;
  float dx = q.x - x;
  float d = length(vec2(dx, dy));
  float wMul = mix(1.12, 0.34, t);
  return vec2(d, wMul);
}

vec4 shape(vec2 uv) {
  const float TAU = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);

  if (p_width < 0.004 || p_reach < 0.03) return vec4(c0, 0.0);

  float N = clamp(floor(p_cracks + 0.5), 3.0, 10.0);
  float sector = TAU / N;
  float baseRot = p_phase * TAU;
  float r = length(uv);
  float ang = atan(uv.y, uv.x) - baseRot;
  float rawSector = floor((ang + 0.5 * sector) / sector);

  float bestD = 10.0;
  float bestW = 1.0;
  float bestTip = 0.0;
  float isMain = 0.0;

  // Evaluate current sector and two adjacent sectors (3 iterations max) for clean crossing branches.
  for (int k = -1; k <= 1; k++) {
    float si = mod(rawSector + float(k) + N * 4.0, N);
    float h1 = hash21(vec2(si + 1.3, fract(p_phase) * 37.0 + 2.1));
    float h2 = hash21(vec2(si + 7.9, fract(p_phase) * 53.0 + 5.7));
    float h3 = hash21(vec2(si + 13.4, fract(p_phase) * 29.0 + 9.3));

    float a0 = baseRot + si * sector + (h1 - 0.5) * sector * 0.38;
    // rot2(a) rotates vectors by -a (column-major), aligning angle a0 onto +x.
    vec2 q = rot2(a0) * uv;
    // Slight per-ray stagger so the initial hairline leads and the web branches after it.
    float rayReach = clamp(p_reach * (1.06 - 0.24 * h3), 0.0, 0.96);
    float kinkAmp = 0.078 * clamp(p_branch, 0.2, 2.0);

    vec2 m = gypRay(q, rayReach, kinkAmp, h1 * 5.0, h2 * 7.0);
    float normM = m.x / max(m.y, 0.22);
    if (normM < bestD) {
      bestD = normM;
      bestW = m.y;
      float tipY = kinkAmp * (gypTri(rayReach * 2.4 + h1 * 5.0) * 0.65 + gypTri(rayReach * 5.8 + h2 * 7.0) * 0.35);
      bestTip = 1.0 - smoothstep(0.0, 0.16, length(q - vec2(rayReach, tipY)));
      isMain = 1.0;
    }

    // First secondary branch forking off at ~26-42% along the primary hairline.
    float f1 = (0.24 + 0.16 * h1) * max(rayReach, 0.12);
    float forkLen1 = max(0.0, (rayReach - f1) * 0.78 * (0.42 + 0.48 * p_branch));
    if (forkLen1 > 0.035) {
      float ky1 = kinkAmp * (gypTri(f1 * 2.4 + h1 * 5.0) * 0.65 + gypTri(f1 * 5.8 + h2 * 7.0) * 0.35) * smoothstep(0.02, 0.15, f1);
      float fa1 = (h2 > 0.5 ? 1.0 : -1.0) * (0.46 + 0.3 * h3);
      vec2 fq1 = rot2(fa1) * (q - vec2(f1, ky1));
      vec2 b1 = gypRay(fq1, forkLen1, kinkAmp * 0.7, h2 * 9.0, h3 * 4.0);
      float normB1 = b1.x / max(b1.y * 0.82, 0.22);
      if (normB1 < bestD) {
        bestD = normB1;
        bestW = b1.y * 0.82;
        bestTip = max(bestTip, (1.0 - smoothstep(0.0, 0.12, length(fq1 - vec2(forkLen1, 0.0)))) * 0.88);
        isMain = 0.5;
      }
    }

    // Second opposite fork further out along the primary hairline.
    float f2 = (0.48 + 0.16 * h2) * max(rayReach, 0.15);
    float forkLen2 = max(0.0, (rayReach - f2) * 0.72 * (0.36 + 0.5 * p_branch));
    if (forkLen2 > 0.035) {
      float ky2 = kinkAmp * (gypTri(f2 * 2.4 + h1 * 5.0) * 0.65 + gypTri(f2 * 5.8 + h2 * 7.0) * 0.35) * smoothstep(0.02, 0.15, f2);
      float fa2 = (h2 > 0.5 ? -1.0 : 1.0) * (0.5 + 0.26 * h1);
      vec2 fq2 = rot2(fa2) * (q - vec2(f2, ky2));
      vec2 b2 = gypRay(fq2, forkLen2, kinkAmp * 0.65, h3 * 6.0, h1 * 8.0);
      float normB2 = b2.x / max(b2.y * 0.72, 0.22);
      if (normB2 < bestD) {
        bestD = normB2;
        bestW = b2.y * 0.72;
        bestTip = max(bestTip, (1.0 - smoothstep(0.0, 0.11, length(fq2 - vec2(forkLen2, 0.0)))) * 0.82);
        isMain = 0.3;
      }
    }
  }

  // Central stress fracture knot where the hairlines radiate outward.
  float centerD = r - p_width * 1.5;
  float lineW = max(p_width, PIXEL > 0.0 ? 0.9 * PIXEL : 0.0);
  float dLine = bestD * bestW - lineW * 0.5;
  float d = min(dLine, centerD);

  // Outer recessed fissure rim around the bright crack line so it pops cleanly over the crust slabs.
  float rimW = lineW * 0.35;
  float dOuter = d - rimW;

  float coreFill = fillw(d, 0.28);
  float outerFill = fillw(dOuter, 0.32);
  float glowA = (1.0 - S) * EDGE * 0.72 * halo(max(d, 0.0), lineW * 2.8 + 0.04);
  float a = max(outerFill, glowA);
  if (a < 0.005) return vec4(c0, 0.0);

  // Colour: vivid hairline web and soft fracture glow in c0 (accent), deeper seam border in c2 (secondary), hot tips in c1 (core).
  float snap = clamp((bestTip * p_tipGlow * 0.75) + (1.0 - smoothstep(0.0, 0.16, r)) * p_tipGlow * 0.55, 0.0, 1.0);
  vec3 innerCol = mix(c0, c1, snap);

  // Use c2 on the solid outer seam border while keeping the soft neon glow cleanly in c0 so accent reads strongly.
  float rimMask = clamp(outerFill - coreFill, 0.0, 1.0);
  vec3 col = mix(innerCol, c2, rimMask * 0.85);

  // Keep ink outline gentle on thin cracks so toon cracks preserve strong accent colour.
  float inkD = dOuter * max(1.0, 0.08 / max(lineW + rimW, 1e-4));
  return vec4(inked(col, inkD), a);
}
`,
});
