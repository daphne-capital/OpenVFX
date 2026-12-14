// A compact jagged briar-root collar on the ground at the origin where thorny branches punch through the floor.
// Soft themes carry a crisp edge glow that fades to zero before the quad border; flat themes stay solid and snap off
// before thinning into hairlines or checkerboards.
import { defineShape } from '../core/define.ts';

export const thornCrown = defineShape({
  name: 'thorn-crown',
  about: 'A jagged ground collar of thorny root spikes and a cracked ring at the base of a briar burst.',
  params: {
    radius: 0.64,
    spikes: 9,
    inner: 0.22,
    ringW: 0.055,
    rot: 0,
    soft: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_rot) * uv;
  float r = length(q);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float isSoft = clamp(p_soft, 0.0, 1.0);
  float borderFade = 1.0 - smoothstep(0.82, 0.96, r);

  // Sharp radiating root-spikes with seeded lengths.
  float count = max(3.0, floor(p_spikes + 0.5));
  float turn = atan(q.y, q.x) / 6.2831853 + 0.5;
  float cell = floor(turn * count);
  float s = abs(fract(turn * count) - 0.5) * 2.0;
  float reachJit = 0.76 + 0.24 * hash21(vec2(cell, floor(SEED * 73.0) + 3.0));
  float starEdge = mix(p_inner, p_radius * reachJit, pow(1.0 - s, 3.0));
  float dStar = r - starEdge;

  float alive = step(1.4 * px, p_radius);
  float crispStar = fill(dStar) * alive;
  float softStar = max(
    fill(dStar),
    EDGE * 0.34 * halo(max(dStar, 0.0), 0.065)
  ) * borderFade * alive;
  float starA = mix(crispStar, softStar, isSoft);

  // Crisp fractured ground ring around the root base.
  float rRing = p_radius * 0.76;
  float hw = p_ringW * 0.5;
  float dRing = abs(r - rRing) - hw;
  float crispRing = stroke(r - rRing, max(hw, 0.8 * PIXEL)) * step(0.75 * px, hw) * alive;
  float softRing = max(
    fill(dRing),
    EDGE * 0.32 * halo(max(dRing, 0.0), p_ringW * 1.5 + 0.025)
  ) * borderFade * alive;
  float ringA = mix(crispRing, softRing, isSoft);

  float radialT = smoothstep(p_inner * 0.5, max(p_radius * 0.9, 0.01), r);
  vec3 bladeRgb = mix(c0, mix(c1, c2, smoothstep(0.45, 0.95, radialT)), smoothstep(0.1, 0.55, radialT));
  vec3 starRgb = inked(bladeRgb, dStar);
  vec3 ringRgb = inked(mix(c0, c2, 0.4), dRing * max(1.0, 0.14 / max(hw, 1e-4)));

  float outA = max(starA, ringA);
  vec3 outRgb = mix(ringRgb, starRgb, clamp(starA / max(outA, 1e-4), 0.0, 1.0));
  return vec4(outRgb, outA);
}`,
});
