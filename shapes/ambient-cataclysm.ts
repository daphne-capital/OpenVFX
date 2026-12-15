// A ragged shock shell for the cosmic cataclysm: a ring whose radius frays round its edge, with a dusty wake
// trailing behind its front in soft-light styles. radius, width, wake and fray are fractions of the quad's half-size.
import { defineShape } from '../core/define.ts';

/** A frayed expanding shell: a ragged ring, lit hot at its front, with filaments of dust trailing inward. */
export const dustShell = defineShape({
  name: 'dust-shell',
  about: 'A ring with a ragged edge and a streaky wake behind its front: a supernova shell or a shock through dust.',
  params: { radius: 0.7, width: 0.1, wake: 0.5, fray: 0.3, lobes: 5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 dir = uv / max(r, 1e-4);
  // Noise sampled on the unit circle, so the ragged edge closes round with no seam.
  float n = vnoise(dir * p_lobes + PLAY * 13.0);
  float front = p_radius * (1.0 + p_fray * (n - 0.5));
  float d = abs(r - front) - p_width * 0.5;
  float a = fill(d);
  vec3 rgb = mix(c0, c1, clamp(d / max(p_width, 0.001) + 0.5, 0.0, 1.0));
  // Behind the front, filaments of lit dust fade inward. Only where the theme has soft light: a flat style cannot
  // draw see-through paint.
  float soft = step(0.2, EDGE);
  float behind = clamp((front - p_width * 0.5 - r) / max(front * 0.6, 0.01), 0.0, 1.0);
  float streak = vnoise(dir * p_lobes * 3.2 + vec2(0.0, PLAY * 7.0)) * 0.7 + vnoise(dir * p_lobes * 7.0 + vec2(3.0, PLAY * 5.0)) * 0.5;
  float wake = soft * p_wake * (1.0 - behind) * step(r, front) * clamp(streak, 0.0, 1.0) * halo(max(d, 0.0), front);
  return vec4(inked(mix(c2, rgb, step(0.0001, a)), d), max(a, wake));
}`,
});
