import { defineShape } from '../core/define.ts';

// The triangles share a crease; the small disk straddles the tip of the folded flap.
export const foldedMail = defineShape({
  name: 'folded-mail',
  about: 'A sealed envelope with overlapping paper folds and a bowed leading edge.',
  params: { bow: 0, seal: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 sheet = uv * 1.24;
  vec2 q = vec2(sheet.x, sheet.y - p_bow * (0.8 - sheet.x * sheet.x));
  vec2 box = abs(q) - vec2(0.868, 0.505);
  float d = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.032;
  float x = abs(q.x);
  float flap = 0.78 * x - 0.16 - q.y;
  float pocket = 0.08 - 0.69 * x - q.y;
  vec3 side = mix(c0, c1, 0.34 + q.x * 0.22);
  vec3 paper = mix(side, c0, fillw(-pocket, 0.12));
  paper = mix(paper, c1 * 0.38, stroke(pocket, 0.044));
  paper = mix(paper, mix(c0, c2, 0.76), fillw(flap, 0.14));
  paper = mix(paper, c1 * 0.26, stroke(flap, 0.072));
  float wax = length(q + vec2(0.0, 0.119)) - p_seal;
  paper = mix(paper, c1 * 0.32, fillw(wax - 0.028, 0.09));
  paper = mix(paper, c1, fillw(wax, 0.09));
  paper = mix(paper, c2, fillw(length(q + vec2(0.032, 0.08)) - p_seal * 0.38, 0.05));
  return vec4(inked(paper, d), fillw(d, 0.28));
}`,
});
