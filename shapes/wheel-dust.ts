// Custom shape for vehicle.wheel-dust: a churning rooster-tail spray fan rising behind a tyre contact point.
import { defineShape } from '../core/define.ts';

/** Churning rooster-tail spray fan rising back along -x from the tyre contact point. Loops cleanly with U in 0..1. */
export const wheelPlume = defineShape({
  name: 'wheel-plume',
  about: 'A churning rooster-tail spray fan of dirt and grit rising back along -x from a wheel contact point.',
  params: { curve: 0.72, spread: 1.0, ripples: 2.0 },
  glsl: `vec4 shape(vec2 uv) {
  // Tyre contact root near bottom-right; spray fans up and left cleanly inside [-0.88, 0.88].
  vec2 q = uv - vec2(0.72, -0.66);
  float span = 1.42;
  float t = clamp(-q.x / span, 0.0, 1.0);
  float arch = sin(t * 3.1415926);
  float phase = U * 6.2831853 * max(1.0, floor(p_ripples + 0.5));
  float seedOff = PLAY * 6.2831853;
  // Parabolic rooster-tail spine rising from the contact point and arching backward.
  float cy = p_curve * (1.72 * t - 0.98 * t * t);
  // Organic billowing spray silhouette: tight at tyre bite, fanning smoothly into a feathered crest.
  float billow = (0.04 * sin(t * 11.0 - phase + seedOff) + 0.022 * sin(t * 21.0 - phase * 2.0 + seedOff * 1.6)) * arch;
  float edgeLobe = 0.042 * sin(t * 17.0 - phase * 2.0 + seedOff) * pow(t, 0.6);
  float hw = (0.028 + 0.16 * p_spread * pow(arch, 0.7)) * (1.0 - 0.42 * t * t) + edgeLobe * 0.5;
  float relY = q.y - cy - billow;
  float dy = abs(relY) - max(0.015, hw);
  float tailCut = span - 0.14 * (0.5 + 0.5 * sin(relY * 14.0 + phase + seedOff));
  float dx = max(q.x - 0.03, -tailCut - q.x);
  vec2 outside = max(vec2(dy, dx), 0.0);
  float d = length(outside) + min(max(dy, dx), 0.0);
  // Harmonious c0 -> c2 body with a crisp upper-crest spray highlight in c1 (no muddy mid-blends).
  vec3 baseCol = mix(c0, c2, smoothstep(0.2, 0.85, t));
  float upper = smoothstep(0.25, 0.72, relY / max(0.04, hw));
  float glint = 0.5 + 0.5 * sin(t * 14.0 - phase * 2.0 + seedOff);
  float crestMask = upper * smoothstep(0.35, 0.65, glint) * (1.0 - 0.35 * t);
  vec3 col = mix(baseCol, c1, crestMask);
  float body = fill(d);
  float softGlow = step(0.2, EDGE) * EDGE * 0.28 * halo(max(d, 0.0), 0.11);
  float a = max(body, softGlow);
  return vec4(inked(col, d), a);
}`,
});
