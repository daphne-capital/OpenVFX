import { defineShape } from '../core/index.ts';

// A broad curved inlay revolves under the stationary reflection on the coating.
export const reboundBall = defineShape({
  name: 'rebound-ball',
  about: 'A polished rubber ball with a rolling stripe and a compressed contact pose.',
  params: { squash: 1, axisX: 1, axisY: 0, band: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(p_squash, 1.0 / p_squash) / 0.73;
    float d = (length(q) - 1.0) * 0.73;
    float z = sqrt(max(0.0, 1.0 - dot(q, q)));
    float seam = dot(q, vec2(p_axisX, p_axisY)) + (0.25 + PLAY * 0.2) * z;
    float stripe = fillw(abs(seam) - p_band, 0.18);
    vec3 paint = mix(c0, c2, stripe);
    float shade = dot(vec3(q, z), vec3(-0.44, 0.68, 0.58));
    paint = mix(c1, paint, 0.18 + 0.82 * smoothstep(-0.18, 0.35, shade));
    float spot = fillw(length((q - vec2(-0.33, 0.46)) * vec2(0.83, 1.28)) - 0.22, 0.16);
    return vec4(inked(mix(paint, c2, spot), d), fill(d));
  }`,
});
