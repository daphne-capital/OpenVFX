// Pressure shockwave ring: a bright leading compression front with faint trailing air ripples inside it.
// Leaves the centre completely clear once the band has passed.
import { defineShape } from '../core/define.ts';

export const pressureWave = defineShape({
  name: 'pressure-wave',
  about:
    'An expanding ring of compressed air: a bright leading edge with subtle trailing pressure ripples and a clear centre. Colour with c0 (main air), c1 (hot leading edge) and c2 (trailing ripple shade).',
  params: {
    /** Leading edge radius as a fraction of the quad half-size (keep <= 0.9 to leave bloom margin). */
    radius: 0.5,
    /** Width of the compressed air band behind the leading edge, in uv units; animate to 0 to vanish cleanly. */
    width: 0.24,
    /** Number of concentric compression ripples trailing inside the air band. */
    ripples: 2.5,
    /** Subtle angular turbulence along the shock crest (0..2). */
    turbulence: 0.7,
    /** Weight of the bright leading shock crest (0..2). */
    crest: 1,
    /** Visibility of the see-through rippling air interior on soft themes (set 0 on flat/pixel themes). */
    inside: 0.42,
    /** Soft glow halo strength around the leading edge on soft themes. */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float w = max(p_width, 0.0);
  if (w < 0.002) return vec4(c0, 0.0);

  float r = length(uv);
  vec2 dir = r > 1e-4 ? uv / r : vec2(1.0, 0.0);
  // Seamless angular air disturbance: sample noise on the unit circle, growing in as the wave expands.
  float n = vnoise(dir * 3.0 + vec2(fract(PLAY * 9.7) * 13.0, p_radius * 2.2)) - 0.5;
  float rWave = p_radius + n * p_turbulence * 0.032 * smoothstep(0.08, 0.30, p_radius) * clamp(w * 4.5, 0.0, 1.0);

  // Leading bright shock front; stroke() keeps pixel themes unbroken and smooths neon/toon cleanly.
  float crestHalf = clamp(w * 0.20 * p_crest, 0.0, 0.052);
  float dCrest = r - rWave;
  float crestA = crestHalf > 0.003 ? stroke(dCrest, crestHalf) : 0.0;

  // Secondary trailing compression ridge behind the leading edge (crisp double-ring read in flat/pixel themes).
  float innerR = rWave - w * 0.52;
  float innerHalf = clamp(w * 0.095, 0.0, 0.024);
  float innerMask = smoothstep(0.06, 0.18, innerR);
  float innerA = (innerHalf > 0.003 && innerMask > 0.01) ? stroke(r - innerR, innerHalf) * innerMask : 0.0;

  // For outlined themes (toon), add a crisp ink rim behind the leading crest that drops out before the ring thins away.
  float inkA = 0.0;
  if (uStyle.z > 0.0 && uStyle.x < 0.5) {
    float pad = clamp(uStyle.z * 0.11, 0.0, 0.020) * smoothstep(0.012, 0.036, crestHalf);
    inkA = pad > 0.001 ? stroke(dCrest, crestHalf + pad) : 0.0;
  }

  // Soft themes: thick, see-through band of rippling compressed air behind the leading crest, clear at the centre.
  float distIn = (rWave - r) / max(w, 0.001);
  float inBand = smoothstep(-0.02, 0.06, distIn) * (1.0 - smoothstep(0.62, 1.0, distIn)) * smoothstep(0.05, 0.16, r);
  float rip = 0.5 + 0.5 * cos(distIn * p_ripples * 6.2831853);
  float airTex = 0.74 + 0.26 * vnoise(dir * 5.0 + vec2(p_radius * 3.5, fract(PLAY * 5.3) * 11.0));
  float bandA = p_inside * EDGE * inBand * (0.34 + 0.66 * rip) * airTex;

  // Soft halo around the leading edge, fading strictly to 0 before the quad border.
  float edgeFade = 1.0 - smoothstep(0.88, 0.99, r);
  float bloomA = EDGE * p_bloom * 0.56 * halo(max(abs(dCrest) - crestHalf, 0.0), crestHalf * 3.2 + 0.048) * edgeFade;

  float hot = 1.0 - clamp(abs(dCrest) / max(crestHalf, 0.004), 0.0, 1.0);
  vec3 crestCol = mix(c0, c1, 0.42 + 0.58 * hot);
  vec3 innerCol = mix(c2, c0, 0.25);
  vec3 bandCol = mix(c2, c0, 0.30 + 0.55 * rip);
  vec3 haloCol = mix(c0, c1, 0.35);

  // Crisp secondary ridge on flat/pixel themes; soft ripples carry the interior on glowing themes.
  float innerVis = innerA * mix(0.88, 0.24, EDGE);
  float cover = clamp(max(max(crestA, max(inkA, innerVis)), max(bandA, bloomA)), 0.0, 1.0);
  float bloomShare = bloomA / max(bloomA + bandA, 1e-4);
  vec3 col = mix(bandCol, haloCol, bloomShare * 0.65);
  if (inkA > 0.001) {
    col = mix(col, INK, clamp(inkA / max(max(inkA, bandA), 1e-4), 0.0, 1.0));
  }
  col = mix(col, innerCol, clamp(innerVis / max(max(innerVis, max(inkA, bandA)), 1e-4), 0.0, 1.0));
  col = mix(col, crestCol, clamp(crestA / max(max(crestA, max(inkA, max(innerVis, bandA))), 1e-4), 0.0, 1.0));
  return vec4(col, cover);
}`,
});
