import { defineShape } from '../core/index.ts';

export const jarGlass = defineShape({
  name: 'pulse-jar-glass',
  about: 'Clear jar with rolled shoulders, a thick curved foot and a fluted screw cap.',
  params: { shine: 0.5 },
  glsl: `float jarBox(vec2 q, vec2 b, float r) {
  vec2 v = abs(q) - b + r;
  return length(max(v, vec2(0.0))) + min(max(v.x, v.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float belly = jarBox(q + vec2(0.0, 0.095), vec2(0.57, 0.72), 0.205);
  float neck = jarBox(q - vec2(0.0, 0.59), vec2(0.396, 0.129), 0.046);
  float edge = min(belly, neck);
  float glass = stroke(edge + 0.024, 0.055);
  float foot = stroke(belly + 0.095, 0.072) * (1.0 - smoothstep(-0.72, -0.54, q.y));
  float shine = fillw(jarBox(q - vec2(-0.441, 0.218), vec2(0.029, 0.212), 0.028), 0.07);
  shine = max(shine, fillw(length(q - vec2(-0.441,-0.095)) - 0.034, 0.07));
  float bounce = stroke(belly + 0.117, 0.067 + 0.06 * p_shine) * smoothstep(0.26, 0.39, q.x) * (1.0 - smoothstep(0.14, 0.48, abs(q.y + 0.32)));
  float lid = jarBox(q - vec2(0.0, 0.765), vec2(0.465, 0.111), 0.052);
  float ribs = smoothstep(0.33, 0.74, cos(q.x * 65.0)) * (1.0 - smoothstep(0.04, 0.072, abs(q.y - 0.765)));
  vec3 metal = mix(c1, c0, 0.18 + 0.42 * ribs + 0.35 * smoothstep(0.78, 0.84, q.y));
  float rim = fillw(jarBox(q - vec2(0.0, 0.615), vec2(0.451, 0.03), 0.026), 0.06);
  float cover = fillw(lid, 0.13);
  float line = max(max(glass, foot), rim);
  vec3 tint = mix(c1, c0, 0.35 + 0.4 * p_shine + 0.2 * smoothstep(-0.42, 0.45, q.y));
  vec3 col = mix(tint, inked(metal, lid), cover);
  col = mix(col, c2, max(foot, bounce) * (0.64 + 0.36 * p_shine));
  col = mix(col, c0, shine);
  return vec4(col, max(max(line, cover), max(shine, bounce)));
}`,
});

export const jarGleam = defineShape({
  name: 'pulse-jar-gleam',
  about: 'A pinpoint of light with a pair of tapered glints and a small pool of radiance.',
  params: { beat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 a = abs(uv);
  float ray = min(a.x + a.y * 0.19, a.y + a.x * 0.245) - 0.149;
  float d = min(ray, r - 0.212);
  float spark = fillw(d, 0.19);
  float pool = EDGE > 0.2 ? halo(max(r - 0.14, 0.0), 0.85) : fillw(r - 0.49, 0.32);
  vec3 col = mix(c1, c0, smoothstep(0.05, 0.77, r));
  col = mix(col, c2, spark * (0.56 + 0.44 * p_beat));
  return vec4(col, max(spark, pool * (0.67 + 0.25 * p_beat)));
}`,
});
