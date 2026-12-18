import { defineShape } from '../core/define.ts';

// Cut a block with six unequal planes. The two broken edges meet on a raised shelf.
export const scree = defineShape({
  name: 'vortex-scree',
  about: 'A chipped stone with a sloping crown, broad split face and a narrow bevel.',
  params: { cut: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x + 0.13 * uv.y, uv.y * 1.12);
  float top = dot(q, vec2(-0.22, 0.98)) - 0.66;
  float side = dot(q, vec2(-0.98, 0.2)) - 0.72;
  float base = dot(q, vec2(0.12, -0.99)) - 0.7;
  float d = max(max(top,side),max(base,q.x - 0.76));
  d = max(d, dot(q, vec2(0.76, 0.65)) - 0.77 + p_cut);
  d = max(d, dot(q, vec2(-0.7,-0.714)) - 0.72 - 0.5*p_cut);
  d = max(d, dot(q, vec2(0.82,-0.57)) - 0.76);
  float shelf = q.y - abs(q.x + p_cut)*0.38 - 0.13;
  float split = q.x + q.y*0.42 + p_cut;
  vec3 face = mix(c1*0.68, c0, step(0.0, split));
  face = mix(face, c2, step(0.0, shelf));
  face = mix(face, c1*0.52, step(-0.13, base));
  face = mix(face, c2, step(-0.085, side));
  return vec4(inked(face,d),fillw(d,0.32));
}`,
});
