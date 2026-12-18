import { defineShape } from '../core/index.ts';

// Separate projections share the same light direction, including when restyled.
export const retreatingShade = defineShape({
  name: 'retreating-shade',
  about: 'A flattened cast shadow with a feathered far edge and a tighter near edge.',
  params: { depth: 0.4, softness: 0.4, cast: 0, shade: 1, tint: 0, flat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    q.x -= q.y * (PLAY - 0.5) * 0.19;
    q.y -= p_cast;
    float r = length(q);
    float blur = p_softness * (1.0 + 0.24 * q.y);
    float d = r - 0.9;
    float coverage = fill(d) * mix(1.0 - smoothstep(0.9 - blur, 0.91, r), 1.0, p_flat);
    float grey = dot(c0, vec3(0.333333));
    vec3 dusk = mix(vec3(grey), c0, 0.13) * p_shade;
    vec3 pigment = mix(dusk, c0, p_tint);
    return vec4(inked(pigment, d), coverage);
  }`,
});
