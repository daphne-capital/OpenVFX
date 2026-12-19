import { defineShape } from '../core/define.ts';

/** Five adjacent impressions share a box. The nearest tip supplies the paper texture. */
export const chalkDab = defineShape({
  name: 'chalk-dab',
  about: 'Dry chalk stipples with broken edges and little crumbs of loose pigment.',
  params: {
    tooth: 0.6,
    x0: 0, y0: 0, r0: 0, x1: 0, y1: 0, r1: 0, x2: 0, y2: 0, r2: 0,
    x3: 0, y3: 0, r3: 0, x4: 0, y4: 0, r4: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec3 tip = vec3(p_x0, p_y0, p_r0);
  float best = 100.0;
  float index = 0.0;
  for (int i = 0; i < 5; i++) {
    vec3 t = vec3(p_x0, p_y0, p_r0);
    if (i == 1) t = vec3(p_x1, p_y1, p_r1);
    if (i == 2) t = vec3(p_x2, p_y2, p_r2);
    if (i == 3) t = vec3(p_x3, p_y3, p_r3);
    if (i == 4) t = vec3(p_x4, p_y4, p_r4);
    float dist = length(uv - t.xy) / max(t.z, 0.0001);
    if (t.z > 0.0001 && dist < best) {
      best = dist;
      tip = t;
      index = float(i);
    }
  }
  vec2 q = (uv - tip.xy) * vec2(1.0, 1.07) / max(0.0001, tip.z);
  vec2 offset = vec2(21.0, 13.0) * SEED + vec2(index, index * 0.3);
  float grain = hash21(floor(clamp(q, -2.0, 2.0) * 19.0 + offset));
  float rough = vnoise(clamp(q, -2.0, 2.0) * 5.0 + offset) - 0.5;
  float d = length(q) - 0.72 + p_tooth * (0.24 * rough + 0.17 * (grain - 0.5));
  float grit = step(0.91, grain) * fillw((length(q) - 0.94) * tip.z, 0.08 * tip.z);
  float cover = max(grit, fillw(d * tip.z, 0.35 * tip.z) * step(0.1 * p_tooth, grain));
  vec3 face = mix(c0, c1, step(0.5, mod(index, 2.0)));
  vec3 pigment = mix(face, c2, smoothstep(0.36, 0.8, length(q) + rough * 0.3) * 0.75);
  pigment = mix(pigment, c2, smoothstep(0.67, 0.95, grain) * 0.8);
  return vec4(inked(pigment, d * 1.6), cover * (1.0 - step(1.1, best)));
}`,
});
