// Shapes for ambient.office: a stack of paper on a desk that tips, slides apart and collapses, and the tray it stands in.
// Both draw in the quad's own units (y up, the desk line at y = 0), by reading the quad's place from `cx` and `cy`, so the
// effect can talk in units instead of fractions of the quad.
import { defineShape } from '../core/define.ts';

/**
 * A stack of paper in eight bands, bottom to top. c1 is the plain paper, c0 the tinted memo paper and c2 the sticky-note colour: the bands run plain, memo, note, and the top band carries a note. `slide` moves the bands off to +x, the top ones first and furthest; `collapse` flattens what is left;
 * `gone` shrinks all of it away; `lean` tips the whole stack about its base.
 */
export const paperStack = defineShape({
  name: 'paper-stack',
  about:
    'A tipping stack of paper in eight bands standing on y = 0: c0 tinted paper, c1 plain paper, c2 a sticky note on top. ' +
    'cx, cy: where the quad\'s centre is, in units from the stack\'s foot.',
  params: { cx: 0, cy: 0, h: 1.4, w: 0.9, lean: 0, slide: 0, collapse: 0, gone: 0, reach: 2, drop: 0.25, turn: 0.6 },
  glsl: `
vec2 stackRot(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
float stackBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 q = stackRot(uv * SIZE + vec2(p_cx, p_cy), p_lean);
  float k = 1.0 / SIZE.y;
  float keep = 1.0 - p_gone;
  float hb = p_h / 8.0 * (1.0 - 0.8 * p_collapse) * keep;
  vec3 rgb = c1;
  float a = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float tk = (fi + 0.5) / 8.0;
    float start = (1.0 - tk) * 0.45;
    float go = smoothstep(start, start + 0.5, p_slide);
    float dx = go * p_reach * (0.2 + 0.8 * tk);
    float dy = -go * go * p_drop * (0.3 + 0.7 * tk);
    vec2 pc = q - vec2(dx, (fi + 0.5) * hb + dy);
    float side = mod(fi, 2.0) < 0.5 ? 1.0 : -0.7;
    pc = stackRot(pc, -go * p_turn * (tk - 0.2) * side);
    vec2 hbox = vec2(0.5 * p_w * (1.0 + 0.4 * p_collapse * (1.0 - tk)) * keep, 0.5 * hb);
    float d = stackBox(pc, hbox) * k;
    float cover = fillw(d, 0.12);
    float tri = mod(fi, 3.0);
    vec3 col = tri < 0.5 ? c1 : (tri < 1.5 ? c0 : c2);
    if (i == 7) {
      float ds = stackBox(pc - vec2(-0.26 * p_w, 0.0), vec2(0.17 * p_w, hbox.y * 0.8)) * k;
      col = mix(col, c2, step(ds, 0.0) * step(d, 0.0));
    }
    if (cover > 0.4) rgb = inked(col, d);
    a = max(a, cover);
  }
  return vec4(rgb, a);
}`,
});

/** A flat wooden tray the stack stands in: c0 the wood, c1 its lit lip. Half-size is the quad's; the lip runs along the top. */
export const deskTray = defineShape({
  name: 'desk-tray',
  about: 'A shallow tray seen from the side: c0 wood, c1 the lit lip along its top edge. It fills most of the quad.',
  params: { lip: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 b = vec2(0.8, 0.7);
  vec2 d2 = abs(uv) - b + 0.06;
  float d = length(max(d2, 0.0)) + min(max(d2.x, d2.y), 0.0) - 0.06;
  float top = smoothstep(1.0 - p_lip * 2.0, 1.0 - p_lip, uv.y * 0.5 + 0.5);
  vec3 rgb = mix(c0, c1, top * 0.8);
  return vec4(inked(rgb, d), fill(d));
}`,
});
