// Shapes for a lever escapement seen from above: the toothed escape wheel, the pallet fork, its two ruby stones and
// the balance wheel with its hairspring. All four are drawn in the same square (-1..1 on both axes, y up), so the
// effect lays them over each other with one position and one size. The effect works out every angle and position;
// the shapes only draw what they are given. Colours are the layer's own three: c0 the body, c1 the highlight and
// c2 the shade, so a game's recolour reaches all of them.
import { defineShape } from '../core/define.ts';

const HELPERS = `
vec3 ink(vec3 c, float d) { return inked(c, d * 2.2); }
float cov(float d) { return fillw(d, 0.2); }
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
  vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))),
                   vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
`;

/**
 * The escape wheel: a brass wheel of sawtooth teeth with a window between every pair of spokes, a hub and an axle.
 * One window per tooth, so turning it by a whole number of teeth draws it exactly as before and a loop closes.
 */
export const escapeWheel = defineShape({
  name: 'escape-wheel',
  about: 'A toothed wheel seen face on: c0 brass, c1 its bright edge, c2 its shade and axle. angle turns it; teeth is the count; radius is the tooth tips.',
  params: { angle: 0, teeth: 12, cx: 0, cy: -0.4, radius: 0.5 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_cx, p_cy);
  float R = p_radius;
  float Rr = R * 0.74;
  float pitch = 6.2831853 / p_teeth;
  float k = floor((atan(q.y, q.x) - p_angle) / pitch + 0.5);
  vec2 l = rot2(k * pitch + p_angle) * q;
  float Ri = Rr - 0.04;
  vec2 a = Ri * vec2(cos(-0.5 * pitch), sin(-0.5 * pitch));
  vec2 b = Ri * vec2(cos(0.5 * pitch), sin(0.5 * pitch));
  vec2 t = R * vec2(cos(-0.3 * pitch), sin(-0.3 * pitch));
  float dTooth = sdTri(l, a, b, t);
  float dOuter = min(length(q) - Rr, dTooth);
  float rw = 0.235 * (R / 0.5);
  float halfT = max(0.012, rw * pitch * 0.5 - 0.036);
  float dWin = sdBox(l - vec2(rw, 0.0), vec2(0.06 * (R / 0.5), halfT)) - 0.012;
  float d = max(dOuter, -dWin);
  float lit = dot(normalize(q + vec2(1e-4)), vec2(-0.6, 0.8)) * 0.5 + 0.5;
  float inside = smoothstep(-0.05, -0.004, d);
  vec3 col = c0;
  col = mix(col, c1, 0.5 * lit * inside);
  col = mix(col, c2, 0.75 * (1.0 - lit) * inside);
  float groove = stroke(abs(length(q) - Rr * 0.9) - 0.0, 0.008);
  col = mix(col, c2, 0.55 * groove);
  col = mix(col, c1, 0.6 * cov(length(q) - 0.115 * (R / 0.5)));
  col = mix(col, c2, cov(length(q) - 0.035 * (R / 0.5)));
  return vec4(ink(col, d), cov(d));
}`,
});

/**
 * The pallet fork: a pivot, two arms and a long tail, turned by phi about the pivot. The arm ends are given in the
 * fork's own frame (al* and ar*), so the effect decides where the stones sit.
 */
export const palletFork = defineShape({
  name: 'pallet-fork',
  about: 'A steel anchor: c0 the steel, c1 its bright edge, c2 the pivot. phi turns it about the pivot (px, py); al and ar are the arm ends, tail the length of its tail.',
  params: { phi: 0, px: 0, py: 0.28, alx: -0.2, aly: -0.2, arx: 0.2, ary: -0.2, tail: 0.42, width: 0.034 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 pv = vec2(p_px, p_py);
  mat2 turn = rot2(-p_phi);
  vec2 aL = pv + turn * vec2(p_alx, p_aly);
  vec2 aR = pv + turn * vec2(p_arx, p_ary);
  vec2 tip = pv + turn * vec2(0.0, p_tail);
  float w = p_width;
  float dArms = min(sdSeg(uv, pv, aL), sdSeg(uv, pv, aR)) - w;
  float dTail = sdSeg(uv, pv, tip) - w * 0.7;
  float dBall = length(uv - tip) - w * 1.5;
  float dHub = length(uv - pv) - w * 2.0;
  float d = min(min(dArms, dTail), min(dBall, dHub));
  float lit = clamp(0.5 + 0.5 * dot(normalize(uv - pv + vec2(1e-4)), vec2(-0.6, 0.8)), 0.0, 1.0);
  float inside = smoothstep(-0.04, -0.004, d);
  vec3 col = c0;
  col = mix(col, c1, 0.45 * lit * inside);
  col = mix(col, c2, 0.5 * cov(length(uv - pv) - w * 1.1));
  col = mix(col, c1, 0.7 * cov(length(uv - pv) - w * 0.45));
  return vec4(ink(col, d), cov(d));
}`,
});

/**
 * The two pallet stones: rubies at the arm ends, each a faceted block, and a four-point glint on whichever one has
 * just caught a tooth. The stones are placed by the effect (their centres and their turn), the glint by its levels.
 */
export const rubyStones = defineShape({
  name: 'ruby-stones',
  about: 'Two faceted stones: c0 the ruby, c1 the bright glint and top facet, c2 the dark facet. (lx, ly) and (rx, ry) are their centres, la and ra their turn, gl and gr their glint levels.',
  params: { lx: -0.19, ly: 0.1, rx: 0.19, ry: 0.1, la: 0, ra: 0, gl: 0, gr: 0, half: 0.06, wide: 0.045 },
  glsl: `${HELPERS}
vec4 stone(vec2 uv, vec2 c, float a, float g, out float dOut, out vec3 rgb) {
  vec2 l = rot2(a) * (uv - c);
  float h = p_half;
  float w = p_wide;
  float d = sdBox(l, vec2(h, w)) - 0.01;
  dOut = d;
  float top = smoothstep(-0.02, 0.02, l.y + 0.3 * l.x);
  vec3 col = mix(c2, c0, smoothstep(-w, w * 0.4, l.y));
  col = mix(col, c1, 0.5 * top * (1.0 - smoothstep(0.0, w, abs(l.x) * 0.8)));
  col = mix(col, c1, 0.9 * cov(length(l - vec2(-h * 0.35, w * 0.35)) - 0.011));
  rgb = col;
  float reach = 0.05 + 0.15 * g;
  vec2 gq = uv - c;
  float plus = min(max(abs(gq.x) - reach, abs(gq.y) - 0.009), max(abs(gq.y) - reach, abs(gq.x) - 0.009));
  float star = cov(plus) * step(0.03, g);
  float halo2 = EDGE * 0.7 * g * halo(length(gq), 0.16);
  return vec4(c1, max(star, min(1.0, halo2)));
}
vec4 shape(vec2 uv) {
  float dl; float dr;
  vec3 cl; vec3 cr;
  vec4 gl = stone(uv, vec2(p_lx, p_ly), p_la, p_gl, dl, cl);
  vec4 gr = stone(uv, vec2(p_rx, p_ry), p_ra, p_gr, dr, cr);
  float d = min(dl, dr);
  vec3 body = dl < dr ? cl : cr;
  float cover = cov(d);
  vec3 col = ink(body, d);
  float glint = max(gl.a, gr.a);
  col = mix(col, c1, glint * (1.0 - cover));
  return vec4(col, max(cover, glint));
}`,
});

/**
 * The balance wheel: a rim with a cross bar and four timing screws, a roller with its impulse pin, and a hairspring
 * that coils and uncoils as the wheel turns. The hairspring is fixed at its outer end and turns with the wheel at its
 * inner end.
 */
export const balanceWheel = defineShape({
  name: 'balance-wheel',
  about: 'A balance wheel: c0 the rim and bar, c1 the hairspring and highlight, c2 the screws and impulse pin. angle turns it, coils is the hairspring turns.',
  params: { angle: 0, cx: 0, cy: 0.68, radius: 0.27, coils: 3 },
  glsl: `${HELPERS}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_cx, p_cy);
  float R = p_radius;
  float k = R / 0.27;
  float r = length(q);
  vec2 l = rot2(p_angle) * q;
  float dRim = abs(r - R + 0.03 * k) - 0.03 * k;
  float dBar = sdBox(l, vec2(R, 0.022 * k));
  float screwK = floor(atan(l.y, l.x) / 1.5707963 + 0.5);
  vec2 sl = rot2(screwK * 1.5707963) * l;
  float dScrew = length(sl - vec2(R - 0.015 * k, 0.0)) - 0.046 * k;
  float dRoller = r - 0.075 * k;
  float d = min(min(dRim, dBar), min(dRoller, dScrew));
  vec2 pin = rot2(-p_angle) * vec2(0.0, -0.085 * k);
  float dPin = length(q - pin) - 0.03 * k;
  float lit = clamp(0.5 + 0.5 * dot(normalize(q + vec2(1e-4)), vec2(-0.6, 0.8)), 0.0, 1.0);
  float inside = smoothstep(-0.04, -0.004, min(dRim, dBar));
  vec3 col = c0;
  col = mix(col, c1, 0.5 * lit * inside);
  col = mix(col, c2, 0.4 * (1.0 - lit) * inside);
  col = mix(col, c2, cov(dBar + 0.0) * 0.85);
  col = mix(col, c1, 0.55 * cov(dRoller + 0.025 * k));
  col = mix(col, c2, cov(dScrew));
  col = mix(col, c1, 0.7 * cov(length(sl - vec2(R - 0.025 * k, 0.015 * k)) - 0.012 * k));
  float rIn = 0.075 * k;
  float rOut = R - 0.06 * k;
  float s = clamp((r - rIn) / max(rOut - rIn, 0.001), 0.0, 1.0);
  float aSp = atan(q.y, q.x) + p_angle * 0.8 * (1.0 - s);
  float pitch = max(rOut - rIn, 0.001) / p_coils;
  float turn = (r - rIn) / pitch - aSp / 6.2831853;
  float dSpring = abs(fract(turn + 0.5) - 0.5) * pitch;
  float band = max(rIn - r, r - rOut);
  float springOn = cov(max(dSpring - 0.009 * k, band)) * (PIXEL > 0.0 ? 0.0 : 1.0);
  float coverBody = cov(d);
  vec3 spring = c1;
  vec3 rgb = mix(spring, ink(col, d), coverBody);
  rgb = mix(rgb, c2, cov(dPin));
  float cover = max(max(coverBody, springOn * 0.95), cov(dPin));
  return vec4(rgb, cover);
}`,
});
