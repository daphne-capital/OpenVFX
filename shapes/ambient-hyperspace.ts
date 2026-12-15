// Shapes for ambient.hyperspace: a flat net of eight squares that folds shut on its hinges, the cube-inside-a-cube
// they close into, the lit room inside it and a faint lattice the net hangs on. All three are drawn in the same unit:
// one cell of the net is 0.32 of the quad's half-size.
import { defineShape } from '../core/define.ts';

/** Helpers shared by the shapes below: a box, a segment, a convex four-sided polygon and a plate turned about its hinge. */
const COMMON = `const float CELL = 0.32;
float boxD(vec2 p, vec2 h) { vec2 q = abs(p) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float segD(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0));
}
float edgeD(vec2 p, vec2 a, vec2 b, float s) {
  vec2 e = b - a;
  return s * dot(p - a, vec2(e.y, -e.x)) / max(length(e), 0.0001);
}
float quadD(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d) {
  float s = ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) >= 0.0 ? 1.0 : -1.0;
  return max(max(edgeD(p, a, b, s), edgeD(p, b, c, s)), max(edgeD(p, c, d, s), edgeD(p, d, a, s)));
}
`;

/**
 * Eight squares laid out as a cross, a column of four with an arm of two on each side of the second one. The base
 * square stays put and the other seven each fold up about the edge they share with the one before. f0..f6 are the
 * folds of the top, the lower, the left, the right, the bottom, the far left and the far right square, each 0 (flat)
 * to 1 (turned a quarter), going on to 1.35 while its hinge clicks. A folded square is drawn as a plate lifted toward
 * the viewer along `tilt`; a plate hung on another one turns with it.
 */
export const foldNet = defineShape({
  name: 'fold-net',
  about: 'A paper net of eight squares in a cross; seven of them fold up about their hinges by f0..f6, each hinge flashing as it clicks.',
  params: { f0: 0, f1: 0, f2: 0, f3: 0, f4: 0, f5: 0, f6: 0, shade: 1, line: 0.012, tilt: 1 },
  glsl: `${COMMON}
vec2 turned(vec2 n, float a, vec2 lv) { return n * cos(a) + lv * sin(a); }
vec4 over(vec4 acc, vec4 s) {
  float a = s.a + acc.a * (1.0 - s.a);
  return vec4((acc.rgb * acc.a * (1.0 - s.a) + s.rgb * s.a) / max(a, 0.0001), a);
}
// One plate hinged at h, laid out along n, turned a (radians, 0 flat) about the hinge. f < 0 draws no hinge crease.
vec4 plate(vec2 q, vec2 h, vec2 n, float a, float f, vec2 lv, float tone) {
  float c = CELL;
  vec2 t = vec2(-n.y, n.x);
  vec2 dir = turned(n, a, lv);
  vec2 tip = h + dir * c;
  float g = 0.012;
  vec2 hh = t * (0.5 * c - g);
  vec2 n0 = h + dir * g;
  vec2 n1 = tip - dir * g;
  float d = quadD(q, n0 - hh, n0 + hh, n1 + hh, n1 - hh);
  float fold = clamp(a / 1.5708, 0.0, 1.0);
  vec3 col = mix(mix(c0, c2, 0.7 * tone), c1, clamp(p_shade * fold, 0.0, 1.0));
  // The square is a cube seen face on: an inset square, found in the plate's own coordinates.
  vec2 vx = dir * c;
  vec2 vy = t * c;
  float det = vx.x * vy.y - vx.y * vy.x;
  float inset = 0.0;
  if (abs(det) > 0.0004) {
    vec2 r = q - h;
    vec2 l = vec2((r.x * vy.y - r.y * vy.x) / det, (vx.x * r.y - vx.y * r.x) / det);
    inset = stroke(boxD(vec2(l.x - 0.5, l.y), vec2(0.24)) * c, p_line * 0.45);
  }
  col = mix(col, c2, inset * 0.85);
  float cov = fill(d);
  float bloom = EDGE * 0.3 * halo(max(d, 0.0), 0.07);
  col = inked(col, d);
  float a0 = max(cov, bloom);
  float ca = 0.0;
  if (f >= 0.0) {
    float click = smoothstep(0.8, 1.0, f) * (1.0 - smoothstep(1.0, 1.35, f));
    ca = stroke(segD(q, h - t * 0.5 * c, h + t * 0.5 * c), p_line * (0.5 + 1.6 * click));
  }
  float al = ca + a0 * (1.0 - ca);
  return vec4((c2 * ca + col * a0 * (1.0 - ca)) / max(al, 0.0001), al);
}
float angleOf(float f) { float e = clamp(f, 0.0, 1.0); return e * e * (3.0 - 2.0 * e) * 1.5708; }
vec4 shape(vec2 uv) {
  float c = CELL;
  vec2 lv = vec2(0.42, 0.8) * p_tilt;
  float aA = angleOf(p_f0), aB = angleOf(p_f1), aD = angleOf(p_f2), aE = angleOf(p_f3);
  float aC = aB + angleOf(p_f4), aF = aD + angleOf(p_f5), aG = aE + angleOf(p_f6);
  vec2 up = vec2(0.0, 1.0), dn = vec2(0.0, -1.0), lt = vec2(-1.0, 0.0), rt = vec2(1.0, 0.0);
  vec2 hB = vec2(0.0, 0.0);
  vec2 hD = vec2(-0.5, 0.5) * c, hE = vec2(0.5, 0.5) * c;
  vec2 hC = hB + turned(dn, aB, lv) * c;
  vec2 hF = hD + turned(lt, aD, lv) * c;
  vec2 hG = hE + turned(rt, aE, lv) * c;
  vec4 acc = vec4(0.0);
  acc = over(acc, plate(uv, vec2(0.0, 0.0), up, 0.0, -1.0, lv, 0.0));
  acc = over(acc, plate(uv, vec2(0.0, 1.0) * c, up, aA, p_f0, lv, 1.0));
  acc = over(acc, plate(uv, hB, dn, aB, p_f1, lv, 0.0));
  acc = over(acc, plate(uv, hD, lt, aD, p_f2, lv, 0.0));
  acc = over(acc, plate(uv, hE, rt, aE, p_f3, lv, 0.0));
  acc = over(acc, plate(uv, hC, dn, aC, p_f4, lv, 1.0));
  acc = over(acc, plate(uv, hF, lt, aF, p_f5, lv, 1.0));
  acc = over(acc, plate(uv, hG, rt, aG, p_f6, lv, 1.0));
  return acc;
}`,
});

/**
 * What the net closes into: a cube inside a cube. The outer square, an inner one turned by `twist`, a line from each
 * outer corner to its inner corner and the four faces between them. The inner square is left open for the room.
 */
export const hyperCube = defineShape({
  name: 'hyper-cube',
  about: 'A square inside a square joined at the corners, the four faces between them shaded; the inner square is left open.',
  params: { inner: 0.42, twist: 0.2, shade: 1, line: 0.012 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float R = 0.5;
  float r = R * p_inner;
  vec2 qi = rot2(p_twist) * uv;
  mat2 back = rot2(-p_twist);
  float dO = boxD(uv, vec2(R));
  float dI = boxD(qi, vec2(r));
  float ring = max(dO, -dI);
  float ln = min(abs(dO), abs(dI));
  for (int k = 0; k < 4; k++) {
    vec2 sg = vec2(k < 2 ? -1.0 : 1.0, (k == 0 || k == 2) ? -1.0 : 1.0);
    ln = min(ln, segD(uv, sg * R, back * (sg * r)));
  }
  float sh = clamp(p_shade, 0.0, 1.0);
  vec3 face = c0;
  if (abs(uv.x) > abs(uv.y)) face = mix(c0, c1, sh);
  else if (uv.y < 0.0) face = mix(c0, c1, 0.5 * sh);
  float cov = fill(ring);
  float bloom = EDGE * 0.35 * halo(max(ring, 0.0), 0.12);
  vec3 col = inked(face, ring);
  float la = stroke(ln, p_line * 0.5);
  float a0 = max(cov, bloom);
  float al = la + a0 * (1.0 - la);
  return vec4((c2 * la + col * a0 * (1.0 - la)) / max(al, 0.0001), al);
}`,
});

/**
 * The room inside the cube, lit. It opens from the middle by `open` (0 shut, 1 full), as a square with a smaller far
 * wall and the four corners drawn in to it, hot at the far wall and deeper toward the rim.
 */
export const innerRoom = defineShape({
  name: 'inner-room',
  about: 'A lit square room seen from its doorway: a far wall, four edges drawn in to it, hot at the back and deeper toward the rim.',
  params: { open: 1, inner: 0.42, twist: 0.2, far: 0.42, glow: 1, line: 0.012 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float r = 0.5 * p_inner * clamp(p_open, 0.0, 1.0);
  vec2 qi = rot2(p_twist) * uv;
  float dI = boxD(qi, vec2(r));
  float dW = boxD(qi, vec2(r * p_far));
  float ln = abs(dW);
  for (int k = 0; k < 4; k++) {
    vec2 sg = vec2(k < 2 ? -1.0 : 1.0, (k == 0 || k == 2) ? -1.0 : 1.0);
    ln = min(ln, segD(qi, sg * r, sg * r * p_far));
  }
  float depth = clamp((max(abs(qi.x), abs(qi.y)) / max(r, 0.0001) - p_far) / max(1.0 - p_far, 0.0001), 0.0, 1.0);
  vec3 col = mix(c0, c1, depth * 0.8);
  col = mix(col, c2, stroke(ln, p_line * 0.4) * 0.85);
  col = inked(col, dI);
  float cov = fill(dI);
  float bloom = EDGE * 0.55 * min(p_glow, 1.5) * halo(max(dI, 0.0), 0.2) * step(0.001, r);
  float al = max(cov, bloom);
  return vec4(mix(c0, col, cov / max(al, 0.0001)), al);
}`,
});

/** A faint lattice of small crosses at the corners of the net's cells, the paper the net hangs on. */
export const netGrid = defineShape({
  name: 'net-grid',
  about: 'Small crosses at every corner of a five by four grid of cells; `on` grows them from nothing.',
  params: { on: 1, width: 0.012 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 w = uv / CELL + vec2(2.5, 2.0);
  vec2 k = floor(w + 0.5);
  if (k.x < 0.0 || k.x > 5.0 || k.y < 0.0 || k.y > 4.0) return vec4(0.0);
  vec2 l = abs(w - k) * CELL;
  float arm = 0.05 * p_on;
  float th = max(p_width * 0.5, 0.0005);
  float d = min(max(l.x - arm, l.y - th), max(l.y - arm, l.x - th));
  if (PIXEL > 0.0) d = max(l.x, l.y) - 0.5 * PIXEL * p_on;
  return vec4(c0, fill(d) * step(0.001, p_on));
}`,
});
