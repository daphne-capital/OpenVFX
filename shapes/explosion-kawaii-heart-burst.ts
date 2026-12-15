// Shapes for explosion.kawaii-heart-burst:
// - mochiCushion: plump scalloped pastel cushion behind the inflating heart
// - plumpHeart: smooth geometric kawaii heart with balloon squash-and-stretch and glossy jelly shine
// - heartRing: ring of tiny plump kawaii hearts drifting outward to settle along the cushion rim
import { defineShape } from '../core/define.ts';

const KAWAII_HEART_GLSL = `
float sdBoxK(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
// Exact smooth plump kawaii heart: a 45-degree rounded square joined tangentially to two upper lobes.
float sdKawaiiHeart(vec2 p, float s) {
  vec2 q = vec2(abs(p.x), p.y);
  // 45-degree rotated rounded square centered at (0, -0.10 * s) with half-side 0.34 * s
  vec2 dCenter = q - vec2(0.0, -0.10 * s);
  vec2 r45 = vec2(dCenter.x + dCenter.y, -dCenter.x + dCenter.y) * 0.70710678;
  float rCorner = 0.085 * s;
  float dSq = sdBoxK(r45, vec2(0.34 * s - rCorner)) - rCorner;
  // Upper lobes centered at (+-0.24 * s, +0.14 * s) with radius 0.34 * s (C1 tangent to the square)
  float dLobe = length(q - vec2(0.24 * s, 0.14 * s)) - 0.34 * s;
  return min(dSq, dLobe);
}`;

export const mochiCushion = defineShape({
  name: 'mochi-cushion',
  about: 'A soft round scalloped mochi cushion with glossy highlight (c0 cushion, c1 border, c2 pastel highlight).',
  params: {
    /** Cushion base radius in uv units. */
    radius: 0.74,
    /** Squash-and-stretch factor: positive stretches wide & flat, negative stretches tall. */
    squash: 0,
    /** Pastel softness blend 0..1 (0 vivid, 1 soft creamy pastel). */
    pastel: 0.55,
    /** Outer rim border width in uv units. */
    border: 0.065,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float sx = 1.0 + p_squash * 0.24;
  float sy = 1.0 / max(sx, 0.45);
  vec2 q = vec2(uv.x / sx, uv.y / sy);
  float r = length(q);
  // Smooth, plump round mochi cushion (pure circle deformed by playful squash-and-stretch)
  float d = r - p_radius;

  float bw = max(p_border, PIXEL * 1.25);
  float dRim = abs(d + bw * 0.5) - bw * 0.5;
  float bodyA = fill(d);
  float rimA = fillw(dRim, max(bw * 1.6, 0.09));

  // Soft pillowy mochi shading: creamy outer highlight with gentle rosy inner blush so the heart pops cleanly on top
  float radial = smoothstep(0.0, p_radius, r);
  vec3 baseCol = mix(c0 * (0.76 + 0.24 * radial), c2, p_pastel * (0.38 + 0.14 * (1.0 - radial)));
  float blush = smoothstep(p_radius * 0.42, p_radius * 0.86, r) * (1.0 - smoothstep(p_radius * 0.86, p_radius, r));
  baseCol = mix(baseCol, c1, blush * mix(0.36, 0.18, p_pastel));

  // Soft curved mochi gloss on upper-left
  vec2 sp = q - vec2(-p_radius * 0.38, p_radius * 0.36);
  float dShine = length(vec2(sp.x * 0.85 + sp.y * 0.52, -sp.x * 0.52 + sp.y * 0.85) * vec2(1.0, 1.9)) - p_radius * 0.16;
  float shineA = fillw(dShine, 0.10);
  baseCol = mix(baseCol, c2, shineA * 0.72);
  baseCol = mix(baseCol, c1, rimA * 0.88);

  float edgeGuard = 1.0 - smoothstep(0.84, 0.99, length(uv));
  float bloom = EDGE * 0.30 * halo(max(d, 0.0), 0.12) * edgeGuard;
  float a = clamp(max(bodyA, bloom), 0.0, 1.0);
  vec3 col = mix(c1, inked(baseCol, d), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});

export const plumpHeart = defineShape({
  name: 'plump-heart',
  about: 'A glossy plump kawaii heart that inflates with squash-and-stretch (c0 heart, c1 rosy inner tint, c2 glossy highlight).',
  params: {
    /** Heart scale in uv units (1.0 fits comfortably inside -0.6..0.6). */
    scale: 1.0,
    /** Squash-and-stretch factor: positive widens, negative stretches tall. */
    squash: 0,
    /** Pastel softness blend 0..1. */
    pastel: 0.55,
    /** Inner glow / inflation tension 0..1 as it nears its pop. */
    tension: 0,
  },
  thin: '',
  glsl: `${KAWAII_HEART_GLSL}
vec4 shape(vec2 uv) {
  float sx = 1.0 + p_squash * 0.28;
  float sy = 1.0 / max(sx, 0.45);
  vec2 q = vec2(uv.x / sx, uv.y / sy);
  float s = max(p_scale, 0.05);
  float d = sdKawaiiHeart(q, s);
  // Crisp silhouette in soft themes too so the inflating heart reads sharply against the mochi cushion
  float bodyA = fillw(d, max(0.24 * s, 0.12));

  // Plump glossy candy shading: bold heart body (c0) with rosy blush edge (c1) and soft pastel lift (c2)
  float centerD = clamp(-d / max(0.32 * s, 0.02), 0.0, 1.0);
  vec3 colBody = mix(c0, c1, 0.35 * (1.0 - centerD * 0.7));
  colBody = mix(colBody, c2, p_pastel * 0.20 + p_tension * 0.22 * centerD);

  // Cute glossy jelly-bean highlight on the upper-left lobe + tiny lower highlight dot
  vec2 h1 = q - vec2(-0.22 * s, 0.21 * s);
  float dHi1 = length(vec2(h1.x * 0.8 + h1.y * 0.6, -h1.x * 0.6 + h1.y * 0.8) * vec2(1.0, 1.85)) - 0.105 * s;
  vec2 h2 = q - vec2(-0.34 * s, 0.05 * s);
  float dHi2 = length(h2) - max(0.036 * s, PIXEL * 0.75);
  float hiA = fillw(min(dHi1, dHi2), 0.08);
  colBody = mix(colBody, c2, hiA * 0.90);

  float edgeGuard = 1.0 - smoothstep(0.82, 0.99, length(uv));
  float bloom = EDGE * (0.45 + 0.35 * p_tension) * halo(max(d, 0.0), 0.16) * edgeGuard;
  float a = clamp(max(bodyA, bloom), 0.0, 1.0);
  vec3 col = mix(c0, inked(colBody, d), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});

export const heartRing = defineShape({
  name: 'heart-ring',
  about: 'A tidy ring of tiny plump kawaii hearts drifting outward to settle along the cushion rim (c0 hearts, c1 tint, c2 highlight).',
  params: {
    /** Orbit radius in uv units where the mini hearts sit. */
    radius: 0.68,
    /** Number of mini hearts around the ring (rounded to a whole number). */
    count: 8,
    /** Scale of each mini heart in uv units. */
    heartSize: 0.24,
    /** Ring rotation offset in turns. */
    turn: 0,
    /** Pastel softness blend 0..1. */
    pastel: 0.55,
  },
  thin: '',
  glsl: `${KAWAII_HEART_GLSL}
vec4 shape(vec2 uv) {
  float n = max(1.0, floor(p_count + 0.5));
  float cell = 6.2831853 / n;
  float spin = p_turn * 6.2831853;
  float ang = atan(uv.y, uv.x);
  float k = floor((ang - spin) / cell + 0.5);
  float ca = k * cell + spin;
  vec2 pos = p_radius * vec2(cos(ca), sin(ca));
  // Slight cheerful tilt alternating per heart
  float tilt = (mod(k, 2.0) < 0.5 ? 1.0 : -1.0) * 0.16;
  vec2 local = rot2(tilt) * (uv - pos);

  float hs = max(p_heartSize, PIXEL * 1.4);
  float d = sdKawaiiHeart(local, hs);
  float bodyA = fillw(d, max(hs * 0.65, 0.09));

  // Tiny glossy dot on each mini heart
  float dHi = length(local - vec2(-0.21 * hs, 0.19 * hs)) - max(0.08 * hs, PIXEL * 0.65);
  float hiA = fillw(dHi, 0.06);
  // Alternate subtle warmth between c0 and c1 so the ring feels lively and pastel-rich
  float alt = mod(k, 2.0) < 0.5 ? 0.0 : 0.28;
  vec3 hCol = mix(c0, c1, alt);
  hCol = mix(hCol, c2, p_pastel * 0.36 + hiA * 0.78);

  float edgeGuard = 1.0 - smoothstep(0.86, 0.99, length(uv));
  float bloom = EDGE * 0.45 * halo(max(d, 0.0), hs * 0.45 + 0.04) * edgeGuard;
  float a = clamp(max(bodyA, bloom), 0.0, 1.0);
  // Scale ink distance gently so small hearts keep bold colour instead of turning all ink in toon
  float inkD = d * max(1.0, 0.16 / max(hs, 0.04));
  vec3 col = mix(c0, inked(hCol, inkD), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});
