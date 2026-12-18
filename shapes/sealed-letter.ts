import { defineShape } from '../core/define.ts';

export const sealedLetter = defineShape({
  name: 'sealed-letter',
  about: 'A folded envelope with a pointed flap, turned-in corners and a diamond stamped into its seal.',
  params: { seal: 0.17 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) - vec2(0.85, 0.53);
  float edge = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.06;
  float x = abs(uv.x);
  float flap = (uv.y + 0.13 - x * 0.78) * 0.79;
  float fold = (uv.y - 0.07 + x * 0.71) * 0.82;
  vec3 side = mix(c0, c2, 0.38 + 0.13 * uv.x);
  vec3 front = mix(side, mix(c0, c1, 0.16), fillw(fold, 0.28));
  front = mix(front, c2, stroke(fold, 0.04));
  vec3 paper = mix(front, c1, fillw(-flap, 0.32));
  paper = mix(paper, c2, stroke(flap + 0.014, 0.065));
  paper = mix(paper, c2, fillw(-edge - 0.045, 0.14));
  vec2 stamp = (uv - vec2(0.0, -0.11)) / p_seal;
  float wax = (length(stamp) - 1.0) * p_seal;
  paper = mix(paper, c2, fillw(wax, p_seal));
  paper = mix(paper, c0, fillw(wax + p_seal * 0.2, p_seal));
  float gem = (abs(stamp.x) + abs(stamp.y) - 0.48) * p_seal;
  paper = mix(paper, c1, fillw(gem, 0.08));
  return vec4(inked(paper, edge), fillw(edge, 0.32));
}`,
});
