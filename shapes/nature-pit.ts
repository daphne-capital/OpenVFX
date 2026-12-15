// Shapes for the raptor's central pit of vision: a small field mouse that can be magnified inside a disc, and the
// rim of the sharp disc with the rings of falling sharpness round it.
import { defineShape } from '../core/define.ts';

/**
 * A field mouse facing +x, drawn at (x, y) in the quad's coordinates (uv, -1..1) and `scale` uv per drawing unit
 * (about 4 drawing units long), and cut off outside a disc of radius `clip` round the quad's centre (a value over 1.5
 * cuts nothing). `wag` (-1..1) swings the tail, `face` (1 or -1) turns it round. c0 is the body, c1 the inner ear,
 * nose and tail, c2 the eye and whiskers.
 */
export const pitMouse = defineShape({
  name: 'pit-mouse',
  about: 'A small field mouse (body, ear, tail, eye, whiskers) at any place and size inside its quad, optionally cut to a disc: the magnified target of a raptor\'s sharp central vision.',
  params: { x: 0, y: 0, scale: 0.4, clip: 9, wag: 0, face: 1, bloom: 1 },
  glsl: `float mouseEll(vec2 p, vec2 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}
float mouseSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
float mouseMin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec4 shape(vec2 uv) {
  float sc = max(p_scale, 0.0005);
  vec2 q = (uv - vec2(p_x, p_y)) / sc;
  q.x *= p_face;
  q += vec2(0.15, 0.0);
  float body = mouseEll(q, vec2(1.15, 0.72));
  float head = mouseEll(q - vec2(1.05, 0.14), vec2(0.62, 0.46));
  float form = mouseMin(body, head, 0.3);
  float earC = length(q - vec2(0.7, 0.68));
  float ear = earC - 0.36;
  float feet = min(mouseEll(q - vec2(0.55, -0.7), vec2(0.3, 0.15)), mouseEll(q - vec2(-0.55, -0.7), vec2(0.34, 0.15)));
  vec2 tailMid = vec2(-1.7, -0.05 + 0.5 * p_wag);
  vec2 tailEnd = vec2(-2.15, 0.3 + p_wag);
  float tail = min(mouseSeg(q, vec2(-1.05, -0.15), tailMid) - 0.07, mouseSeg(q, tailMid, tailEnd) - 0.055);
  float d = mouseMin(mouseMin(form, ear, 0.12), min(feet, tail), 0.05);
  float dm = d * sc;
  float inner = (earC - 0.2) * sc;
  float nose = (length(q - vec2(1.62, 0.1)) - 0.1) * sc;
  float eye = (length(q - vec2(1.22, 0.28)) - 0.1) * sc;
  float whisk = (min(mouseSeg(q, vec2(1.45, 0.04), vec2(2.1, 0.22)), mouseSeg(q, vec2(1.45, 0.04), vec2(2.1, -0.1))) - 0.025) * sc;
  float dClip = length(uv) - p_clip;
  float inside = fill(dClip);
  float aBody = fillw(dm, sc * 0.5);
  float aWhisk = fillw(whisk, sc * 0.1);
  float aBloom = EDGE * 0.4 * p_bloom * halo(max(dm, 0.0), 0.1 + 1.5 * sc);
  vec3 col = c0;
  float inTail = step(tail, 0.0) * step(0.0, form) * step(0.0, ear);
  col = mix(col, c1, max(step(inner, 0.0), max(inTail, step(nose, 0.0))));
  col = inked(col, dm);
  col = mix(col, c2, max(fillw(eye, sc * 0.2), aWhisk * step(0.0, dm)));
  return vec4(col, max(max(aBody, aWhisk), aBloom) * inside);
}`,
});

/**
 * The rim of the sharp disc, with the rings of falling sharpness outside it and reticle ticks inside it. `radius` and
 * `width` are fractions of the quad's half-size. Ring k (1 to `rings`, at radius (1 + 0.26 k) x the rim) is a ring of
 * dashes: the dashes shorten and the line thins as `falloff` grows and as k grows, so sharpness runs out away from the
 * centre. `dashes` is a whole number and `turn` a whole number of dashes the rings turn by over the layer's period, so a
 * looping layer repeats exactly. c0 is the rim, c1 the rings, c2 the ticks.
 */
export const pitRim = defineShape({
  name: 'pit-rim',
  about: 'A sharp disc rim with rings of dashes outside it that shorten and thin by a falloff curve, and reticle ticks inside.',
  params: { radius: 0.5, width: 0.05, rings: 3, falloff: 1.2, dashes: 18, ticks: 4, turn: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float R0 = p_radius;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_width, max(PIXEL, 1.5 * px));
  float dRim = abs(r - R0) - w * 0.5;

  float gap = R0 * 0.26;
  float k = clamp(floor((r - R0) / gap + 0.5), 1.0, 3.0);
  float rk = R0 + gap * k;
  float live = step(k, p_rings + 0.01);
  float share = max(0.12, pow(max(1.0 - (k - 1.0) / max(p_rings, 1.0), 0.0), p_falloff));
  float wk = max(w * 0.8 * (0.35 + 0.65 * share), max(PIXEL, 1.2 * px));
  float turnA = atan(uv.y, uv.x) / 6.2831853;
  float cell = fract(turnA * p_dashes + k * 0.37 - p_turn * U);
  float arc = (abs(cell - 0.5) - share * 0.5) * 6.2831853 * rk / max(p_dashes, 1.0);
  float dRing = mix(1.0, max(abs(r - rk) - wk * 0.5, arc), live);

  float n = max(p_ticks, 1.0);
  float ca = (floor(turnA * n + 0.5) / n) * 6.2831853;
  vec2 tq = vec2(cos(ca) * uv.x + sin(ca) * uv.y, -sin(ca) * uv.x + cos(ca) * uv.y);
  float dTick = max(abs(tq.x - R0 * 0.8) - R0 * 0.1, abs(tq.y) - max(w * 0.45, 0.6 * px));
  dTick = mix(1.0, dTick, step(0.5, p_ticks));

  float aRim = fill(dRim);
  float aRing = fillw(dRing, 0.03);
  float aTick = fillw(dTick, 0.03);
  float bloom = EDGE * 0.5 * p_bloom * halo(max(dRim, 0.0), w * 1.5 + 0.02);
  float cover = max(max(aRim, bloom), max(aRing, aTick));
  vec3 col = inked(c0, dRim * max(1.0, 0.12 / max(w, 1e-4)));
  col = mix(col, c1, step(aRim + 0.001, aRing));
  col = mix(col, c2, step(max(aRim, aRing) + 0.001, aTick));
  return vec4(col, cover);
}`,
});
