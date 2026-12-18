import { defineShape } from '../core/define.ts';

/** Five leaf blades share one cut stem, so the entire sprig can turn as one. */
export const herbSprig = defineShape({
  name: 'herb-sprig',
  about: 'A fresh herb cutting with paired, lightly toothed leaves, folded faces and branching veins.',
  params: { breadth: 1, curl: 0, natural: 1 },
  glsl: `vec4 blade(vec2 q, vec2 root, vec2 tip, float bend, float width) {
  vec2 axis = tip - root;
  float len = length(axis);
  vec2 v = axis / len;
  vec2 local = q - root;
  float t = dot(local, v) / len;
  float a = clamp(t, 0.0, 1.0);
  float arch = 4.0 * a * (1.0 - a);
  float x = dot(local, vec2(v.y, -v.x)) - bend * arch;
  float radius = width * p_breadth * arch * (1.2 - 0.48 * a);
  radius *= 1.0 + 0.047 * sin(38.0 * a);
  float d = max(abs(x) - radius, max(-t, t - 1.0) * len);
  vec3 shade = mix(c1, c0 * 0.52, p_natural * 0.84);
  vec3 sun = mix(c2, c0, p_natural * 0.62);
  vec3 face = mix(shade, c0, smoothstep(-0.014, 0.014, x));
  float ribs = abs(fract((a - abs(x) * 1.28) * 4.5) - 0.5);
  float vein = max(1.0 - smoothstep(0.008, 0.023, abs(x)),
    0.56 * (1.0 - smoothstep(0.024, 0.085, ribs)) * arch);
  vec3 leaf = mix(face, sun, max(vein, smoothstep(0.67, 1.0, a) * 0.8));
  return vec4(leaf, d);
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x -= 0.075 * q.y * q.y + p_curl * q.y;
  float stem = length(q - vec2(0.0, clamp(q.y, -0.82, 0.46))) - 0.043;
  vec4 cut = vec4(mix(c0, c2, 0.34), stem);
  vec4 lowL = blade(q, vec2(0.0, -0.41), vec2(-0.68, -0.08), 0.055, 0.168);
  vec4 lowR = blade(q, vec2(0.0, -0.36), vec2(0.59, -0.12), -0.055, 0.163);
  vec4 midL = blade(q, vec2(0.0, -0.04), vec2(-0.56, 0.50), 0.063, 0.197);
  vec4 midR = blade(q, vec2(0.0, 0.02), vec2(0.64, 0.43), -0.037, 0.193);
  vec4 crown = blade(q, vec2(0.0, 0.26), vec2(-0.055, 0.91), 0.046, 0.178);
  if (lowL.a < cut.a) cut = lowL;
  if (lowR.a < cut.a) cut = lowR;
  if (midL.a < cut.a) cut = midL;
  if (midR.a < cut.a) cut = midR;
  if (crown.a < cut.a) cut = crown;
  return vec4(inked(cut.rgb, cut.a * 1.65), fillw(cut.a, 0.22));
}`,
});
