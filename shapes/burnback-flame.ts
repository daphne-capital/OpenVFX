import { defineShape } from '../core/define.ts';

// Three tongues with a shared foot. The outside lobes bend away from the
// centre, leaving a notch between the flames even at small sizes.
export const burnbackFlame = defineShape({
  name: 'burnback-flame',
  about: 'A curling flame with two shorter tongues and a hot teardrop at the foot.',
  params: { lean: 0.12 },
  glsl: `float tongue(vec2 q, float height, float spread, float bend) {
    float h = clamp((q.y + 0.68) / height, 0.0, 1.0);
    float x = q.x - bend * h * h;
    float r = spread * sqrt(max(0.0, 4.0 * h * (1.0 - h))) * (1.0 - 0.84 * h);
    return max(abs(x) - r, max(-0.68 - q.y, q.y + 0.68 - height));
  }
  vec4 shape(vec2 uv) {
    float phase = T * 12.0 + SEED * 6.28;
    float h = clamp((uv.y + 0.68) / 1.44, 0.0, 1.0);
    vec2 q = uv;
    q.x -= h * (0.13 * sin(phase - 7.0 * h) + p_lean * h);
    float d = tongue(q, 1.42 + 0.07 * sin(phase), 0.42, 0.03);
    d = min(d, tongue(q + vec2(0.15, 0.0), 0.92 + 0.13 * cos(phase), 0.27, -0.24));
    d = min(d, tongue(q - vec2(0.16, 0.0), 0.78 - 0.16 * sin(phase), 0.26, 0.23));
    float hot = tongue(q, 0.83 + 0.1 * cos(phase), 0.245, -0.03);
    vec3 body = mix(c2, c1, smoothstep(0.0, 0.13, -d));
    body = mix(body, c0, 1.0 - smoothstep(-0.02, 0.035, hot));
    return vec4(inked(body, d), fillw(d, 0.35));
  }`,
});
