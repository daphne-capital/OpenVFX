// Tutorial spotlight shapes (ambient.onboarding): the dark veil that slides across the screen with a rounded hole cut
// around the next control, the ring that hugs that hole, and a pointer. Sizes in the veil are in effect units
// (the veil is a whole-screen layer, so it divides by UNIT); the ring and the pointer are ordinary quads.
import { defineShape } from '../core/define.ts';

/**
 * The veil: dim ground-colour over everything except a rounded box (a circle at wide 1, a button-shaped pill above
 * it) centred on the effect. `slide` 0 to 1 sweeps its leading edge across the screen along `dir`; `radius` is the
 * half-height of the hole in effect units. Colours: c0 the veil, c1 the lit edge along the hole, c2 unused.
 */
export const spotVeil = defineShape({
  name: 'spot-veil',
  about:
    'A dark veil with a rounded hole around the effect centre. c0 is the veil colour (darkened), c1 lights the veil along the ' +
    'hole. radius is the hole half-height in effect units, wide stretches it sideways, slide 0 to 1 sweeps the veil in along dir (radians).',
  params: { radius: 1, wide: 1.6, soft: 0.18, slide: 0, dir: 0, dim: 0.6, px: 0, lit: 0.5 },
  glsl: `
vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  vec2 pe = q / max(UNIT, 1e-4);
  vec2 b = vec2(p_radius * p_wide, p_radius);
  float cr = min(b.x, b.y) * 0.9;
  vec2 k = abs(pe) - b + cr;
  float dHole = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - cr;
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float edge = max(p_soft, 0.01);
  float outside = mix(smoothstep(-0.5 * edge, 0.5 * edge, dHole), step(0.0, dHole), cel);
  if (p_radius <= 0.001) outside = 1.0;
  vec2 dir = vec2(cos(p_dir), sin(p_dir));
  vec2 qs = uv * vec2(ASPECT, 1.0);
  float ext = ASPECT * abs(dir.x) + abs(dir.y);
  float front = mix(-ext - 0.3, ext + 0.3, p_slide);
  float proj = dot(qs, dir);
  float cover = mix(1.0 - smoothstep(front - 0.25, front, proj), step(proj, front), cel);
  float near = (1.0 - smoothstep(0.0, 0.8, max(dHole, 0.0))) * p_lit;
  near = mix(near, step(dHole, 0.45) * p_lit, cel);
  vec3 col = mix(c0 * 0.5, c1 * 0.8, near);
  return vec4(col, p_dim * cover * outside);
}`,
});

/** A ring that hugs a rounded box, for the highlight around a control. hx, hy, w are fractions of the quad half-size. */
export const spotRing = defineShape({
  name: 'spot-ring',
  about: 'A rounded-box outline. c0 the band, c1 its hot flash (hot 1), c2 its outer edge. hx and hy are the box half-sizes, w the band width, as fractions of the quad.',
  params: { hx: 0.6, hy: 0.4, w: 0.06, hot: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 b = vec2(p_hx, p_hy);
  float cr = min(b.x, b.y) * 0.9;
  vec2 k = abs(uv) - b + cr;
  float d0 = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - cr;
  float d = abs(d0) - p_w * 0.5;
  float a = max(fill(d), EDGE * 0.5 * p_bloom * halo(max(d, 0.0), p_w * 1.6 + 0.02));
  float inkD = d * max(1.0, 0.12 / max(p_w, 1e-4));
  vec3 band = mix(mix(c0, c2, smoothstep(0.0, 1.0, d0 / max(p_w, 1e-3) * 0.5 + 0.5)), c1, p_hot);
  return vec4(inked(band, inkD), a);
}`,
});

/** A pointer arrow whose tip is at (-0.4, 0.5) of the quad, pointing up and to the left. c0 is its colour. */
export const spotPointer = defineShape({
  name: 'spot-pointer',
  about: 'A cursor arrow, tip at (-0.4, 0.5) of the quad and about 1.1 quad units tall. c0 fill.',
  params: { bloom: 1 },
  glsl: `
float spotTri(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a;
  vec2 e1 = c - b;
  vec2 e2 = a - c;
  vec2 v0 = p - a;
  vec2 v1 = p - b;
  vec2 v2 = p - c;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
               vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
vec4 shape(vec2 uv) {
  vec2 p = uv - vec2(-0.4, 0.5);
  float head = spotTri(p, vec2(0.0, 0.0), vec2(0.0, -1.0), vec2(0.72, -0.74));
  vec2 a = vec2(0.34, -0.78);
  vec2 b = vec2(0.58, -1.12);
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float tail = length(pa - ba * h) - 0.095;
  float d = min(head, tail);
  float a2 = max(fill(d), EDGE * 0.35 * p_bloom * halo(max(d, 0.0), 0.12));
  return vec4(inked(c0, d), a2);
}`,
});
