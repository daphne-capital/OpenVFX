// A tea shoot: two young leaves and a tight bud on a short stem, cut clean at the bottom. It is drawn upright in its own
// quad (the effect moves and turns the quad), the stem's cut end at the bottom, so the shoot can travel as one shape.
import { defineShape } from '../core/define.ts';

export const teaShoot = defineShape({
  name: 'tea-shoot',
  about: 'Two leaves and a bud on a cut stem, upright: c0 the leaves, c1 the bud and the cut end, c2 the stem and the leaf veins; ang tilts the leaves out, wide fattens them, bud sizes the bud.',
  params: { ang: 0.75, wide: 1, bud: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv;
  // The stem, a short capsule from its cut end up to the leaves' node.
  float ds = length(vec2(p.x, p.y - clamp(p.y, -0.82, 0.3))) - 0.055;
  // One leaf, mirrored for the other: a lance that leaves the node and tilts out by ang.
  float node = 0.18;
  vec2 v = vec2(abs(p.x), p.y - node);
  float sa = sin(p_ang);
  float ca = cos(p_ang);
  float along = v.x * sa + v.y * ca;
  float across = v.x * ca - v.y * sa;
  float len = 0.66;
  float k = clamp(along / len, 0.0, 1.0);
  float hw = 0.2 * p_wide * pow(sin(3.14159265 * k), 0.7);
  float dl = max(abs(across) - hw, max(-along, along - len) * 0.6);
  // The bud: a tight teardrop standing between the leaves.
  vec2 bc = vec2(p.x, p.y - 0.58);
  float br = 0.085 * p_bud;
  float db = (length(bc / vec2(br, 0.25 * p_bud)) - 1.0) * br;
  float d = min(ds, min(dl, db));
  float vein = step(0.04 * len, along) * step(along, 0.8 * len) * (1.0 - smoothstep(0.012, 0.02, abs(across)));
  // The far half of each leaf is turned into shade, in the second colour.
  vec3 leaf = mix(c0, c2, max(vein * 0.8, smoothstep(0.0, 0.06, across) * 0.75));
  vec3 col = db <= min(ds, dl) ? c1 : (dl <= ds ? leaf : c2);
  // The cut end is pale: it is the part that catches the light.
  col = mix(col, c1, step(p.y, -0.72) * step(ds, dl) * step(ds, db));
  return vec4(inked(col, d), fill(d));
}`,
});
