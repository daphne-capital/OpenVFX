// Electric shock target outline shape: subtle crackling electric highlights hugging an upright character silhouette
// as current courses over the body. Broken along the rim so it reads as electric light on a body, never a solid pill.
import { defineShape } from '../core/define.ts';

export const shockBody = defineShape({
  name: 'shock-body',
  about:
    'Crackling electric light hugging an upright character silhouette: c0 is the main charge colour, c1 hot core ' +
    'flickers, c2 deeper outer aura. Animate pulse 0..1 to modulate brightness safely under the flash limit.',
  params: {
    /** Capsule radius (body half-width) in uv units. */
    rad: 0.48,
    /** Half-length of the vertical straight segment of the capsule, in uv units. */
    seg: 0.34,
    /** Flicker/intensity level, 0..1 (kept under 3 Hz by the caller). */
    pulse: 1,
    /** Rim jag/crackle distortion along the outline, 0..1. */
    jag: 0.4,
    /** 1 for flat/pixel themes (broken opaque rim sparks that thin away cleanly); 0 for glowing themes. */
    solid: 0,
    /** Per-play random seed offset, 0..1. */
    phase: 0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float p = clamp(p_pulse, 0.0, 1.0);
  float S = clamp(p_solid, 0.0, 1.0);
  if (p <= mix(0.004, 0.14, S)) return vec4(0.0);

  float ph = floor(fract(p_phase) * 83.0) + 1.0;
  float ang = atan(uv.y, uv.x);
  float stepT = floor(U * 8.0) * 1.37 + ph;
  // Jagged crackle offset hugging the target silhouette.
  float crk = (vnoise(vec2(ang * 5.0 + ph * 0.47, stepT)) - 0.5) * 0.18 * p_jag;
  vec2 q = vec2(uv.x, uv.y - clamp(uv.y, -p_seg, p_seg));
  float d = length(q) - p_rad + crk;

  // Break the rim into intermittent electric outline segments so it reads as crackling charge, never a drawn oval.
  float segNoise = vnoise(vec2(ang * 4.2 + ph * 0.71, stepT * 0.75));
  float rimBreak = smoothstep(0.38, 0.66, segNoise + 0.16 * p);
  float rimBreakSolid = step(0.52 - 0.1 * p, segNoise);

  float rimW = (0.026 + 0.024 * p) * mix(1.0, 1.1, S);
  float effW = max(rimW, 0.85 * PIXEL * S);
  float dRim = abs(d) - effW * 0.5;

  float aa = 0.5 * fwidth(d) + 1e-5;
  float rimSolid = (PIXEL > 0.0 ? stroke(d, effW * 0.58) : 1.0 - smoothstep(-aa, aa, dRim)) * rimBreakSolid;
  float rimSoft = max(fillw(dRim, max(rimW * 2.4, 0.05)), EDGE * 0.75 * halo(max(dRim, 0.0), 0.15 * p + 0.03)) * rimBreak;

  // Soft themes: gentle inner electric flash illuminating the target body + broken hot rim highlights.
  float insideGlow = (1.0 - S) * fill(d) * (0.14 + 0.26 * p) * (0.4 + 0.6 * smoothstep(-p_rad, 0.0, d));
  float rimA = mix(rimSoft * (0.5 + 0.45 * p), rimSolid, S);
  float a = clamp(max(insideGlow, rimA), 0.0, 1.0);

  float hot = 1.0 - smoothstep(0.0, max(effW * 0.75, 0.01), abs(d));
  vec3 bodyCol = mix(c2, c0, 0.5 + 0.5 * p);
  vec3 rimCol = mix(c0, c1, clamp(0.45 + 0.55 * hot * p, 0.0, 1.0));
  vec3 col = mix(bodyCol, rimCol, clamp(rimA / max(a, 1e-4), 0.0, 1.0));

  return vec4(col, a);
}
`,
});
