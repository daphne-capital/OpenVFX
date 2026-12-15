// Shapes for a hidden bookcase door: the swinging case, the lit doorway behind it and the wedge of light it spills
// across the floor. The three share one door: the case is 0.92 wide and 1.6 high in the shape's own units, the
// doorway is the opening it hides, and the wedge is drawn from above, on the floor, from the same two numbers.
import { defineShape } from '../core/define.ts';

const OVER = `// Straight-alpha "top over under".
vec4 caseOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}`;

/**
 * A bookcase hung on a vertical hinge at its left edge, seen from the front, as it swings toward the viewer. Its
 * width shortens with the cosine of the angle and its free edge grows a little taller as it comes near, so the shelves
 * and the books on them are foreshortened with it. `seam` lights the outline of the closed case, as the light that
 * leaks round a door that is about to open.
 */
export const bookcase = defineShape({
  name: 'energy-roaring-twenties-bookcase',
  about: 'A bookcase swinging open on a hinge at its left edge, with shelves, books and an edge of light.',
  params: {
    /** Swing angle in radians: 0 is closed (flat to the wall), 1.25 nearly open. */
    angle: 0,
    /** Rows of shelves, a whole number. */
    shelves: 4,
    /** Light leaking round the outline of the case, 0 to 1. */
    seam: 0,
  },
  glsl: `${OVER}
vec4 shape(vec2 uv) {
  float hw = 0.46;
  float hh = 0.8;
  float ca = cos(p_angle);
  float sa = sin(p_angle);
  float wid = 2.0 * hw * ca;
  float xf = -hw + wid;
  // s runs from the hinge (0) to the free edge (1); the free edge comes toward the viewer, so it is taller.
  float s = clamp((uv.x + hw) / max(wid, 0.05), 0.0, 1.0);
  float hf = 1.0 + 0.2 * sa * s;
  float dx = max(-(uv.x + hw), uv.x - xf);
  float dy = abs(uv.y) - hh * hf;
  float dPanel = max(dx, dy * 0.95);

  // The thickness of the case, seen at its free edge once it has turned.
  float thick = 0.07 * sa;
  float dSide = max(max(xf - uv.x, uv.x - xf - thick), (abs(uv.y) - hh * (1.0 + 0.2 * sa)) * 0.95);
  float d = min(dPanel, dSide);

  // The face, in the case's own coordinates.
  float ly = uv.y / hf;
  float wx = s * 2.0 * hw;
  float fb = 0.07;
  float n = max(floor(p_shelves + 0.5), 1.0);
  float ch = (2.0 * (hh - fb)) / n;
  float ty = (ly + hh - fb) / ch;
  float idx = floor(ty);
  float fy = fract(ty) * ch;
  float board = min(fy, ch - fy);
  bool inner = abs(ly) < hh - fb && wx > fb && wx < 2.0 * hw - fb;

  vec3 wood = c0;
  vec3 back = c0 * 0.5;
  vec3 col = mix(back, wood, inner ? step(board, 0.02) : 1.0);
  if (inner && board >= 0.02) {
    float bi = floor(wx / 0.05);
    float seed = idx * 7.0 + floor(PLAY * 40.0);
    float h1 = hash21(vec2(bi, seed));
    float h2 = hash21(vec2(bi + 13.0, seed));
    float h3 = hash21(vec2(bi + 29.0, seed));
    float top = 0.02 + (ch - 0.04) * (0.5 + 0.45 * h1);
    float has = step(h2, 0.9);
    float onBook = has * step(fy, top);
    vec3 spine = h3 < 0.4 ? c2 : (h3 < 0.7 ? mix(c2, c0, 0.55) : mix(c2, c1, 0.4));
    float gap = smoothstep(0.0, 0.12, fract(wx / 0.05));
    float gilt = step(abs(fy - top * 0.5), 0.012) * has;
    vec3 bookCol = mix(spine * (0.7 + 0.3 * gap), mix(spine, c1, 0.7), gilt);
    col = mix(col, bookCol, onBook);
  }
  // The free edge's thickness is a shaded strip.
  if (dSide < dPanel && uv.x > xf) col = c0 * 0.4;

  vec4 res = vec4(inked(col, d), fill(d));
  // Light leaking round the outline: a line along the edge and a halo outside it.
  float seamA = p_seam * max(stroke(d + 0.012, 0.014), EDGE * 0.9 * halo(max(d, 0.0), 0.08) * smoothstep(-0.02, 0.0, d));
  res = caseOver(vec4(mix(c1, vec3(1.0), 0.25), clamp(seamA, 0.0, 1.0)), res);
  return res;
}`,
});

/** The opening the case hides: a lit room, brightest in the middle, with a few small lights in it. */
export const doorway = defineShape({
  name: 'energy-roaring-twenties-doorway',
  about: 'The warm lit opening of a hidden door, with a few lamps in the room beyond.',
  params: { lamps: 1 },
  glsl: `${OVER}
vec4 shape(vec2 uv) {
  float hw = 0.46;
  float hh = 0.8;
  float d = max(abs(uv.x) - hw, abs(uv.y) - hh);
  vec2 q = vec2(uv.x / hw, (uv.y + 0.2) / hh);
  float heat = clamp(1.0 - length(q * vec2(0.9, 0.7)), 0.0, 1.0);
  vec3 col = mix(c0, c1, heat * heat);
  // A floor line and a few lamps in the room, so the opening reads as a room and not a lit board.
  vec2 g = vec2(uv.x + hw, uv.y + hh) / vec2(0.23, 0.27);
  vec2 cell = floor(g);
  vec2 f = fract(g) - 0.5;
  float on = step(0.72, hash21(cell + floor(PLAY * 30.0))) * step(-0.2, uv.y) * p_lamps;
  float dLamp = (length(f) - 0.16) * 0.26;
  vec4 res = vec4(inked(col, d), fill(d));
  float lampA = fillw(dLamp, 0.1) * on;
  res = caseOver(vec4(mix(c1, vec3(1.0), 0.5), lampA * res.a), res);
  return res;
}`,
});

/**
 * The light that spills through the gap of a half-open door, seen from above on the floor. The door is the hinge,
 * the free edge and the jamb: the light lies between the line of the open case and a ray from the jamb, and thins
 * out with distance from the gap. Coordinates are in units from the middle of the quad: `ox` and `oy` are where the
 * base of the doorway is, `hw` its half-width, `qx` and `qy` the half-size of the quad, `reach` how far the light goes.
 */
export const lightWedge = defineShape({
  name: 'energy-roaring-twenties-light-wedge',
  about: 'A wedge of light spilling across the floor from the gap of a door that is open by an angle.',
  params: { angle: 0, fan: 0.85, reach: 3, hw: 0.9, ox: 0, oy: 0, qx: 2.5, qy: 1.6, planks: 1 },
  glsl: `${OVER}
float wedgeCross(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
vec4 shape(vec2 uv) {
  vec2 w = uv * vec2(p_qx, p_qy);
  vec2 o = vec2(p_ox, p_oy);
  float a = p_angle;
  vec2 hinge = o + vec2(-p_hw, 0.0);
  vec2 dl = vec2(cos(a), -sin(a));
  vec2 free = hinge + 2.0 * p_hw * dl;
  vec2 jamb = o + vec2(p_hw, 0.0);
  float b = a * (1.0 - p_fan);
  vec2 dr = vec2(cos(b), -sin(b));
  float i1 = wedgeCross(dl, w - free);
  float i2 = -wedgeCross(dr, w - jamb);
  float i3 = o.y - w.y;
  float inside = min(min(i1, i2), i3);
  vec2 mid = o;
  float r = length(w - mid);
  float d = max(-inside, r - p_reach) / p_qy;
  float fall = clamp(1.0 - r / p_reach, 0.0, 1.0);
  // Light leaves the gap bright and thins to the far end; flat themes get two solid bands instead.
  float soft = smoothstep(0.15, 0.45, EDGE);
  float edgeSoft = smoothstep(0.0, 0.09, -d * p_qy) * (1.0 - smoothstep(0.55, 1.0, r / p_reach));
  float cover = mix(fill(d), edgeSoft, soft);
  float planks = 1.0 - p_planks * 0.08 * smoothstep(0.35, 0.5, abs(fract((w.x - mid.x) * 1.4 + (w.y - mid.y) * 0.0) - 0.5));
  float alpha = cover * mix(1.0, (0.18 + 0.82 * fall * fall) * planks, soft);
  vec3 hot = mix(c0, c1, soft * fall * fall + (1.0 - soft) * step(r, p_reach * 0.45));
  return vec4(inked(hot, d), alpha);
}`,
});
