// Suspense shapes: a pale mask that comes into focus, and the dark doorway it stands in.
import { defineShape } from '../core/define.ts';

/**
 * A pale mask: an egg-shaped face with slanted eye holes and a thin mouth slit. `scale` sizes it (width and height are
 * half-sizes in units at scale 1) and `blur` is how far out of focus it is, in units: soft themes blur the edge and
 * dim the features, and flat themes, which cannot blur, draw a second, offset copy in c1 behind it that closes up as
 * the focus comes in. Colours: c0 the face, c1 the out-of-focus copy.
 */
export const paleMask = defineShape({
  name: 'pale-mask',
  about: 'A pale mask with eye holes and a mouth slit that can be out of focus: c0 the face, c1 its out-of-focus double in flat styles.',
  params: { width: 0.4, height: 0.56, scale: 1, blur: 0 },
  glsl: `float maskFace(vec2 q, float rx, float ry) {
  vec2 e = q / vec2(rx, ry * (q.y < 0.0 ? 1.12 : 1.0));
  return (length(e) - 1.0) * min(rx, ry);
}

float maskEye(vec2 q, float rx, float ry, float side) {
  vec2 v = q - vec2(side * 0.38 * rx, 0.16 * ry);
  float a = -side * 0.4;
  float c = cos(a);
  float s = sin(a);
  v = vec2(c * v.x - s * v.y, s * v.x + c * v.y);
  vec2 r = vec2(0.25 * rx, 0.13 * ry);
  return (length(v / r) - 1.0) * min(r.x, r.y);
}

vec4 shape(vec2 uv) {
  float sc = max(p_scale, 0.001);
  float rx = p_width * sc;
  float ry = p_height * sc;
  vec2 q = uv * SIZE;
  float k = 1.0 / SIZE.y;
  float b = p_blur;
  float dF = maskFace(q, rx, ry);
  float dE = min(maskEye(q, rx, ry, -1.0), maskEye(q, rx, ry, 1.0));
  vec2 m = abs(q - vec2(0.0, -0.46 * ry));
  float dM = max(m.x - 0.26 * rx, m.y - 0.03 * ry);
  // The features keep a crisp edge even in a soft style: a soft one would blur holes this small away.
  float aa = fwidth(dE * k) * 0.75 + 0.0005;
  float holes = EDGE < 0.2 ? max(fill(dE * k), fill(dM * k)) : 1.0 - smoothstep(-aa, aa, min(dE, dM) * k);

  if (EDGE < 0.2) {
    // A flat style cannot blur: the face has a second copy beside it, c1, that closes up as the focus comes in.
    float dG = maskFace(q - vec2(b * 0.7, -b * 0.15), rx, ry);
    float face = fill(dF * k);
    float ghost = fill(dG * k) * step(0.02, b);
    vec3 col = face > 0.5 ? inked(c0, dF * k) : c1;
    float cover = max(face * (1.0 - holes), ghost * (1.0 - face));
    return vec4(col, cover);
  }
  float sharp = fill(dF * k);
  float soft = 1.0 - smoothstep(-2.0 * b * k, b * k, dF * k);
  float a = mix(sharp, soft, clamp(b * 6.0, 0.0, 1.0)) / (1.0 + 2.0 * b);
  a *= 1.0 - holes * (1.0 - clamp(b * 2.5, 0.0, 0.85));
  return vec4(c0, a);
}`,
});

/**
 * A doorway seen straight on: a dark opening (c1, darkened) with a thin pale frame (c0). `w` and `h` are the opening's
 * half-size as shares of the quad and `frame` the frame's thickness in units.
 */
export const doorway = defineShape({
  name: 'doorway',
  about: 'A dark doorway with a thin lit frame: c0 the frame, c1 the opening (shown darkened).',
  params: { w: 0.9, h: 0.92, frame: 0.05, dark: 0.85 },
  glsl: `vec4 shape(vec2 uv) {
  float k = 1.0 / SIZE.y;
  float d = max((abs(uv.x) - p_w) * SIZE.x, (abs(uv.y) - p_h) * SIZE.y);
  float inside = fill(d * k);
  float rim = stroke((d + p_frame * 0.5) * k, p_frame * 0.5 * k);
  vec3 voidRgb = c1 * 0.7;
  vec3 col = rim > 0.5 ? c0 : voidRgb;
  float cover = max(inside * p_dark, rim);
  return vec4(mix(voidRgb, col, step(0.5, rim)), cover);
}`,
});
