// Shapes for the cabinet and drawer effects. Each draws every drawer of the cabinet in one quad, so a cabinet of six
// drawers is a handful of draw items, not dozens.
import { defineShape } from '../core/define.ts';

/**
 * A rounded slab, lit from above: c0 is its body and c1 the lit top edge. It keeps a margin of a tenth inside its quad
 * (ask for a quad 1 / 0.88 times the slab you want), so its edge never touches the quad's border.
 */
export const slab = defineShape({
  name: 'light-enlightenment-slab',
  about: 'A rounded slab of c0 lit from above with c1, drawn 0.88 of the quad: a cabinet body.',
  params: { round: 0.35, lit: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 hs = SIZE * 0.88;
  float rr = p_round * min(hs.x, hs.y);
  vec2 q = abs(uv * SIZE) - (hs - vec2(rr));
  float d = (length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - rr) / sqrt(hs.x * hs.y);
  vec3 col = mix(c0, c1, p_lit * clamp(0.5 + 0.5 * uv.y, 0.0, 1.0));
  return vec4(inked(col, d), fill(d));
}`,
});

// Shared by the three drawer shapes. The cabinet is centred on the effect; `cx` is where the quad's middle sits, so a
// quad can reach out to the drawers' slide. Drawer i slides while `prog` runs from i to i + 0.65 and its label glints
// while it runs from i + 0.65 to i + 1, so the next drawer begins as the glint ends.
const COMMON = `
float boxd(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - (b - vec2(r));
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}
float slideOf(float prog, float i) {
  float s = clamp((prog - i) / 0.65, 0.0, 1.0);
  return 1.0 - pow(1.0 - s, 3.0);
}
float rowY(float i) { return ((p_n - 1.0) * 0.5 - i) * p_pitch; }
`;
const PARAMS = { n: 4, hw: 1.1, hh: 0.27, pitch: 0.64, shift: 0.8, prog: 0, k: 1, cx: 0, round: 0.3, lit: 0.5, glint: 1 };

/** The drawer fronts: each sits still until its turn, then slides out `shift` units. */
export const drawerFronts = defineShape({
  name: 'drawer-fronts',
  about: 'Every drawer front of a cabinet: p_prog counts drawers opened (0 to n), each sliding out p_shift units.',
  params: PARAMS,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE + vec2(p_cx, 0.0);
  float best = 1000.0;
  float ly = 0.0;
  vec2 b = vec2(p_hw, p_hh) * p_k;
  float r = p_round * min(b.x, b.y);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_n);
    float y = rowY(fi);
    float d = boxd(P - vec2(slideOf(p_prog, fi) * p_shift, y), b, r) + (1.0 - on) * 1000.0;
    if (d < best) { best = d; ly = (P.y - y) / max(b.y, 0.001); }
  }
  float dn = best / sqrt(p_hw * p_hh);
  vec3 col = mix(c0, c1, p_lit * clamp(0.5 + 0.5 * ly, 0.0, 1.0));
  return vec4(inked(col, dn), fill(dn));
}`,
});

/** The velvet trays in the slots, there once a drawer has begun to slide away. */
export const drawerTrays = defineShape({
  name: 'drawer-trays',
  about: 'The tray under every drawer front, appearing as its drawer begins to slide; lit from above.',
  params: PARAMS,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE + vec2(p_cx, 0.0);
  float best = 1000.0;
  float ly = 0.0;
  vec2 b = vec2(p_hw * 0.97, p_hh * 0.92) * p_k;
  float r = p_round * min(b.x, b.y);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_n) * step(0.0001, slideOf(p_prog, fi));
    float y = rowY(fi);
    float d = boxd(P - vec2(0.0, y), b, r) + (1.0 - on) * 1000.0;
    if (d < best) { best = d; ly = (P.y - y) / max(b.y, 0.001); }
  }
  float dn = best / sqrt(p_hw * p_hh);
  vec3 col = mix(c0, c1, p_lit * clamp(0.5 + 0.5 * ly, 0.0, 1.0));
  return vec4(inked(col, dn), fill(dn));
}`,
});

/** The brass labels at the left of each slot, each with a four-point glint as its drawer finishes. */
export const drawerLabels = defineShape({
  name: 'drawer-labels',
  about: 'A small brass label in every slot once its drawer is out; a four-point glint (c2) opens on it and closes before the next drawer.',
  params: PARAMS,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE + vec2(p_cx, 0.0);
  float best = 1000.0;
  float star = 1000.0;
  float ly = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float g = clamp((p_prog - fi - 0.65) / 0.35, 0.0, 1.0);
    float on = step(fi + 0.5, p_n) * step(0.0001, g);
    float y = rowY(fi);
    vec2 c = vec2(-p_hw * 0.62, y);
    vec2 b = vec2(p_hw * 0.26, p_hh * 0.3) * p_k * min(1.0, g * 4.0);
    float d = boxd(P - c, b, 0.25 * min(b.x, b.y)) + (1.0 - on) * 1000.0;
    if (d < best) { best = d; ly = (P.y - y) / max(b.y, 0.001); }
    float R = p_glint * sin(3.14159265 * g) * p_k * 0.5;
    vec2 q = abs(P - c);
    star = min(star, (sqrt(q.x) + sqrt(q.y) - sqrt(max(R, 0.0001))) * sqrt(max(R, 0.0001)) + (1.0 - on) * 1000.0);
  }
  float dn = best / sqrt(p_hw * p_hh);
  float ds = (p_glint > 0.0 && star < 900.0) ? star / sqrt(p_hw * p_hh) : 1000.0;
  vec3 col = mix(c0, c1, p_lit * clamp(0.5 + 0.5 * ly, 0.0, 1.0));
  float a = fill(dn);
  float sa = fill(ds);
  return vec4(mix(inked(col, dn), c2, sa), max(a, sa));
}`,
});
