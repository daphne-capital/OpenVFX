import { defineShape } from '../core/define.ts';

export const palmBird = defineShape({
  name: 'palm-bird',
  about: 'A side view of a bird with two beating wings, pointed flight feathers and a forked tail.',
  params: { beat: 1, facing: 1 },
  glsl: `float quill(vec2 p, vec2 a, vec2 b, float base, float tip) {
  vec2 axis = b - a;
  float t = clamp(dot(p - a, axis) / max(dot(axis, axis), 0.001), 0.0, 1.0);
  return length(p - a - axis * t) - mix(base, tip, t);
}
float wing(vec2 p, float beat) {
  vec2 joint = vec2(0.09, 0.43 * beat);
  float sweep = 0.24 * (1.0 - abs(beat));
  float d = quill(p, vec2(-0.06,0.04), joint, 0.19, 0.14);
  d = min(d, quill(p, joint, vec2(-0.32-sweep, 0.89 * beat), 0.15, 0.012));
  d = min(d, quill(p, joint - vec2(0.09,0.0), vec2(-0.49-sweep, 0.72 * beat), 0.14, 0.014));
  d = min(d, quill(p, vec2(-0.12,0.28 * beat), vec2(-0.54-sweep, 0.48 * beat), 0.16, 0.016));
  return d;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * p_facing, uv.y);
  float back = wing((p - vec2(0.05,0.0)) / vec2(-0.68,0.82), 0.63 * p_beat + 0.35) * 0.73;
  float body = length((p - vec2(-0.02,-0.05)) * vec2(0.42,1.0)) - 0.19;
  body = min(body, quill(p, vec2(0.16,-0.03), vec2(0.43,0.12), 0.17, 0.155));
  float beak = quill(p, vec2(0.5,0.11), vec2(0.76,0.07), 0.085, 0.008);
  float tail = quill(p, vec2(-0.30,-0.06), vec2(-0.85,-0.04), 0.075, 0.025);
  tail = min(tail, quill(p, vec2(-0.32,-0.07), vec2(-0.80,-0.30), 0.096, 0.024));
  float front = wing(p, p_beat);
  float d = min(min(front, back), min(body, min(tail, beak)));
  vec3 plumage = mix(c1, c0, fillw(body, 0.16));
  plumage = mix(plumage, c2, fillw(min(front,beak), 0.13));
  plumage = mix(plumage, c1, fillw(length(p - vec2(0.465,0.15)) - 0.047, 0.05));
  return vec4(inked(plumage, d * 1.4), fillw(d,0.13));
}`,
});
