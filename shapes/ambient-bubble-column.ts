import { defineShape } from '../core/define.ts';

export const columnPearl = defineShape({
  name: 'column-pearl',
  about: 'A clear bubble edged with a luminous meniscus, a reflected crescent and a pin of light.',
  params: { film: 0.14, squeeze: 1, sheen: 1, scale: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(p_squeeze, 1.0 / p_squeeze) / max(0.001, p_scale);
    float r = length(q);
    float outer = r - 0.65;
    float thickness = EDGE > 0.2 ? p_film : max(1.1 * PIXEL, 0.115 + p_film * 0.86);
    float rim = max(outer, -outer - thickness);
    float coverage = fillw(rim, 0.22);
    float grazing = smoothstep(-0.48, 0.48, q.x * 0.55 - q.y);
    vec3 edge = mix(c0, c1, grazing);
    vec2 lens = vec2(q.x - q.y, q.x + q.y) * 0.7071;
    float arc = max(abs(r - 0.415) - 0.095 * p_sheen, lens.x + 0.305);
    float pin = length(q - vec2(0.13, 0.43)) - 0.091 * p_sheen;
    float shine = fillw(min(arc, pin), 0.12);
    float caustic = fillw(max(abs(r - 0.48) - 0.05, 0.37 - lens.x), 0.14);
    vec3 paint = mix(inked(edge, rim), c1, caustic);
    paint = mix(paint, c2, shine);
    float alpha = max(coverage, max(caustic, shine));
    if (EDGE > 0.2) {
      float light = halo(abs(outer + 0.05), 0.33);
      float veil = fillw(outer, 0.25) * (0.10 + 0.24 * grazing);
      paint = mix(edge, paint, alpha);
      alpha = max(alpha, max(veil, light * 0.58));
    }
    float margin = 1.0 - smoothstep(0.76, 0.93, r);
    return vec4(paint, alpha * margin);
  }`,
});
