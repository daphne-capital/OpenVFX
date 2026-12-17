import { defineShape } from '../core/index.ts';

export const ropePearl = defineShape({
  name: 'rope-pearl',
  about: 'A hanging bead with a narrow neck, shaded rim and two small reflections.',
  params: { neck: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.62;
    float body = length(q) - 1.0;
    vec2 join = vec2(q.x, q.y - clamp(q.y, 0.72, 1.25));
    float d = min(body, length(join) - p_neck);
    float shade = length(q - vec2(-0.10, 0.14));
    vec3 glass = mix(c0, c1, smoothstep(0.65, 1.02, shade));
    float glint = length(q - vec2(-0.32, 0.39)) - 0.23;
    float rim = abs(length(q) - 0.77) - 0.07;
    glass = mix(glass, c2, max(fillw(glint * 0.62, 0.2),
        0.65 * fillw(rim * 0.62, 0.12) * smoothstep(0.34, 0.7, -q.y)));
    return vec4(inked(glass, d * 0.62), fillw(d * 0.62, 0.3));
  }`,
});
