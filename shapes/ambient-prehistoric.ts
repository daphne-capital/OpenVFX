// Shapes for the fern wake: a field of fronds that bow aside from a giant and spring back behind it, and the giant's
// legs, body, neck and tail. Both are drawn in world units (the quad's SIZE), with the ground at `p_gy` in the quad.
import { defineShape } from '../core/define.ts';

/**
 * A row of fern fronds that scrolls past a giant standing at x = 0, moving along +x. The ground slides back by `shift`
 * units over one loop (a whole number of `spacing`, so the loop joins up). A frond ahead of the giant bows away from
 * it, more the nearer it is; one behind it springs back as a damped swing, `decay` and `freq` per unit behind. Fronds
 * grow out of the ground at the quad's two ends. c0 is the frond's base and c1 its tip.
 */
export const fernField = defineShape({
  name: 'fern-field',
  about: 'A scrolling row of fern fronds that bow away from a giant at x = 0 and swing back up behind it. c0 base, c1 tip.',
  params: { hx: 3.2, hy: 1.2, gy: -0.2, spacing: 0.55, shift: 3.3, n: 6, bow: 0.9, reach: 2.4, decay: 0.9, freq: 2.4, height: 1, leaf: 0.26, sway: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 HS = vec2(p_hx, p_hy);
  vec2 w = uv * HS;
  float yy = w.y - p_gy;
  float scroll = U * p_shift;
  float ci = floor((w.x + scroll) / p_spacing + 0.5);
  float stem = max(0.05, 1.6 * PIXEL * p_hy);
  float d = 1e3;
  float tone = 0.0;
  for (int k = -1; k <= 1; k++) {
    float j = ci + float(k);
    float cx = j * p_spacing - scroll;
    float jj = mod(j, p_n);
    float hs = hash21(vec2(jj, 3.7));
    float hh = hash21(vec2(jj, 9.1));
    float lean;
    if (cx > 0.0) {
      float a = clamp(1.0 - cx / p_reach, 0.0, 1.0);
      lean = p_bow * a * a;
    } else {
      float b = -cx;
      lean = p_bow * exp(-b * p_decay) * cos(b * p_freq);
    }
    lean += p_sway * sin(6.2831853 * (U * 2.0 + hs)) + (hs - 0.5) * 0.7;
    float hf = p_height * (0.7 + 0.6 * hh) * smoothstep(p_hx, p_hx - 0.7, abs(cx));
    // A frond bent over stands lower.
    float hb = hf * (1.0 - 0.3 * min(abs(lean), 1.2));
    float t = clamp(yy / max(hb, 0.001), 0.0, 1.0);
    float xs = lean * hb * t * t;
    float leaf = p_leaf * hb * sin(3.14159265 * pow(t, 0.55)) * (0.25 + 0.75 * fract(t * 5.0 + hs));
    float dk = abs(w.x - cx - xs) - (stem + leaf);
    dk = max(dk, max(-yy, yy - hb));
    dk = mix(1e3, dk, step(0.03, hb));
    if (dk < d) { d = dk; tone = t; }
  }
  float dd = d / p_hy;
  return vec4(inked(mix(c0, c1, tone), dd), fill(dd));
}`,
});

/** Distance to a tapered line from a to b, thick r0 at a and r1 at b (GLSL helper, repeated in every shape that needs it). */
const CAP = `float cap(vec2 p, vec2 a, vec2 b, float r0, float r1) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(r0, r1, h);
}`;

/**
 * A long-necked giant in profile, facing +x: a belly, four walking legs, a neck with a small head and a tail. The legs
 * walk by themselves, one diagonal pair at a time, once per loop: a foot is planted and slides back by `stride` over
 * 60% of the loop, then swings forward and up. The belly sits on four legs at `hip`. Everything is in units of the
 * giant at size 1, with the ground at y = 0 and the giant scaled by `size`. c0 is its hide, c1 its pale belly, c2 its
 * back markings.
 */
export const sauropod = defineShape({
  name: 'sauropod',
  about: 'A long-necked giant in profile, walking in place: belly, four legs, neck, head, tail. c0 hide, c1 belly, c2 markings.',
  params: { hx: 3.2, hy: 2.1, gy: -0.2, size: 1, stride: 2, lift: 0.45 },
  glsl: `${CAP}
vec2 foot(float ph, float stride, float lift, float hx) {
  float planted = 0.6;
  if (ph < planted) return vec2(hx + stride * (0.5 - ph / planted), 0.0);
  float t = (ph - planted) / (1.0 - planted);
  float s = t * t * (3.0 - 2.0 * t);
  return vec2(hx + stride * (-0.5 + s), lift * sin(3.14159265 * t));
}
vec4 shape(vec2 uv) {
  vec2 p = (uv * vec2(p_hx, p_hy) - vec2(0.0, p_gy)) / p_size;
  float px = 1.5 * PIXEL * p_hy / p_size;
  float hipY = 1.5;
  float ph0 = fract(U);
  float ph1 = fract(U + 0.5);
  float rl = max(0.3, px);
  // Near legs: front, hind. Far legs: front, hind, in the other half of the stride.
  vec2 fN = foot(ph0, p_stride, p_lift, 0.95);
  vec2 hN = foot(ph1, p_stride, p_lift, -1.0);
  vec2 fF = foot(ph1, p_stride, p_lift, 0.65);
  vec2 hF = foot(ph0, p_stride, p_lift, -1.3);
  float dNear = min(cap(p, vec2(0.95, hipY), fN + vec2(0.0, 0.05), 0.3, rl * 0.75), cap(p, vec2(-1.0, hipY), hN + vec2(0.0, 0.05), 0.34, rl * 0.75));
  dNear = min(dNear, min(cap(p, fN + vec2(0.0, 0.1), fN + vec2(0.28, 0.1), 0.17, 0.15), cap(p, hN + vec2(0.0, 0.1), hN + vec2(0.28, 0.1), 0.17, 0.15)));
  float dFar = min(cap(p, vec2(0.65, hipY), fF + vec2(0.0, 0.05), 0.27, rl * 0.7), cap(p, vec2(-1.3, hipY), hF + vec2(0.0, 0.05), 0.3, rl * 0.7));
  dFar = min(dFar, min(cap(p, fF + vec2(0.0, 0.1), fF + vec2(0.28, 0.1), 0.15, 0.13), cap(p, hF + vec2(0.0, 0.1), hF + vec2(0.28, 0.1), 0.15, 0.13)));

  // Body: belly, neck up to a small head, and a tail.
  vec2 e = (p - vec2(-0.1, hipY + 0.45)) / vec2(1.55, 0.65);
  float dBody = (length(e) - 1.0) * 0.65;
  float dNeck = cap(p, vec2(0.95, hipY + 0.6), vec2(1.55, hipY + 1.2), 0.42, 0.26);
  dNeck = min(dNeck, cap(p, vec2(1.55, hipY + 1.2), vec2(2.05, hipY + 1.85), 0.26, 0.2));
  dNeck = min(dNeck, cap(p, vec2(2.05, hipY + 1.85), vec2(2.3, hipY + 2.15), 0.2, 0.16));
  dNeck = min(dNeck, cap(p, vec2(2.3, hipY + 2.15), vec2(2.68, hipY + 2.1), 0.17, 0.1));
  float dTail = cap(p, vec2(-1.3, hipY + 0.55), vec2(-2.0, hipY + 0.25), 0.4, 0.26);
  dTail = min(dTail, cap(p, vec2(-2.0, hipY + 0.25), vec2(-2.7, hipY - 0.15), 0.26, 0.07));
  float dMain = min(dBody, min(dNeck, dTail));

  float scale = p_size / p_hy;
  float aMain = fill(dMain * scale);
  float aNear = fill(dNear * scale);
  float aFar = fill(dFar * scale);

  // Markings on the back, a paler belly, a dark eye.
  float spots = step(0.55, sin(p.x * 4.6 + 0.6) * sin(p.y * 7.0)) * step(hipY + 0.5, p.y);
  float belly = smoothstep(hipY + 0.55, hipY + 0.05, p.y);
  vec3 hide = mix(c0, c1, belly * 0.8);
  hide = mix(hide, c2, spots * 0.9);
  vec2 eye = p - vec2(2.38, hipY + 2.2);
  hide = mix(hide, c0 * 0.15, step(length(eye), 0.045));
  vec3 colFar = inked(c0 * 0.7, dFar * scale);
  vec3 colMain = inked(hide, dMain * scale);
  vec3 colNear = inked(mix(c0, c1, 0.12), dNear * scale);
  vec3 col = colFar;
  float a = aFar;
  col = mix(col, colMain, aMain);
  a = max(a, aMain);
  col = mix(col, colNear, aNear);
  a = max(a, aNear);
  return vec4(col, a);
}`,
});
