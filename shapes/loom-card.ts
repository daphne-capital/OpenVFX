import { defineShape } from '../core/define.ts';

/** A foiled playing card. The cut travels down the face as its thread is drawn out. */
export const loomCard = defineShape({
  name: 'loom-card',
  about: 'A framed diamond card unravelling along a luminous scalloped edge.',
  params: { cut: 1.15, foil: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  vec2 q = a - vec2(0.51, 0.79);
  float paper = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.105;
  float rip = uv.y - p_cut + 0.21 * a.x + 0.047 * sin(21.0 * uv.x + 6.0 * p_cut);
  float edge = max(paper, rip);
  float frame = stroke(paper + 0.115, 0.047);
  float gem = a.x + 0.68 * a.y;
  float corner = abs(a.x - 0.355) + 0.75 * abs(a.y - 0.605);
  float pips = max(fillw(gem - 0.235, 0.22), fillw(corner - 0.088, 0.1));
  float facets = stroke(gem - 0.328, 0.03);
  vec3 face = mix(c0, c1, 0.14 + 0.18 * (uv.y + 0.9));
  face = mix(face, c1, max(frame, facets));
  face = mix(face, c2, max(pips, fillw(-paper - 0.065, 0.1)));
  float sheen = halo(abs(uv.x - 0.45 * uv.y - p_foil), 0.17);
  face = mix(face, c2, max(sheen * 0.43, fillw(-rip - 0.096, 0.1)));
  return vec4(inked(face, edge), fillw(edge, 0.45));
}`,
});
