// Muzzle flash shape for automatic gunfire: cycles through three distinct directional star silhouettes along +x
// so consecutive rounds never repeat the same flash. All colours come from c0, c1 and c2; no fixed colours.
import { defineShape } from '../core/define.ts';

/**
 * Rapid-fire muzzle flash anchored near the left side of its quad and pointing along +x.
 * `rounds` is the number of flashes per layer period (rounded to a whole number so loops close cleanly); each round
 * cycles through three distinct star shapes and sizes:
 *   0: long rifle lance along +x with crisp angled side compensator vents
 *   1: broad asymmetric five-point starburst blooming wider near the barrel
 *   2: forked triple-prong tulip flare with swept upper/lower gas jets
 * Set `steady` to 1 for reduced motion (a calm steady barrel flare without strobing).
 * c0 is the main flame colour, c1 the white-hot core, c2 the deeper outer tip/rim.
 */
export const muzzleFlash = defineShape({
  name: 'muzzle-flash',
  about: 'A directional muzzle flash cycling through three distinct star shapes and sizes along +x.',
  params: { rounds: 12, steady: 0, bloom: 1 },
  glsl: `float sdSpike(vec2 p, vec2 dir, float len, float r0, float r1) {
  float h = clamp(dot(p, dir) / max(len, 0.001), 0.0, 1.0);
  vec2 q = p - dir * (h * len);
  float rad = mix(r0, r1, pow(h, 0.72));
  return length(q) - rad;
}
float sdDirSpike(vec2 p, float ang, float len, float r0, float r1) {
  return sdSpike(p, vec2(cos(ang), sin(ang)), len, r0, r1);
}
vec4 shape(vec2 uv) {
  float n = max(1.0, floor(p_rounds + 0.5));
  float shot = floor(U * n);
  float su = fract(U * n);

  // Cycle 0 -> 1 -> 2, adjusting the final round when n % 3 == 1 so the last round never matches round 0.
  float kind = mod(shot, 3.0);
  if (mod(n, 3.0) > 0.5 && mod(n, 3.0) < 1.5 && shot >= n - 1.0) kind = 2.0;

  // Deterministic per-round variation tied to PLAY (not SEED) so every loop period matches seamlessly.
  float pSeed = 3.0 + floor(PLAY * 83.0);
  float h0 = hash21(vec2(mod(shot, 64.0), pSeed));
  float h1 = hash21(vec2(mod(shot, 64.0), pSeed + 19.0));
  float tilt = p_steady > 0.5 ? 0.0 : (h0 - 0.5) * 0.14;
  float sz = p_steady > 0.5 ? 0.86 : (0.88 + 0.24 * h1);

  // Crisp flash envelope: zero at shot boundaries (su = 0 and su = 1) so periods join seamlessly,
  // peaking cleanly across su = 0.14..0.60 so 12 fps pixel and 15 fps toon catch every cycling shape.
  float env = p_steady > 0.5
    ? 0.8
    : smoothstep(0.02, 0.13, su) * (1.0 - smoothstep(0.58, 0.82, su));
  if (env <= 0.002) return vec4(c0, 0.0);

  // Origin near the barrel on the left side of the quad, leaving room behind and ahead so nothing clips.
  vec2 p = rot2(tilt) * (uv - vec2(-0.66, 0.0));
  float grow = (p_steady > 0.5 ? 1.0 : (0.58 + 0.42 * smoothstep(0.0, 0.24, su))) * sz;
  vec2 q = p / max(grow, 0.05);

  float d = 10.0;
  if (p_steady > 0.5 || kind < 0.5) {
    // Shape 0: Long directional rifle lance + angled side compensator vents.
    d = min(d, sdDirSpike(q, 0.0, 1.36, 0.24, 0.022));
    d = min(d, sdDirSpike(q, 1.18, 0.58, 0.16, 0.018));
    d = min(d, sdDirSpike(q, -1.18, 0.58, 0.16, 0.018));
    d = min(d, sdDirSpike(q, 0.34, 0.64, 0.15, 0.02));
    d = min(d, sdDirSpike(q, -0.34, 0.64, 0.15, 0.02));
  } else if (kind < 1.5) {
    // Shape 1: Broad asymmetric 5-point starburst blooming wider near the barrel.
    d = min(d, sdDirSpike(q, 0.04, 1.04, 0.27, 0.024));
    d = min(d, sdDirSpike(q, 0.66, 0.86, 0.20, 0.02));
    d = min(d, sdDirSpike(q, -0.58, 0.80, 0.19, 0.02));
    d = min(d, sdDirSpike(q, 1.42, 0.70, 0.17, 0.018));
    d = min(d, sdDirSpike(q, -1.48, 0.64, 0.16, 0.018));
  } else {
    // Shape 2: Forked triple-prong tulip flare with twin swept gas jets.
    d = min(d, sdDirSpike(q, 0.0, 1.20, 0.23, 0.022));
    d = min(d, sdDirSpike(q, 0.44, 1.00, 0.19, 0.02));
    d = min(d, sdDirSpike(q, -0.44, 1.00, 0.19, 0.02));
    d = min(d, sdDirSpike(q, 1.65, 0.42, 0.14, 0.016));
    d = min(d, sdDirSpike(q, -1.65, 0.42, 0.14, 0.016));
  }
  d *= grow;

  // Inner hot core sits tight at the barrel mouth and along the central tongue.
  float dCore = sdDirSpike(q, 0.0, 0.65, 0.17, 0.025) * grow;
  float bodyA = fillw(d, 0.42);
  float coreA = fillw(dCore, 0.35);
  float glowA = EDGE * 0.52 * p_bloom * halo(max(d, 0.0), 0.22);

  // Guard quad borders so glow never clips into straight edges.
  vec2 edge = abs(uv);
  float safe = 1.0 - smoothstep(0.84, 0.98, max(edge.x, edge.y));
  float a = clamp(max(bodyA, glowA), 0.0, 1.0) * env * safe;

  float tip = smoothstep(0.15, 1.25, p.x);
  vec3 col = mix(c0, c2, tip * 0.72);
  col = mix(col, c1, clamp(coreA * 0.95 + (1.0 - smoothstep(0.0, 0.38, length(p))) * 0.45, 0.0, 1.0));
  col = inked(col, d);
  return vec4(col, a);
}`,
});
