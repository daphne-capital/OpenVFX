// Shapes of water.fountain: the shimmering ornamental water basin on the ground and the symmetric expanding
// landing ripples where each arcing jet strikes the surface. All coordinates are fractions of the quad half-size.
import { defineShape } from '../core/define.ts';

/**
 * A decorative fountain basin on the floor (`space: 'ground'`): a serene c1 water pool framed by a crisp c0 rim,
 * delicate pulsing c2 water ripples, and a bright central nozzle collar. Loops cleanly every period (2 waves per
 * period). Solid coverage in flat themes; leaves by shrinking (`close.size`).
 */
export const fountainBasin = defineShape({
  name: 'fountain-basin',
  about: 'A reflective ground-space fountain basin: serene c1 pool, crisp c0 rim, gentle pulsing c2 ripples and central nozzle collar.',
  params: { radius: 0.78, rim: 0.06, waves: 2, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float d = r - p_radius;
  float body = fill(d);
  float rNorm = clamp(r / max(p_radius, 0.01), 0.0, 1.0);
  // Two full outward ripple cycles per period so the loop joins seamlessly at U = 0 and U = 1.
  float phase = rNorm * p_waves * 6.2831853 - U * 12.5663706 * (1.0 - 0.5 * p_calm);
  float wave = 0.5 + 0.5 * cos(phase);
  // Delicate concentric water shimmer (subtle, never overpowering the arcing jets above).
  float crest = mix(step(0.84, wave), smoothstep(0.68, 0.96, wave), EDGE) * smoothstep(0.18, 0.34, rNorm) * (1.0 - smoothstep(0.82, 0.95, rNorm));
  // Crisp outer basin rim and central nozzle foam collar.
  float rimW = max(p_rim, max(1.3 * PIXEL, 1.15 * px));
  float rimBand = stroke(d + rimW * 0.5, rimW * 0.5);
  float hub = fill(r - p_radius * 0.14);
  // Serene deeper c1 pool water with luminous concentric shimmer (c0 in flat themes to stay mud-free, c2 accent in soft).
  vec3 pool = c1 * mix(0.62, 0.78, 0.35 + 0.65 * rNorm);
  vec3 shimmerCol = mix(c0, c2, EDGE * 0.9);
  vec3 col = mix(pool, shimmerCol, crest * 0.52);
  col = mix(col, c0, clamp(rimBand * 0.95, 0.0, 1.0));
  col = mix(col, c2, hub * 0.9);
  float glowA = EDGE * 0.28 * halo(max(d, 0.0), 0.15) * (1.0 - smoothstep(0.86, 0.95, r));
  float a = max(body, glowA);
  vec3 rgb = mix(c0, inked(col, d), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Symmetric landing ripples on the basin surface (`space: 'ground'`): one bubbling impact spot and two staggered
 * expanding ripple rings around each of `jets` landing positions on radius `ring` (at angles k * TAU / jets).
 * Every ring thins cleanly to 0 before resetting, so flat themes never draw ghosts or checkerboards, and loops cleanly
 * twice per period.
 */
export const fountainRipples = defineShape({
  name: 'fountain-ripples',
  about: 'Symmetric landing ripples around a ring of jet impact spots in ground space: c0 rings, c1 foam halo, c2 impact beads.',
  params: { ring: 0.6, jets: 6, spread: 0.2, width: 0.045, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float n = max(1.0, floor(p_jets + 0.5));
  float cell = 6.2831853 / n;
  float ang = atan(uv.y, uv.x);
  // Sector centres at k * cell match the symmetric jet landing angles (i / N) * TAU cleanly without 90-deg overlap.
  float k = floor(ang / cell + 0.5);
  float ca = k * cell;
  vec2 spot = p_ring * vec2(cos(ca), sin(ca));
  float dist = length(uv - spot);
  // Deterministic per-jet phase offset wrapping cleanly every period (2 full cycles per period).
  float km = mod(k + n * 4.0, n);
  float off = fract(km * 0.37);
  float ph1 = fract(U * 2.0 + off);
  float ph2 = fract(U * 2.0 + off + 0.5);
  float r1 = 0.028 + p_spread * ph1;
  float r2 = 0.028 + p_spread * ph2;
  float w1 = p_width * (1.0 - smoothstep(0.5, 0.82, ph1));
  float w2 = p_width * (1.0 - smoothstep(0.5, 0.82, ph2));
  float ring1 = stroke(dist - r1, max(w1 * 0.5, 0.9 * PIXEL)) * step(1.1 * px, w1);
  float ring2 = stroke(dist - r2, max(w2 * 0.5, 0.9 * PIXEL)) * step(1.1 * px, w2);
  float beadR = 0.04 + 0.012 * (1.0 - p_calm) * sin(U * 12.5663706 + off * 6.2831853);
  float bead = fillw(dist - beadR, max(beadR * 2.0, 0.06));
  float rings = max(ring1, ring2);
  float solid = max(rings, bead);
  float softGlow = EDGE * 0.45 * (1.0 - 0.55 * p_calm) * halo(max(dist - beadR, 0.0), 0.11);
  float border = 1.0 - smoothstep(0.88, 0.95, length(uv));
  float a = max(solid, softGlow) * border;
  vec3 ringCol = mix(c0, c1, smoothstep(0.05, p_spread, dist));
  vec3 solidCol = mix(ringCol, c2, clamp(bead, 0.0, 1.0));
  vec3 rgb = mix(c1, solidCol, clamp(solid / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
