import { defineShape } from '../core/define.ts';

/** The well turns with the painted rim; the reflection stays on the near lip. */
export const spinningDish = defineShape({
  name: 'spinning-dish',
  about: 'A shallow glazed plate with a raised foot, a double pinstripe and painted leaves.',
  params: { angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.15 - vec2(0.0, 0.12);
    float r = length(q);
    float top = r - 0.88;
    float side = length(q + vec2(0.0, 0.24)) - 0.81;
    float foot = length((q + vec2(0.0, 0.78)) * vec2(0.74, 1.0)) - 0.302;
    float d = min(top, min(side, foot));
    vec3 body = mix(c1, c0, fillw(side + 0.085, 0.3));
    float a = atan(q.y, q.x + 0.00001) - p_angle;
    float well = length(q + vec2(0.0, 0.035));
    vec3 face = mix(c0, mix(c1, c2, smoothstep(-0.54, 0.1, q.y)), fillw(well - 0.56, 0.25));
    face = mix(face, c1, stroke(well - 0.56, 0.075));
    face = mix(face, c1, stroke(r - 0.81, 0.065));
    float leaf = length(vec2((r - 0.693) * 1.35, sin(4.0*a + 2.6*r) * 0.19)) - 0.094;
    face = mix(face, c1, fillw(leaf, 0.14));
    vec2 bud = vec2(cos(a), sin(a)) * r - vec2(0.205, 0.0);
    float brush = length(bud * vec2(0.63, 1.15)) - 0.122;
    face = mix(face, c0, fillw(brush, 0.17));
    face = mix(face, c2, stroke(r - 0.852, 0.035) * smoothstep(0.12, 0.66, q.y - q.x));
    return vec4(inked(mix(body, face, fillw(top, 0.25)), d), fillw(d, 0.28));
  }`,
});
