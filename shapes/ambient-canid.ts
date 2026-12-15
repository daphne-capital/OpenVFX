// A lone wolf howling on a snowy ridge: the wolf's silhouette with a rim of moonlight, the ridge and the hills behind it,
// and the arcs of its howl spreading through the cold air.
//
// The wolf is drawn side on, facing right, in its own units: its feet at (0, 0), its back about 0.7 high and its head
// raised to about 1.3. The ridge's height is the same function in the shader and in the effect file (ridgeY there).
// Nothing reads SEED or T; the head lifts by a parameter the effect animates.
import { defineShape } from '../core/define.ts';

/**
 * The wolf. c0 the body (drawn as a dark silhouette of that colour), c1 the rim of moonlight on the edge that faces the
 * moon. `lift` raises the head and neck from lowered (0) to the howl (1).
 */
export const canidWolf = defineShape({
  name: 'canid-wolf',
  about: 'A howling wolf in side view facing right: a dark silhouette of c0 with a rim of c1 on its moonlit edge. lift 0 is a lowered head, 1 a raised howl.',
  params: { q: 2.7, ox: 0.3, oy: 1.6, wx: -1.7, wy: 0, s: 1, lift: 1, mark: 1, lx: 0.5, ly: 0.85 },
  thin: '',
  glsl: `
float ell(vec2 p, vec2 c, vec2 r) { return (length((p - c) / r) - 1.0) * min(r.x, r.y); }
float cap(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float wolfSd(vec2 p) {
  // Body, haunch and chest.
  float d = ell(p, vec2(0.55, 0.5), vec2(0.5, 0.22));
  d = smin(d, ell(p, vec2(0.2, 0.46), vec2(0.2, 0.22)), 0.06);
  d = smin(d, ell(p, vec2(0.85, 0.54), vec2(0.22, 0.24)), 0.06);
  // Legs and paws.
  d = smin(d, cap(p, vec2(0.18, 0.4), vec2(0.15, 0.03), 0.06), 0.04);
  d = smin(d, cap(p, vec2(0.3, 0.4), vec2(0.33, 0.03), 0.055), 0.04);
  d = smin(d, cap(p, vec2(0.84, 0.42), vec2(0.87, 0.03), 0.055), 0.04);
  d = smin(d, cap(p, vec2(0.96, 0.42), vec2(1.01, 0.03), 0.052), 0.04);
  d = min(d, ell(p, vec2(0.17, 0.02), vec2(0.07, 0.03)));
  d = min(d, ell(p, vec2(0.34, 0.02), vec2(0.07, 0.03)));
  d = min(d, ell(p, vec2(0.89, 0.02), vec2(0.07, 0.03)));
  d = min(d, ell(p, vec2(1.04, 0.02), vec2(0.07, 0.03)));
  // Tail: two bushy links hanging down behind.
  d = smin(d, cap(p, vec2(0.08, 0.52), vec2(-0.2, 0.36), 0.07), 0.05);
  d = smin(d, cap(p, vec2(-0.2, 0.36), vec2(-0.34, 0.12), 0.055), 0.05);
  // Neck, head, muzzle and ear turn together about the base of the neck as the head lifts.
  vec2 pivot = vec2(0.92, 0.6);
  float a = -(1.0 - p_lift) * 1.0;
  vec2 q = p - pivot;
  q = vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y) + pivot;
  float head = cap(q, vec2(0.9, 0.6), vec2(1.12, 0.95), 0.14);
  vec2 hq = q - vec2(1.18, 1.02);
  float ca = cos(0.7), sa = sin(0.7);
  hq = vec2(ca * hq.x + sa * hq.y, -sa * hq.x + ca * hq.y);
  head = smin(head, (length(hq / vec2(0.17, 0.11)) - 1.0) * 0.11, 0.05);
  head = smin(head, cap(q, vec2(1.24, 1.07), vec2(1.44, 1.27), 0.055), 0.04);
  head = min(head, cap(q, vec2(1.1, 1.1), vec2(1.07, 1.21), 0.04));
  return smin(d, head, 0.07);
}
vec4 shape(vec2 uv) {
  vec2 p = (uv * p_q + vec2(p_ox, p_oy) - vec2(p_wx, p_wy)) / p_s;
  float d = wolfSd(p);
  vec2 L = normalize(vec2(p_lx, p_ly));
  float dl = wolfSd(p + L * 0.045);
  float aa = d * p_s / p_q;
  float rim = step(0.0, dl) * step(d, 0.0);
  rim = max(rim, step(0.0, wolfSd(p + L * 0.06)) * step(d, 0.0) * 0.0);
  vec3 body = c0 * 0.85;
  vec3 rgb = mix(body, c1, rim);
  return vec4(inked(rgb, aa), fillw(aa, 0.08));
}`,
});

/**
 * The ridge the wolf stands on and the hills behind it. c0 the snow, c1 the hills, c2 the moonlit edge of the snow.
 * The quad is q half-size in units around (ox, oy); ground height is ridge(x) = 0.1 sin(0.9 x + 0.4) + 0.04 sin(2.3 x).
 */
export const canidRidge = defineShape({
  name: 'canid-ridge',
  about: 'A snowy ridge with hills behind it: c0 snow, c1 the far hills, c2 the lit edge of the snow. q is the quad half-size in units.',
  params: { q: 2.9, ox: 0.3, oy: 1.85, floor: -0.7, mark: 1 },
  thin: '',
  glsl: `
float ridgeY(float x) { return 0.1 * sin(0.9 * x + 0.4) + 0.04 * sin(2.3 * x); }
float hillY(float x) { return 0.8 + 0.3 * sin(0.7 * x + 2.0) + 0.14 * sin(1.9 * x + 0.5); }
vec4 over(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = a > 0.0001 ? (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / a : top.rgb;
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  vec2 P = uv * p_q + vec2(p_ox, p_oy);
  float lw = 0.015 * p_mark;
  // Both end in a point before the quad's edge, so nothing is cut off by it.
  float edge = smoothstep(0.55, 0.97, abs(P.x - p_ox) / p_q);
  float floorSnow = mix(p_floor, ridgeY(P.x) + 0.02, edge);
  float floorHill = mix(p_floor, hillY(P.x) + 0.02, edge);
  float dHill = max(P.y - hillY(P.x), floorHill - P.y) / p_q;
  float dSnow = max(P.y - ridgeY(P.x), floorSnow - P.y) / p_q;
  vec3 hills = c1 * 0.45;
  vec3 snow = c0;
  // Drifts: two bands of shade that follow the ground.
  float drift = max(stroke((P.y - ridgeY(P.x) + 0.22) / p_q, lw), stroke((P.y - ridgeY(P.x) + 0.45 - 0.04 * sin(P.x * 3.0)) / p_q, lw));
  snow = mix(snow, c1, 0.3 * drift);
  float rimL = stroke((P.y - ridgeY(P.x) + 0.02) / p_q, lw * 1.6);
  snow = mix(snow, c2, 0.85 * rimL);
  vec4 front = vec4(snow, fillw(dSnow, 0.08));
  vec4 back = vec4(hills, fillw(dHill, 0.08));
  return over(front, back);
}`,
});

/**
 * An arc of the howl: part of a circle line round the wolf's muzzle, widest facing `dir` and tapering to nothing at
 * `spread` either side of it. radius and width are fractions of the quad half-size.
 */
export const howlArc = defineShape({
  name: 'howl-arc',
  about: 'An arc of a circle line, thickest facing dir and tapering away to nothing at spread radians either side. radius and width are fractions of the quad half-size.',
  params: { radius: 0.7, width: 0.06, dir: 0.8, spread: 1.4 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float da = abs(mod(atan(uv.y, uv.x) - p_dir + 3.14159265, 6.2831853) - 3.14159265);
  float taper = smoothstep(p_spread, p_spread * 0.2, da);
  float w = p_width * taper;
  float d = abs(r - p_radius) - 0.5 * w;
  float hot = 1.0 - clamp(abs(r - p_radius) / max(0.5 * w, 0.001), 0.0, 1.0);
  float a = fillw(d, 0.12) * step(0.0005, w);
  return vec4(inked(mix(c0, c1, hot * 0.7), d * max(1.0, 0.1 / max(w, 1e-4))), a);
}`,
});

/**
 * A ring of sound rolling over the snow, seen from the side: an ellipse as wide as it is tall times `flat`, centred
 * `c` units left of the quad's middle so only the right of the valley needs a quad. It tapers to nothing round the back
 * (left) of the ring. rx and the half-sizes hw and hh are in units; width is in units across the ring.
 */
export const valleyRing = defineShape({
  name: 'valley-ring',
  about: 'A flattened ring on the snow, centred c units left of the quad middle, thickest on the right and tapering round the left: c0 outer, c1 inner. rx, width, hw and hh in units.',
  params: { rx: 1, flat: 0.25, width: 0.1, c: 1, hw: 1.2, hh: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 P = uv * vec2(p_hw, p_hh) + vec2(p_c, 0.0);
  vec2 r = vec2(p_rx, p_rx * p_flat);
  float k0 = length(P / r);
  float k1 = length(P / (r * r));
  float d = (k0 - 1.0) * k0 / max(k1, 0.0001);
  float side = smoothstep(-0.28, 0.3, P.x / max(p_rx, 0.001));
  float w = p_width * side;
  float dd = (abs(d) - 0.5 * w) / p_hh;
  float hot = 1.0 - clamp(abs(d) / max(0.5 * w, 0.0001), 0.0, 1.0);
  return vec4(mix(c0, c1, hot * 0.6), fillw(dd, 0.1) * step(0.0005, w));
}`,
});
