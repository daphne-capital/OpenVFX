// Forged anvil critical-hit starburst shape: crisp upward-fanned strike spikes with a blazing inner core.
import { defineShape } from '../core/define.ts';

const STAR_GLSL = `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.08);
  float spikes = max(4.0, floor(p_spikes + 0.5));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  vec2 q = rot2(p_rot + p_phase * TURN) * uv;
  float r = length(q);
  float ang = atan(q.y, q.x);

  // Asymmetric anvil strike burst: spikes fan slightly taller upward (+y) like hammer sparks off hot iron.
  float upBias = 0.84 + 0.24 * clamp(uv.y / max(R, 0.1) * 0.5 + 0.5, 0.0, 1.0);
  float turn = (ang / TURN) + 0.5;
  float cell = floor(turn * spikes);
  float s = abs(fract(turn * spikes) - 0.5) * 2.0;
  float jitter = 1.0 - 0.34 * hash21(vec2(cell + 3.0, floor(p_phase * 83.0)));
  float spikeLen = mix(p_inner, jitter * upBias, pow(1.0 - s, p_sharp)) * R;
  float d = r - spikeLen;

  // Inner sharp accent star nested inside the outer burst so both primary and accent command real visual share.
  float innerLen = spikeLen * 0.68;
  float dIn = r - innerLen;
  float dCore = r - R * 0.28;

  float on = step(mix(0.01, 2.5 * px, S), R);
  float fillOuter = fill(d) * on;
  float fillInner = fill(dIn) * on;
  float fillCore = fill(dCore) * on;

  float edgeFade = 1.0 - smoothstep(0.84, 1.0, length(uv));
  float bloom = (1.0 - S) * EDGE * 0.55 * halo(max(d, 0.0), 0.18 * R) * edgeFade * on;
  float cov = max(fillOuter, bloom);

  vec3 col = mix(c0, c2, clamp(fillInner * 0.85, 0.0, 1.0));
  col = mix(col, c1, clamp(fillCore, 0.0, 1.0));
  vec3 rgb = mix(c0, inked(col, d), clamp(fillOuter / max(cov, 1e-4), 0.0, 1.0));
  return vec4(rgb, cov);
}
`;

/** Asymmetric forged-metal impact starburst for critical-hit strikes. */
export const critStar = defineShape({
  name: 'impact-critical-hit-number-pop-crit-star',
  about:
    'An upward-fanned forged impact starburst: c0 outer spikes, c1 blazing core, c2 bright inner star.',
  params: {
    radius: 0.84,
    spikes: 8,
    sharp: 2.1,
    inner: 0.26,
    rot: 0,
    solid: 0,
    phase: 0,
  },
  glsl: STAR_GLSL,
});
