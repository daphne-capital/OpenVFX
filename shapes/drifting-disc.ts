import { defineShape } from '../core/index.ts';

// The face and its spill use the same radial coordinate. Keep the centre of
// the wash broad so the light reads as a flat patch, not a lit sphere.
export const driftingDisc = defineShape({
  name: 'drifting-disc',
  about: 'A round wash of colour with a feathered edge or its surrounding spill.',
  params: { dx: 0, dy: 0, radius: 0.4, spread: 0.5, angle: 0, spill: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(p_dx, p_dy);
    float d = length(q) - p_radius;
    float t = dot(q, vec2(cos(p_angle), sin(p_angle))) / max(0.0001, p_radius);
    vec3 wash = mix(c0, c1, smoothstep(-1.0, 0.1, t));
    wash = mix(wash, c2, smoothstep(0.05, 1.0, t));
    if (p_spill > 0.5) {
      float reach = max(0.0001, p_radius * p_spread);
      if (EDGE > 0.2) {
        return vec4(wash, halo(max(d, 0.0), reach) * (1.0 - smoothstep(0.6, 1.0, d / reach)));
      }
      float outer = d - reach * 0.4;
      return vec4(inked(wash, outer), fillw(outer, p_radius));
    }
    return vec4(wash, fillw(d, p_radius * 0.48));
  }`,
});
