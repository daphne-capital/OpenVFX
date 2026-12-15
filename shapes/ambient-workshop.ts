// Shapes for the workshop: a tipping drawer and a toothed gear. Colour only through c0, c1 and c2.
import { defineShape } from '../core/define.ts';

/** A drawer seen from the side, open on its right: body c0, the dark inside c2, a handle of c1. */
export const workshopDrawer = defineShape({
  name: 'workshop-drawer',
  about: 'A drawer from the side, open at the top right: wooden body c0, dark inside c2, a handle c1 on its right face.',
  params: { depth: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float rad = 0.12 * SIZE.y;
  vec2 b = abs(q) - (SIZE * 0.94 - vec2(rad));
  float du = (length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - rad) / max(SIZE.y, 0.001);
  // The hollow: a box cut into the top, open toward the right.
  vec2 hc = vec2(0.12, 0.94 - p_depth * 0.5);
  vec2 hb = abs(uv - hc) - vec2(0.9, p_depth * 0.5);
  float dh = (length(max(hb, 0.0)) + min(max(hb.x, hb.y), 0.0));
  float hole = fillw(dh, 0.3) * step(uv.y, 0.95);
  vec3 col = mix(c0, c2, hole * 0.9);
  // A handle: a short bar standing off the front face.
  vec2 hq = vec2(uv.x - 0.9, uv.y + 0.28);
  vec2 hd = abs(hq) - vec2(0.07, 0.22);
  float handle = fillw(length(max(hd, 0.0)) + min(max(hd.x, hd.y), 0.0) - 0.04, 0.08);
  col = mix(col, c1, handle);
  return vec4(inked(col, du), max(fill(du), 0.0));
}`,
});

/** A gear: a toothed wheel with a hole and an axle. */
export const workshopGear = defineShape({
  name: 'workshop-gear',
  about: 'A gear: body c0, a darker inner ring c2, an axle c1. teeth is how many; turn it with the layer rot.',
  params: { teeth: 10, hole: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float wave = smoothstep(-0.25, 0.25, sin(ang * p_teeth));
  float edge = 0.7 + 0.2 * wave;
  float d = max(r - edge, p_hole - r);
  float inner = fillw(abs(r - 0.5) - 0.07, 0.1);
  vec3 col = mix(c0, c2, inner * 0.8);
  float axle = fillw(r - p_hole * 0.55, 0.1);
  col = mix(col, c1, axle);
  float a = max(fill(d), axle);
  return vec4(inked(col, d), a);
}`,
});
