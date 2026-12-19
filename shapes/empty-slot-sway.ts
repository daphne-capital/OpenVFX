import { defineShape } from '../core/define.ts';

/** An open socket with clipped corners, corner shoes and a recessed lip. */
export const emptySlot = defineShape({
  name: 'empty-slot-sway',
  about: 'A hollow tile frame with a chamfered rim and four bright corner fittings.',
  params: { rim: 0.21, bevel: 0.22, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float side = max(q.x, q.y);
  float cut = (q.x + q.y - 1.8 + p_bevel) * 0.7071;
  float outer = max(side - 0.9, cut);
  float rim = max(p_rim, min(0.32, PIXEL * 1.35));
  float d = max(outer, -outer - rim);
  float depth = -outer / rim;
  float facet = step(uv.y, -uv.x) * 0.28 + 0.72 * step(uv.x, uv.y);
  vec3 paint = mix(c1, c0, 0.25 + 0.75 * facet);
  paint = mix(paint, c1, smoothstep(0.64, 0.78, depth));
  float shoe = step(0.48, min(q.x, q.y));
  paint = mix(paint, c2, shoe * step(depth, 0.72));
  float sheen = 1.0 - smoothstep(0.02, 0.22, abs(uv.x + uv.y * 0.38 - p_glint));
  paint = mix(paint, c2, 0.65 * sheen * step(depth, 0.52));
  return vec4(inked(paint, d * 1.5), fillw(d, rim));
}`,
});
