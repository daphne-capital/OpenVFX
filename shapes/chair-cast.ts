import { defineShape } from '../core/define.ts';

// Project the whole cutout together so that the open back and the gaps between
// the four feet survive both the floor projection and the upright pose.
export const chairCast = defineShape({
  name: 'chair-cast',
  about: 'A raked spindle chair in three-quarter shadow, with a curved crest and a narrow penumbra.',
  params: { lean: 0, weight: 1 },
  glsl: `float chairRail(vec2 q, vec2 a, vec2 b, float r, float tip) {
  vec2 axis = b - a;
  float h = clamp(dot(q - a, axis) / dot(axis, axis), 0.0, 1.0);
  return length(q - a - axis * h) - mix(r, tip, h) * p_weight;
}
float seatSide(vec2 q, vec2 a, vec2 b) {
  vec2 v = normalize(b - a);
  return dot(q - a, vec2(-v.y, v.x));
}
vec4 shape(vec2 uv) {
  vec2 q = uv * 1.18;
  q.x -= p_lean * (q.y + 0.76);
  vec2 a = vec2(-0.52, 0.01);
  vec2 b = vec2(0.10, 0.14);
  vec2 c = vec2(0.57, -0.06);
  vec2 f = vec2(-0.10, -0.23);
  float seat = max(max(seatSide(q,a,b), seatSide(q,b,c)), max(seatSide(q,c,f), seatSide(q,f,a))) - 0.024;
  float lip = min(chairRail(q, f, c, 0.068, 0.06), chairRail(q, a, f, 0.056, 0.068));
  float d = min(seat, lip);
  d = min(d, chairRail(q, a, vec2(-0.58,-0.59), 0.061,0.036));
  d = min(d, chairRail(q, b, vec2(0.13,-0.47), 0.054,0.033));
  d = min(d, chairRail(q, c, vec2(0.62,-0.69), 0.061,0.038));
  d = min(d, chairRail(q, f, vec2(-0.12,-0.84), 0.064,0.04));
  vec2 left = vec2(-0.63, 0.69);
  vec2 right = vec2(0.014, 0.82);
  d = min(d, chairRail(q, a, left, 0.055,0.058));
  d = min(d, chairRail(q, b, right, 0.051,0.055));
  for (int i = 1; i <= 2; ++i) {
    float t = float(i) / 3.0;
    d = min(d, chairRail(q, mix(a,b,t), mix(left,right,t), 0.036,0.042));
  }
  vec2 crown = q;
  crown.y -= 0.048 * max(0.0, 1.0 - pow(clamp(abs(q.x + 0.31) / 0.33, 0.0, 1.0), 2.0));
  float crest = chairRail(crown, left, right, 0.078,0.071);
  d = min(d, crest);
  float trim = 1.0 - smoothstep(-0.036, 0.002, min(crest, lip));
  float edge = smoothstep(-0.045, 0.004, d);
  float tint = mix(0.11, 0.38, EDGE) + 0.08 * (0.5 - q.y * 0.5);
  vec3 shade = mix(c0, c1, tint);
  vec3 col = mix(shade, c2, max(0.56 * trim, edge * (0.52 + 0.45 * EDGE)));
  return vec4(inked(col, d * 2.5), max(fillw(d, 0.09), 0.36 * EDGE * halo(max(d,0.0),0.075)));
}`,
});
