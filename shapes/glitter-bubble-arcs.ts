import { defineShape } from '../core/define.ts';

export const arcPearl = defineShape({
  name: 'arc-pearl',
  about: 'A clear film, a crescent reflection and a rim glint that forks into two star-tipped threads.',
  params: { branch: 0.16, shine: 1, angle: 0, side: 1, padding: 2.4 },
  glsl: `float jewel(vec2 pt, float size) {
  vec2 q = abs(pt);
  return (q.x + q.y + 8.0 * q.x * q.y / size - size) * 0.48;
}
float twig(vec2 pt, vec2 endPt) {
  float s = clamp(dot(pt, endPt) / dot(endPt, endPt), 0.0, 1.0);
  return length(pt - endPt * s);
}
vec4 shape(vec2 uv) {
  vec2 filmUV = uv * p_padding;
  float r = length(filmUV);
  float d = abs(r - 0.76) - 0.118;
  float film = stroke((r - 0.76) / p_padding, 0.236 / p_padding);
  vec3 rim = mix(c1, c0, smoothstep(-0.46, 0.72, filmUV.y - 0.46 * filmUV.x));
  float chin = stroke((r - 0.61) / p_padding, 0.082 / p_padding) * smoothstep(0.28, 0.58, -filmUV.y + 0.22 * filmUV.x);
  float arc = stroke((r - 0.57) / p_padding, 0.134 / p_padding) * smoothstep(0.39, 0.54, dot(filmUV, vec2(-0.64, 0.77)));
  float dotLight = fillw((length(filmUV - vec2(0.22, 0.49)) - 0.091) / p_padding, 0.06);
  float spec = max(arc, dotLight);
  float tint = EDGE > 0.2 ? 0.26 * fillw((r - 0.74) / p_padding, 0.28) * max(0.0, 0.86 - filmUV.y) : 0.0;
  vec3 col = mix(c0, inked(rim, d), film);
  col = mix(col, c2, max(spec, chin * 0.68));
  float alpha = max(max(film, tint), max(spec, chin));

  vec2 v = filmUV - vec2(-p_side * 0.51, 0.62);
  float c = cos(p_angle), s = sin(p_angle);
  vec2 q = vec2(c * v.x + s * v.y, -s * v.x + c * v.y) / p_shine;
  q.y += 0.38 * p_branch;
  float star = jewel(q, 0.69 - 0.33 * p_branch);
  vec2 root = q - vec2(0.0, 0.23);
  vec2 a = vec2(-0.39, 0.42) * p_branch;
  vec2 b = vec2(0.32, 0.68) * p_branch;
  float line = min(twig(root, a), twig(root, b));
  float tip = min(jewel(root - a, 0.21), jewel(root - b, 0.265));
  float k = p_shine / p_padding;
  float split = stroke(line * k, 0.085 * k);
  float light = fillw(min(star, tip) * k, 0.26 * k);
  float spark = max(max(light, split), 0.44 * EDGE * halo(length(q), 0.53));
  return vec4(mix(col, mix(c0, c2, light), spark), max(alpha, spark));
}`,
});
