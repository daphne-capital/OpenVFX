// Ground dust ring shape for jump.land. Use with space: 'ground'.
// Draws a low, subtly scalloped ring of floor dust that thins at its edge and breaks up cleanly as it dissolves,
// without leaving grey ghosts in toon themes or dithered checkerboards in pixel themes.
import { defineShape } from '../core/define.ts';

export const dustRing = defineShape({
  name: 'dust-ring',
  about: 'A soft, subtly scalloped ring of floor dust that thins at its edge as it spreads outward.',
  params: {
    radius: 0.7,
    width: 0.12,
    rough: 0.42,
    lobes: 7,
    phase: 0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float rawW = max(p_width, 0.0);
  float cutW = PIXEL > 0.0 ? 0.004 : 0.9 * 0.7071 * length(fwidth(uv));
  float on = step(mix(1e-4, cutW, S), rawW);
  if (on < 0.5) return vec4(0.0);

  // Periodic polar noise sampled on the unit circle so there is never a seam at +-pi.
  float a = ang + p_phase * 6.2831853;
  vec2 dir = vec2(cos(a), sin(a));
  float n1 = vnoise(dir * (p_lobes * 0.55) + vec2(3.1, 1.7));
  float n2 = vnoise(dir * (p_lobes * 1.15) + vec2(9.4, 5.2));
  float n = mix(0.5, 0.65 * n1 + 0.35 * n2, clamp(p_rough, 0.0, 1.0));

  // Subtle organic ripple in radius and width so the ring breaks into soft curved wisps as it thins out.
  float rad = p_radius + (n - 0.5) * p_rough * 0.11;
  float wLocal = rawW * clamp(mix(1.0, 0.15 + 1.55 * n, clamp(p_rough, 0.0, 1.0)), 0.0, 1.8);
  float w = max(wLocal * 0.5, 0.72 * PIXEL * S);
  float dr = r - rad;
  float d = abs(dr) - w;

  // Keep soft halo strictly inside the quad border so it never clips.
  float edgeFade = 1.0 - smoothstep(0.86, 0.98, r);
  float aa = 0.65 * fwidth(d) + 1e-4;
  float solidCov = (PIXEL > 0.0 ? step(d, 0.0) : (1.0 - smoothstep(-aa, aa, d))) * step(cutW * 1.15, wLocal);
  float softCov = max(fillw(d, 0.28), EDGE * 0.36 * halo(max(d, 0.0), w * 2.0 + 0.025) * edgeFade);
  float cov = mix(softCov, solidCov, S) * on;

  // Inner edge catches light (c1 -> c0), outer trailing edge shades deeper (c2) so it reads on both dark and light floors.
  float across = clamp(dr / max(w * 2.0, 0.001) + 0.5, 0.0, 1.0);
  vec3 rgb = mix(mix(c1, c0, smoothstep(0.0, 0.55, across)), c2, smoothstep(0.5, 1.0, across) * 0.45);
  // Proportional ink outline so a thinning toon dust ring keeps its coloured body instead of turning all ink.
  float inkD = d * max(1.0, 0.11 / max(w, 1e-4));
  rgb = inked(rgb, inkD);
  return vec4(rgb, cov);
}`,
});
