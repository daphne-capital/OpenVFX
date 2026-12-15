// Shapes for weather.matte-painting-reveal:
// 1. matteGlassPlate: beveled cinematic matte-painting glass pane framing a layered hillside ridge silhouette.
// 2. matteCloudBank: painterly cumulus cloud bank on the glass pane that starts low, thins out and lifts along the ridge.
// 3. matteRidgeSeam: luminous bright seam and atmospheric light shafts igniting along the ridge where the paint thins out.
import { defineShape } from '../core/define.ts';

const SHARED_GLSL = `
vec4 mpOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
// Signed distance to a rounded rectangle of half-size b and corner radius r.
float mpRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// Rolling hillside ridge height in normalized pane coordinates (x in -1..1).
float mpRidge(float x, float h, float ph) {
  float m1 = 0.21 * sin(x * 2.35 + 0.55 + ph * 1.4);
  float m2 = 0.13 * cos(x * 4.1 - 0.8 + ph * 2.1);
  float m3 = 0.06 * sin(x * 6.4 + 1.2 - ph * 1.7);
  return -0.12 + (m1 + m2 + m3) * h;
}
// Distant secondary ridge behind the main hillside for atmospheric depth.
float mpBackRidge(float x, float h, float ph) {
  float m1 = 0.17 * sin(x * 1.9 - 0.9 + ph * 1.1);
  float m2 = 0.1 * cos(x * 3.5 + 0.4 - ph * 1.6);
  return 0.06 + (m1 + m2) * h;
}
`;

export const matteGlassPlate = defineShape({
  name: 'matte-glass-plate',
  about:
    'A beveled cinematic glass pane framing a layered hillside ridge: c0 deep hillside silhouette, c1 glass bezel and atmospheric sky tint, c2 specular rim sheen.',
  params: {
    /** Half-width of the glass plate inside its quad, 0..0.9. */
    boxX: 0.82,
    /** Half-height of the glass plate inside its quad, 0..0.9. */
    boxY: 0.8,
    /** Relief height of the hillside ridge, 0.4..1.7. */
    ridge: 1,
    /** Specular glass sheen sweep position, 0..1. */
    sheen: 0.5,
    /** 1 for opaque flat-theme graphic, 0 for translucent glass pane. */
    solid: 0,
    /** Constant per-play terrain phase offset, 0..1. */
    phase: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 b = vec2(p_boxX, p_boxY);
  float corner = 0.08;
  float dPane = mpRoundBox(uv, b, corner);
  float inPane = fill(dPane);

  // Normalized pane coordinates (-1..1 inside the glass).
  vec2 np = uv / max(b, vec2(0.05));
  float ryFront = mpRidge(np.x, p_ridge, p_phase);
  float ryBack = mpBackRidge(np.x, p_ridge, p_phase);

  // Distant backdrop sky tint inside the clear pane.
  float skyGrad = clamp(np.y * 0.5 + 0.5, 0.0, 1.0);
  float skySoftA = inPane * (0.2 + 0.2 * skyGrad);
  vec3 skyCol = mix(c1 * 0.72, c0 * 0.82, skyGrad);
  vec4 col = vec4(skyCol, mix(skySoftA, inPane, S));

  // Distant hazy hillside ridge behind the near ridge.
  float dBack = (np.y - ryBack) * b.y;
  float backCov = fillw(dBack, 0.55) * inPane;
  vec3 backRgb = mix(c0 * 0.84, c1 * 0.78, 0.36 + 0.2 * smoothstep(-0.6, 0.3, np.y));
  col = mpOver(vec4(backRgb, backCov * mix(0.68, 1.0, S)), col);

  // Foreground real hillside showing through the lower glass pane.
  float dFront = (np.y - ryFront) * b.y;
  float frontCov = fillw(dFront, 0.45) * inPane;
  float slopeLit = smoothstep(-0.24, 0.02, np.y - ryFront);
  vec3 hillSoft = mix(c0 * 0.56, c0 * 0.92, slopeLit);
  vec3 hillFlat = mix(c0 * 0.54, c0 * 0.82, step(-0.15, np.y - ryFront));
  col = mpOver(vec4(mix(hillSoft, hillFlat, S), frontCov * mix(0.9, 1.0, S)), col);

  // Diagonal studio glass sheen sweeping across the pane.
  float along = dot(np, vec2(0.75, 0.55));
  float sweepAt = mix(-1.35, 1.35, p_sheen);
  float sheenMain = (1.0 - smoothstep(0.0, 0.24, abs(along - sweepAt))) * inPane;
  float sheenThin = (1.0 - smoothstep(0.0, 0.06, abs(along - (sweepAt - 0.25)))) * inPane;
  float sheenA = mix(sheenMain * 0.28 + sheenThin * 0.24, step(0.58, sheenThin) * 0.85, S);
  col = mpOver(vec4(mix(c1, c2, 0.5), clamp(sheenA, 0.0, 1.0)), col);

  // Beveled glass frame border.
  float rimW = max(0.044, 1.2 * PIXEL * S);
  float dRim = abs(dPane + rimW * 0.5) - rimW * 0.5;
  float rimA = max(fill(dRim), (1.0 - S) * EDGE * 0.55 * halo(max(dRim, 0.0), 0.1));
  float bevelLit = 0.5 + 0.5 * clamp(np.y - np.x * 0.35, -1.0, 1.0);
  vec3 rimCol = mix(c1, c2, 0.35 + 0.38 * bevelLit);
  col = mpOver(vec4(rimCol, clamp(rimA, 0.0, 1.0)), col);

  // Crisp studio-glass corner registration notches.
  vec2 cp = abs(uv) - (b - vec2(rimW * 0.45));
  float cornerTick = step(-0.075, min(cp.x, cp.y)) * fill(dRim);
  col = mpOver(vec4(c2, clamp(cornerTick * mix(0.75, 1.0, S), 0.0, 1.0)), col);

  // Inner thin glass bevel reflection line.
  float dFillet = dPane + rimW * 1.28;
  float filletA = max(stroke(dFillet, max(0.011, 0.75 * PIXEL * S)), (1.0 - S) * EDGE * 0.35 * halo(abs(dFillet), 0.05));
  col = mpOver(vec4(c2, clamp(filletA * mix(0.65, 1.0, S), 0.0, 1.0)), col);

  float inkD = dPane * max(1.0, 0.075 / max(rimW, 1e-4));
  return vec4(inked(col.rgb, inkD), col.a);
}`,
});

export const matteCloudBank = defineShape({
  name: 'matte-cloud-bank',
  about:
    'Painted cumulus cloud bank sitting on the glass pane that starts low, thins out and lifts along the hillside ridge: c0 main clouds, c1 sunlit crests, c2 shaded undersides.',
  params: {
    /** Half-width matching matteGlassPlate. */
    boxX: 0.82,
    /** Half-height matching matteGlassPlate. */
    boxY: 0.8,
    /** Relief height matching matteGlassPlate. */
    ridge: 1,
    /** Cloud bank lift / reveal progression, 0..1 (0 shrouds the hillside, 1 reveals the ridge cleanly). */
    lift: 0.5,
    /** Cloud fullness and density, 0.35..1.6. */
    density: 1,
    /** Seam feathering / paint thinning softness, 0.2..1.8. */
    softness: 0.9,
    /** How high the cloud bank lifts by peak reveal, 0.35..1.8. */
    sweep: 1,
    /** 1 for gentle cloud drift, 0 for calm reduced motion. */
    drift: 1,
    /** 1 for opaque painterly cel bands (flat themes), 0 for soft feathered brushwork. */
    solid: 0,
    /** Constant per-play phase offset matching matteGlassPlate. */
    phase: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 b = vec2(p_boxX, p_boxY) - vec2(0.032);
  float dPane = mpRoundBox(uv, b, 0.055);
  float inPane = fillw(dPane, 0.35);
  if (inPane < 0.004) return vec4(0.0);

  vec2 np = uv / max(vec2(p_boxX, p_boxY), vec2(0.05));
  float ry = mpRidge(np.x, p_ridge, p_phase);

  // Sculpted painterly cumulus cloud billows + soft fbm texture drifting across the upper glass.
  float tDrift = p_drift * U * 0.45;
  vec2 cloudUv = vec2(np.x * 2.2 - tDrift + p_phase * 4.0, np.y * 2.5 + p_phase * 3.0);
  float n1 = fbm(cloudUv);
  float n2 = vnoise(cloudUv * 2.4 + vec2(2.7, -1.9));
  float billow = abs(sin(np.x * 3.8 - tDrift * 1.4 + p_phase * 5.0)) * 0.14
               + abs(cos(np.x * 6.5 + tDrift * 0.9 - p_phase * 3.0)) * 0.07;

  // Sweep wave parts the cloud bank from left to right: starts shrouding the hillside, then lifts cleanly above the ridge!
  float frontX = mix(-1.45, 1.55, p_lift);
  float revealed = smoothstep(-0.55, 0.55, frontX - np.x);
  float baseLow = ry - (0.48 + 0.18 * p_density);
  float targetHigh = ry + (0.04 + 0.36 * p_sweep) - 0.16 * p_density;
  float lowerEdge = mix(baseLow, targetHigh, revealed) + billow * (0.65 + 0.35 * p_density)
                  + (n1 - 0.5) * (0.24 + 0.16 * p_softness) + (n2 - 0.5) * 0.09;

  float dCloud = (lowerEdge - np.y) * p_boxY;
  // Soft mode: feathered painterly brush thinning controlled by seamSoftness.
  float feather = 0.05 + 0.2 * clamp(p_softness, 0.15, 2.0);
  float covSoft = (1.0 - smoothstep(-feather, feather * 0.65, dCloud)) * inPane;
  float dens = clamp(0.5 + 0.36 * p_density, 0.4, 0.96);
  float cloudSoftA = covSoft * dens * (0.7 + 0.36 * n1);
  // Paint shading: sunlit cumulus crests (c1), main cloud paint (c0), shaded undersides (c2).
  float sunLit = smoothstep(0.22, 0.78, n1 * 0.6 + billow * 1.8 + (np.y - lowerEdge) * 0.6);
  float underShade = 1.0 - smoothstep(0.0, 0.24 + 0.12 * p_softness, np.y - lowerEdge);
  vec3 softRgb = mix(c0, c1, sunLit * 0.8);
  softRgb = mix(softRgb, c2, underShade * 0.52);

  // Flat mode: crisp opaque sculpted cumulus puffs + stepped thinning band scaled by seamSoftness.
  float bandW = 0.045 + 0.12 * clamp(p_softness, 0.15, 2.0);
  float covFlat = fillw(dCloud - bandW * 0.18, 0.35) * inPane;
  float thinBand = step(-bandW, dCloud) * covFlat;
  float crestBand = step(0.54 - 0.08 * p_density, n1 * 0.62 + billow * 1.6 + (np.y - lowerEdge) * 0.4);
  vec3 flatRgb = mix(c0, c1, crestBand * 0.86);
  flatRgb = mix(flatRgb, c2, thinBand * 0.72);
  flatRgb = inked(flatRgb, max(dCloud - bandW * 0.18, dPane));

  vec3 outRgb = mix(softRgb, flatRgb, S);
  float outA = mix(cloudSoftA, covFlat, S);
  return vec4(outRgb, clamp(outA, 0.0, 1.0));
}`,
});

export const matteRidgeSeam = defineShape({
  name: 'matte-ridge-seam',
  about:
    'A bright luminous seam and atmospheric light shafts igniting along the hillside ridge where the cloud paint thins out: c0 seam glow, c1 hot filament, c2 rising shafts.',
  params: {
    /** Half-width matching matteGlassPlate. */
    boxX: 0.82,
    /** Half-height matching matteGlassPlate. */
    boxY: 0.8,
    /** Relief height matching matteGlassPlate. */
    ridge: 1,
    /** Seam glow intensity and shaft reach, 0..1.8. */
    glowStr: 1,
    /** Seam softness width, 0.2..1.8. */
    softness: 0.9,
    /** Left-to-right reveal progress along the ridge, 0..1. */
    sweepPos: 1,
    /** Overall intensity envelope, 0..1. */
    reveal: 1,
    /** 1 for gentle shimmer, 0 for calm reduced motion. */
    drift: 1,
    /** 1 for crisp solid cel seam (flat themes), 0 for soft luminous glow. */
    solid: 0,
    /** Constant per-play phase matching matteGlassPlate. */
    phase: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float rev = clamp(p_reveal, 0.0, 1.0);
  float gs = clamp(p_glowStr, 0.0, 2.0);
  if (rev < 0.02 || gs < 0.01) return vec4(0.0);

  vec2 b = vec2(p_boxX, p_boxY) - vec2(0.036);
  float dPane = mpRoundBox(uv, b, 0.05);
  float inPane = fillw(dPane, 0.35);
  if (inPane < 0.004) return vec4(0.0);

  vec2 np = uv / max(vec2(p_boxX, p_boxY), vec2(0.05));
  float ry = mpRidge(np.x, p_ridge, p_phase);
  float dy = (np.y - ry) * p_boxY;
  float dist = abs(dy);

  // Seam ignites progressively left-to-right right behind the lifting cloud edge.
  float headX = mix(-1.25, 1.35, clamp(p_sweepPos, 0.0, 1.0));
  float litMask = smoothstep(-0.28, 0.22, headX - np.x);
  float leadSpark = p_drift > 0.5 ? 1.0 - smoothstep(0.0, 0.36, abs(np.x - headX)) : 0.35;
  float localRev = rev * litMask;
  if (localRev < 0.02) return vec4(0.0);

  // Bright ridge-line seam width scaled by glowStr and softness.
  float lineW = max((0.02 + 0.015 * gs) * (0.72 + 0.28 * p_softness) * mix(1.0, 1.4, S), 0.9 * PIXEL * S) * localRev;
  float seamCore = max(stroke(dy, lineW * 0.58), (1.0 - S) * EDGE * 0.9 * halo(dist, lineW * 2.8)) * step(0.04, localRev);
  float seamOuter = max(stroke(dy, lineW * 1.25), (1.0 - S) * EDGE * 0.78 * halo(dist, (0.1 + 0.1 * p_softness) * gs)) * localRev;

  // Atmospheric light shafts rising gently above the newly uncovered ridge.
  float shaftWave = 0.5 + 0.5 * sin(np.x * 9.5 + p_phase * 6.0 - p_drift * U * 2.6);
  float aboveRidge = smoothstep(-0.02, 0.03, dy) * (1.0 - smoothstep(0.06, 0.36 + 0.22 * gs, dy));
  float shaftSoft = (1.0 - S) * aboveRidge * pow(shaftWave, 1.8) * 0.58 * gs * localRev;
  float shaftFlat = S * step(0.0, dy) * step(dy, 0.1 + 0.08 * gs) * step(0.7, shaftWave) * step(0.25, localRev);
  float shaftA = (shaftSoft + shaftFlat) * inPane;

  vec4 col = vec4(mix(c0, c2, 0.4), clamp(shaftA, 0.0, 1.0));
  col = mpOver(vec4(c0, clamp(seamOuter * mix(0.92, 1.0, S) * inPane, 0.0, 1.0)), col);
  col = mpOver(vec4(mix(c0, c1, clamp(0.6 + 0.4 * leadSpark, 0.0, 1.0)), clamp(seamCore * inPane, 0.0, 1.0)), col);

  return vec4(col.rgb, col.a * inPane);
}`,
});
