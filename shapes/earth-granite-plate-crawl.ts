// Shapes for earth.granite-plate-crawl: a contoured forearm emergence bed, bold beveled interlocking
// granite armour plates with mineral grain & sweeping lamp sheen, and sculpted lock seams. All WGSL-portable.
import { defineShape } from '../core/define.ts';

/**
 * The contoured forearm armor bed and under-skin emergence rim beneath the sliding granite plates.
 * Painted in c0 (secondary) sculpted sleeve, c1 (accent) emergence glow rim, and c2 (core) active push-out edge.
 */
export const forearmBase = defineShape({
  name: 'forearm-base',
  about: 'A contoured forearm bed (c0) with an emergence rim (c1/c2) where granite armour plates push out.',
  params: {
    /** Progress 0..1 of how far the plated row has advanced across the forearm. */
    progress: 1,
    /** Warm lamp rim glow intensity 0.25..2.0. */
    glint: 1,
  },
  thin: '',
  glsl: `float armBox(vec2 p, vec2 c, vec2 b) {
  vec2 q = abs(p - c) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  float prog = clamp(p_progress, 0.0, 1.0);
  float vis = step(0.05, prog);
  float softOn = smoothstep(0.15, 0.35, EDGE);

  // Tapered forearm contour: broader toward the left elbow, tapering gently toward the right wrist.
  float taper = mix(1.12, 0.72, clamp((uv.x + 0.85) / 1.7, 0.0, 1.0));
  vec2 p = vec2(uv.x, uv.y / taper);

  // Contoured armor channel growing left-to-right as each plate crawls out.
  float xLeft = -0.82;
  float xRight = mix(-0.46, 0.82, prog);
  float xMid = (xLeft + xRight) * 0.5;
  float xHalf = max((xRight - xLeft) * 0.5, 0.14);
  float dBed = armBox(p, vec2(xMid, 0.0), vec2(xHalf, 0.48)) - 0.18;
  float bodyA = fill(dBed) * vis;

  // Deep sculpted forearm bed (c0 secondary) framed by a crisp emergence lip (c1 accent) around the outer border.
  float rimN = clamp(-dBed / 0.28, 0.0, 1.0);
  float rimBand = mix(step(rimN, 0.36), 1.0 - smoothstep(0.08, 0.50, rimN), softOn);
  vec3 col = mix(c0, c1, rimBand * 0.86);

  // Glowing push-out lip right at the leading emergence edge (xRight).
  float leadDist = length(vec2((p.x - xRight) * 1.35, p.y));
  float leadGlow = exp(-leadDist * leadDist * 6.5) * clamp(0.45 + 0.45 * p_glint, 0.3, 1.0);
  col = mix(col, c2, clamp(leadGlow * 0.72, 0.0, 1.0));

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float haloA = softOn * (0.30 + 0.32 * clamp(p_glint, 0.3, 1.8)) * halo(max(dBed, 0.0), 0.24) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  vec3 haloCol = mix(c0, c1, 0.52);
  vec3 rgb = mix(haloCol, inked(col, dBed), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});

/**
 * A bold, chiseled, beveled granite armour plate with chamfered hexagonal corners, wide shadow bevels,
 * mineral granite flecks, a sweeping warm lamp sheen across the face, and a lock-in edge flash.
 */
export const granitePlate = defineShape({
  name: 'granite-plate',
  about: 'A thick beveled hexagonal granite armour plate (c0 face, c1 shadow bevel, c2 warm lamp edge glint).',
  params: {
    /** Emergence progress 0..1 (pushes out cleanly from beneath the skin). */
    emerge: 1,
    /** Chiseled bevel thickness 0.45..1.75. */
    bevel: 1,
    /** Warm lamp glint brightness 0.25..2.0. */
    glint: 1,
    /** Travelling lamp sheen position 0..1 across the stone face. */
    glintPos: 0.5,
    /** Interlock flash 0..1 when the plate clicks tight against its neighbour. */
    lock: 0,
  },
  thin: '',
  glsl: `float plateSdf(vec2 p, vec2 b, float cham) {
  vec2 q = abs(p) - b;
  float boxD = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float octD = (abs(p.x) * 0.72 + abs(p.y) * 0.82) - cham;
  return max(boxD, octD);
}

vec4 shape(vec2 uv) {
  float em = clamp(p_emerge, 0.0, 1.0);
  float vis = step(0.06, em);
  float softOn = smoothstep(0.15, 0.35, EDGE);

  // Sculpted armor slab scaling up cleanly as it pushes out from under the skin.
  vec2 p = vec2(uv.x, uv.y);
  float hw = mix(0.28, 0.76, em);
  float hh = mix(0.32, 0.70, em);
  float dSlab = plateSdf(p, vec2(hw, hh), hw * 0.74 + hh * 0.72) - 0.05;
  float bodyA = fill(dSlab) * vis;

  // Bold chiseled bevel frame around the outer granite perimeter.
  float bevW = 0.18 * clamp(p_bevel, 0.45, 1.75);
  float dInner = dSlab + bevW;
  float onBevel = step(0.0, dInner) * bodyA;

  // Directional bevel lighting: upper-left facet catches warm lamp glow (c2), lower-right facet drops to deep stone (c1).
  float lightDir = clamp((-p.x * 0.50 + p.y * 0.86) * 1.35 + 0.45, 0.0, 1.0);
  float upperBevel = onBevel * mix(step(0.50, lightDir), smoothstep(0.28, 0.78, lightDir), softOn);
  float lowerBevel = onBevel * (1.0 - upperBevel);

  // Deterministic granite crystal speckles (feldspar/mica texture) across the plateau face.
  vec2 cell = floor((p + vec2(1.4, 1.1)) * 9.5);
  float grain = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  float darkFleck = step(0.72, grain) * (1.0 - onBevel);
  float brightFleck = step(0.89, grain) * (1.0 - onBevel);

  // Sculpted diagonal chisel groove across the centre of each stone plate so every slab reads as carved rock.
  float chisel = step(abs(p.y - p.x * 0.28 + 0.05), 0.042) * step(abs(p.x), hw * 0.64) * (1.0 - onBevel);

  // Base granite face in c0 (primary), bold shadow bevel, chisel groove & dark mineral flecks in c1 (secondary).
  vec3 col = mix(c0, c1, clamp(lowerBevel * 0.92 + chisel * 0.68 + darkFleck * 0.48, 0.0, 0.94));

  // Sweeping warm lamp sheen gliding diagonally across the face + bright chiseled upper rim.
  float sweepX = mix(-0.95, 0.95, clamp(p_glintPos, 0.0, 1.0));
  float diag = (p.x * 0.82 - p.y * 0.48) - sweepX;
  float sheen = exp(-diag * diag * 12.0) * clamp(p_glint * 0.78, 0.2, 1.25);
  float topEdge = upperBevel * clamp(0.42 + 0.42 * p_glint, 0.25, 0.96);
  float lockEdge = onBevel * clamp(p_lock, 0.0, 1.0) * 0.88;
  col = mix(col, c2, clamp(topEdge + sheen * 0.68 + brightFleck * 0.48 + lockEdge, 0.0, 0.95));

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float haloA = softOn * (0.20 + 0.36 * clamp(p_lock + p_glint * 0.35, 0.0, 1.2)) * halo(max(dSlab, 0.0), 0.20) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  vec3 haloCol = mix(c1, c2, clamp(0.28 + 0.45 * p_lock, 0.0, 0.85));
  vec3 rgb = mix(haloCol, inked(col, dSlab), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});

/**
 * Sculpted interlocking chevron seam wedge between two adjacent granite plates that flares when they latch
 * and settles into a bold mineral joint band (c0 accent, c1 secondary groove, c2 core lock keystone).
 */
export const lockSeam = defineShape({
  name: 'lock-seam',
  about: 'A sculpted interlocking seam wedge between granite plates (c0 accent band, c1 secondary bevel, c2 core keystone).',
  params: {
    /** Lock-in progress 0..1. */
    lock: 1,
    /** Seam band width multiplier 0.45..1.75. */
    width: 1,
    /** Edge glint intensity 0.25..2.0. */
    glint: 1,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float lk = clamp(p_lock, 0.0, 1.0);
  float vis = step(0.06, lk);
  float softOn = smoothstep(0.15, 0.35, EDGE);

  // Flush interlocking chevron seam nestled cleanly inside the plate joint.
  float chevX = uv.x - 0.16 * abs(uv.y);
  float halfW = (0.20 + 0.12 * clamp(p_width, 0.45, 1.75)) * (0.4 + 0.6 * lk);
  float halfH = 0.66 * (0.35 + 0.65 * lk);
  vec2 q = abs(vec2(chevX, uv.y)) - vec2(halfW, halfH);
  float dSeam = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.05;

  // Central diamond lock-keystone catching the lamp glint right where the two plates latch.
  float dKey = (abs(chevX) * 1.1 + abs(uv.y) * 0.72) - (0.34 + 0.12 * clamp(p_width, 0.45, 1.75)) * lk;
  float dAll = min(dSeam, dKey);
  float bodyA = fill(dAll) * vis;

  // Bold c0 (accent) mineral seam body, c1 (secondary) outer groove, blazing c2 (core) lock-key centre.
  float inN = clamp(-dAll / 0.22, 0.0, 1.0);
  vec3 baseCol = mix(c1, c0, mix(step(0.22, inN), smoothstep(0.0, 0.42, inN), softOn));
  float keyCore = fillw(dKey + 0.12, 0.14) * clamp(0.45 + 0.45 * p_glint, 0.3, 1.0);
  vec3 col = mix(baseCol, c2, clamp(keyCore * 0.72, 0.0, 0.85));

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float haloA = softOn * clamp(0.38 + 0.40 * p_glint, 0.25, 0.92) * halo(max(dAll, 0.0), 0.24) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  vec3 rgb = mix(c0, inked(col, dAll), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
