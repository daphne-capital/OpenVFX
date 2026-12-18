import { defineShape } from '../core/index.ts';

export const bobbingPlume = defineShape({
  name: 'bobbing-plume',
  about: 'A round-tipped curl of vapour narrowing to a thread at the foot.',
  params: { bend: 0.25, phase: 0, breadth: 0.35, offset: 0, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float s = clamp(0.5 + uv.y / 1.56, 0.0, 1.0);
    float mid = p_bend * sin(p_phase - (1.0-s)*5.6) * (0.44 + 0.56*s);
    float r = p_breadth * (0.22 + 1.28*s*s);
    float x = uv.x - mid - p_offset * r * sin(3.141593*s);
    float w = r * p_weight;
    float d = (length(vec2(x / max(w, 0.001), uv.y / 0.78)) - 1.0) * w;
    vec3 paint = mix(c0, c1, smoothstep(0.16, 0.77, s));
    paint = mix(paint, c2, smoothstep(0.68, 1.0, s));
    return vec4(inked(paint, d), fillw(d, 0.38));
  }`,
});
