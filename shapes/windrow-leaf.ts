import { defineShape } from '../core/define.ts';

/** A curling blade with a short stalk, a raised midrib and three pairs of shallow lobes. */
export const windrowLeaf = defineShape({
  name: 'windrow-leaf',
  about: 'A folded, lobed leaf turning edge-on in a gust.',
  params: { face: 1, bend: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float t = (x + 0.57) / 1.49;
  float rib = uv.y - p_bend * (x * x - 0.22);
  float arch = max(0.0, 4.0 * t * (1.0 - t));
  float lobes = 0.88 + 0.12 * cos(20.0 * t - 1.4 * abs(rib));
  float breadth = 0.58 * arch * (1.21 - 0.52 * t) * lobes * p_face;
  float blade = max(abs(rib) - breadth, max(-0.57 - x, x - 0.92));
  float stalk = max(abs(rib) - 0.044, max(-0.92 - x, x + 0.41));
  float d = min(blade, stalk);
  vec3 face = mix(c1, c0, smoothstep(-0.02, 0.02, rib));
  float vein = 1.0 - smoothstep(0.018, 0.052, abs(rib) + 0.035 * max(x, 0.0));
  return vec4(inked(mix(face, c2, vein), d), fillw(d, 0.46));
}`,
});
