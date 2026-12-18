import { defineShape } from '../core/index.ts';

// Keep the irregular shoreline and its reflection in the same coordinates.
export const wetSpot = defineShape({
  name: 'wet-spot',
  about: 'A shallow scalloped pool with a refracted lip and a pair of sky reflections.',
  params: { phase: 0, depth: 0.7, ripple: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    float phase = p_phase + PLAY * 6.283;
    float bend = sin(phase + 5.0*q.x);
    q.y += 0.075*bend + 0.065*q.x*cos(phase);
    q.x += 0.08*sin(phase + 4.0*q.y);
    float d = length(q) - 0.765 + 0.05*sin(phase + 8.0*q.x)*cos(6.0*q.y);
    vec2 h = q - vec2(-0.24 + p_ripple, 0.35);
    h.y += 0.31*h.x + 0.95*h.x*h.x;
    float slash = length(vec2(0.38*h.x, h.y)) - 0.144;
    float fleck = length(q - vec2(0.36, 0.26)) - 0.115;
    float shine = fillw(max(d + 0.06, min(slash, fleck)), 0.13);
    float pool = fillw(d + 0.135 + 0.09*q.y, 0.25);
    float lens = fillw(length(q - vec2(0.0, 0.30 + p_ripple)) - 0.67, 0.48);
    vec3 water = mix(c1, mix(c2, c0, lens), pool);
    water = mix(water, c2, shine);
    return vec4(inked(water, d), fillw(d, 0.38));
  }`,
});
