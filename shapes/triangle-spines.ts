import { defineShape } from '../core/define.ts';

export const triangleCarapace = defineShape({
  name: 'triangle-carapace',
  about: 'A triangular shell cut across the corners, with three bevelled plates around a hollow centre.',
  params: { opening: 0.46, gleam: -1.5 },
  glsl: `vec4 shape(vec2 uv) {
  // Distances along the three corner axes. The nearest edge and the nearest cut
  // are given by opposite ends of this same set of projections.
  vec2 side = vec2(0.8660254 * uv.x, -0.5 * uv.y);
  float left = side.y - side.x;
  float right = side.y + side.x;
  float peak = max(uv.y, max(left, right));
  float edge = -min(uv.y, min(left, right));
  float outside = max(edge - 0.48, peak - 0.74);
  float inside = 0.48 * p_opening - edge;
  float d = max(outside, inside);
  float seam = abs(edge - 0.5 * peak) * 1.1547;
  vec3 plate = mix(c1, c0, smoothstep(0.02, 0.17, seam));
  plate = mix(plate, c2, fillw(-outside - 0.058, 0.18));
  plate = mix(plate, c1, fillw(-inside - 0.065, 0.18));
  plate = mix(plate, c2, fillw(-inside - 0.024, 0.08));
  float shine = max(0.0, 1.0 - abs(uv.x - uv.y * 0.4 - p_gleam) * 6.0);
  plate = mix(plate, c2, shine * shine);
  return vec4(inked(plate, 2.5 * d), fillw(d, 0.28));
}`,
});

export const tripleQuill = defineShape({
  name: 'triple-quill',
  about: 'Three tapered spines with a keel and broad shoulders fitted into the corners of a triangle.',
  params: { root: 0.4, breadth: 0.12, growth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // Fold the other two corners into the upright one without mirroring the ridge.
  vec2 q = uv;
  if (uv.y < abs(uv.x) * 0.57735027) {
    float s = sign(uv.x);
    q = vec2(-0.5 * uv.x - s * 0.8660254 * uv.y, s * 0.8660254 * uv.x - 0.5 * uv.y);
  }
  float h = q.y - p_root;
  float len = max(0.001, (0.94 - p_root) * p_growth);
  float span = p_breadth * min(1.0, p_growth * 3.0);
  float w = span * (1.0 - h / len);
  float heel = 0.51 * abs(q.x) - 0.16 * span - h;
  float d = max(abs(q.x) - w, max(heel, max(h - len, -h)));
  vec3 facet = mix(c1, c0, smoothstep(-0.007, 0.007, q.x + w * 0.18));
  facet = mix(facet, c1, fillw(-heel - 0.16 * span, 0.08));
  facet = mix(facet, c2, fillw(abs(q.x + w * 0.18) - w * 0.15, 0.07));
  facet = mix(facet, c2, smoothstep(0.65, 0.98, h / len));
  return vec4(inked(facet, d * 4.0), fillw(d, 0.14));
}`,
});
