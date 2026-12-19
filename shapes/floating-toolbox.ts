import { defineShape } from '../core/define.ts';

/** A closed tool case in side view: a rounded body with a lid, a carry handle and two latches. */
export const toolboxCase = defineShape({
  name: 'floating-toolbox',
  about: 'A closed tool case with a lid seam, a carry handle and two latches, in side view.',
  params: { stretch: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Squash and stretch about the handle top, so the rope stays attached there.
  vec2 q = vec2(uv.x, uv.y / (1.0 + p_stretch));
  // Rounded case body.
  vec2 b = abs(q - vec2(0.0, -0.24)) - vec2(0.80, 0.60);
  float body = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.08;
  // Lid seam across the body.
  float seam = max(abs(q.y - 0.08) - 0.022, abs(q.x) - 0.86);
  // Carry handle: a half ring above the lid.
  vec2 h = q - vec2(0.0, 0.44);
  float handle = max(abs(length(h) - 0.27) - 0.065, 0.42 - q.y);
  // Latches either side of the seam.
  vec2 l = abs(q) - vec2(0.42, 0.08);
  float latch = max(abs(l.x) - 0.085, abs(l.y) - 0.10) - 0.025;
  // Sheen strip on the left of the body.
  vec2 s = abs(q - vec2(-0.56, -0.12)) - vec2(0.055, 0.30);
  float sheen = length(max(s, 0.0)) + min(max(s.x, s.y), 0.0) - 0.03;
  // Body colour: lit from above, the lid a little darker.
  vec3 col = mix(c1, c0, smoothstep(-0.92, 0.44, q.y));
  col = mix(col, mix(c0, c1, 0.30), fillw(0.08 - q.y, 0.18));
  col = mix(col, c1 * 0.42, fillw(seam, 0.05));
  col = mix(col, mix(c0, c2, 0.55), fillw(sheen, 0.06));
  // Handle and latches in the accent colour.
  vec3 metal = mix(c1, c2, 0.55 + 0.45 * smoothstep(-0.2, 0.8, q.y));
  col = mix(col, metal, fillw(handle, 0.07));
  col = mix(col, c2, fillw(latch, 0.05));
  // One silhouette: body, handle and latches.
  float d = min(body, min(handle, latch));
  return vec4(inked(col, d), fill(d));
}`,
});
