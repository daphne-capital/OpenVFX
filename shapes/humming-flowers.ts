import { defineShape } from '../core/define.ts';

// Fold the corolla into one sector. The two lobes at a petal tip share a dark vein.
export const hummingCorolla = defineShape({
  name: 'humming-corolla',
  about: 'Notched petals with a sunlit lip and a tapered stripe down each fold.',
  params: { petals: 6, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float stepAngle = 6.2831853 / p_petals;
  float a = mod(atan(uv.y, uv.x + 0.00001) + stepAngle * 0.5, stepAngle) - stepAngle * 0.5;
  vec2 v = vec2(cos(a), sin(a)) * r;
  float w = sin(stepAngle * 0.5) * (0.34 + 0.52 * v.x) * p_open;
  float slit = 0.072 * exp(-90.0 * v.y * v.y) * smoothstep(0.62, 0.86, v.x);
  float d = (length(vec2((v.x - 0.51 + slit) / 0.43, v.y / w)) - 1.0) * w;
  d = min(d, r - 0.28);
  float fold = smoothstep(0.06, 0.7, abs(v.y) / w);
  float vein = 1.0 - smoothstep(0.01, 0.043, abs(v.y) + 0.055 * max(0.0, v.x - 0.24));
  vec3 body = mix(c1, c0, smoothstep(0.19, 0.69, r) * (1.0 - 0.3 * fold));
  body = mix(body, c2, 0.58 * vein + 0.38 * smoothstep(0.72, 0.92, r));
  return vec4(inked(body, d), fillw(d, 0.35));
}`,
});
