import { defineShape } from '../core/index.ts';

// A reversed slab-serif R. The bowl has a round left end and a square join to the stem.
export const mirrorLetter = defineShape({
  name: 'mirror-letter',
  about: 'A backwards capital R with a soft double exposure and a travelling bevel highlight.',
  params: { shift: 0, rise: 0, width: 0.15, focus: 1, ghost: 0, sweep: 0, slant: 0 },
  glsl: `float slab(vec2 q, vec2 halfSize) {
  vec2 b = abs(q) - halfSize;
  return length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_shift, p_rise);
  q.x -= p_slant * q.y;
  float w = p_width * 0.5;
  float stem = slab(q - vec2(0.285, 0.0), vec2(w, 0.58));
  float foot = slab(vec2(q.x - 0.285, abs(q.y) - 0.545), vec2(1.92*w, 0.035));
  vec2 bowl = q - vec2(-0.035, 0.274);
  float loopD = abs(length(vec2(min(bowl.x, 0.0), bowl.y)) - (0.306-w)) - w;
  loopD = max(loopD, q.x - 0.285);
  vec2 leg = q - vec2(-0.026, 0.018);
  float diagonal = abs(dot(leg, vec2(0.852, -0.524))) - w;
  diagonal = max(diagonal, abs(q.y + 0.281) - 0.299);
  float heel = slab(q + vec2(0.371, 0.545), vec2(1.65*w, 0.035));
  float d = min(min(stem, foot), min(loopD, min(diagonal, heel)));
  float blur = 1.0 - p_focus;
  float line = q.y - 0.32*q.x;
  float glint = 1.0 - smoothstep(0.0, 0.125, abs(line - p_sweep));
  vec3 face = mix(c0, c1, smoothstep(-0.34, 0.46, line) * 0.72);
  face = mix(face, c2, p_focus * (0.78*glint + 0.2*smoothstep(-0.032, 0.0, d)));
  float edge = mix(d, abs(d) - 0.023, p_ghost);
  float coverage = fillw(edge, 0.18);
  if (EDGE > 0.2) {
    float haze = halo(max(edge, 0.0), 0.015 + (0.135 - 0.08*p_ghost)*blur);
    coverage = mix(coverage, haze, 0.84*blur);
  }
  return vec4(inked(face, edge*2.4), coverage);
}`,
});
