// A ruffled dress tier: a squashed, wavy-edged ring. Give the quad a wider-than-tall size for the flare; the shape
// draws in plain uv (no ASPECT correction), so the quad's own proportions give the ellipse.
import { defineShape } from '../core/define.ts';

/**
 * One ruffled tier: a wavy ring shading from c0 at its top edge to c1 at its bottom, with a bright crest (c2) on
 * each wave's outer peak. `waves` is the number of ruffled scallops round it; `amp` their depth, as a share of
 * `radius`; `crest` how much of the peak glints.
 */
export const ruffleTier = defineShape({
  name: 'ruffle-tier',
  about: 'A wavy, squashed ring: a ruffled dress tier shading c0 (top) to c1 (bottom), with a glinting crest (c2) on each scallop.',
  params: { radius: 0.6, width: 0.16, waves: 6, amp: 0.12, phase: 0, crest: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float ang = atan(uv.y, uv.x);
  float wave = cos(p_waves * ang + p_phase);
  float ringR = p_radius + p_amp * wave;
  float r = length(uv);
  float d = abs(r - ringR) - p_width * 0.5;
  float topShare = clamp(uv.y / max(p_radius + p_amp, 0.001) * 0.5 + 0.5, 0.0, 1.0);
  vec3 base = mix(c1, c0, topShare);
  float glint = p_crest * smoothstep(0.3, 1.0, wave);
  vec3 col = mix(base, c2, glint);
  float thin = max(p_width, 0.0001);
  return vec4(inked(col, d * max(1.0, 0.08 / thin)), fillw(d, clamp(thin * 1.6, 0.03, 1.0)));
}`,
});
