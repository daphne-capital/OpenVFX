// Shapes for the familiars effect: the outline of a sitting hare that sharpens out of scattered leaves.
import { defineShape } from '../core/define.ts';

/**
 * A hare sitting upright, in profile, facing right. It arrives in two steps: first its edge sharpens out of a ragged
 * smudge into a thin line (`line` from 0 to 1, `fuzz` from large to small), then the body fills in patch by patch from
 * the ground up (`fill` from 0 to 1). `fade` takes it apart again from the ears down. Everything is solid, with edges
 * decided in the shader, so no theme turns it into a faint ghost. c0 is the coat, c1 its shade and outline, c2 the
 * inside of the ears.
 */
export const hare = defineShape({
  name: 'hare',
  about: 'A sitting hare in profile that sharpens from a ragged outline, fills in from the ground up and dissolves from the ears down.',
  params: { line: 1, fill: 1, fade: 0, fuzz: 0.04, perk: 1, twitch: 0, bloom: 1 },
  glsl: `float hareEll(vec2 p, vec2 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 0.0001);
}
float hareEllR(vec2 p, vec2 c, vec2 r, float a) { return hareEll(rot2(a) * (p - c), r); }
float hareSmin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float hareCap(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
float hareEar(vec2 p, vec2 base, float tilt, float len, float wid) {
  vec2 q = rot2(tilt) * (p - base);
  q.y -= len * 0.5;
  return hareEll(q, vec2(wid, len * 0.5));
}
vec4 shape(vec2 uv) {
  vec2 p = uv * 1.34 + vec2(0.08, -0.04);
  float tilt1 = mix(1.35, 0.16, p_perk) + p_twitch;
  float tilt2 = mix(1.2, 0.04, p_perk) - p_twitch * 0.6;
  float body = hareEllR(p, vec2(-0.2, -0.47), vec2(0.4, 0.33), 0.35);
  body = hareSmin(body, hareEllR(p, vec2(0.05, -0.2), vec2(0.26, 0.4), -0.22), 0.1);
  body = hareSmin(body, hareCap(p, vec2(0.08, 0.0), vec2(0.16, 0.2), 0.13), 0.08);
  body = hareSmin(body, hareEllR(p, vec2(0.22, 0.3), vec2(0.2, 0.155), -0.15), 0.08);
  body = hareSmin(body, hareEllR(p, vec2(0.4, 0.23), vec2(0.15, 0.085), -0.35), 0.06);
  body = hareSmin(body, hareCap(p, vec2(0.2, -0.22), vec2(0.23, -0.76), 0.055), 0.06);
  body = hareSmin(body, hareEllR(p, vec2(-0.02, -0.8), vec2(0.34, 0.075), 0.0), 0.05);
  body = hareSmin(body, length(p - vec2(-0.6, -0.5)) - 0.1, 0.05);
  float ear1 = hareEar(p, vec2(0.1, 0.4), tilt1, 0.58, 0.062);
  float ear2 = hareEar(p, vec2(0.2, 0.42), tilt2, 0.6, 0.066);
  float d = hareSmin(body, min(ear1, ear2), 0.05);

  // The edge: ragged at first, clean once fuzz is small.
  float ragged = fbm(p * 6.5 + PLAY * 13.0) - 0.5;
  float dn = d + ragged * p_fuzz;

  // The body fills in patch by patch, from the ground up; it comes apart from the ears down.
  float grain = fbm(p * 4.2 + 3.7 + PLAY * 7.0);
  float low = 0.5 - 0.5 * p.y;
  float nIn = 0.55 * grain + 0.45 * low;
  float nOut = 0.55 * grain + 0.45 * (0.5 + 0.5 * p.y);
  float soft = 0.012 + 0.07 * EDGE;
  float here = clamp((p_fill * (1.0 + soft * 2.0) - nIn) / soft + 0.5, 0.0, 1.0);
  float gone = clamp((nOut - p_fade * (1.0 + soft * 2.0)) / soft + 0.5, 0.0, 1.0);
  float vis = gone;

  float body_a = fill(dn) * here;
  float w = 0.06 * p_line;
  float line_a = fillw(abs(dn) - w, 0.08) * step(0.001, p_line);
  float bloom = EDGE * 0.4 * p_bloom * halo(max(dn, 0.0), 0.2) * p_line;
  float cover = max(max(body_a, line_a), bloom) * vis;

  // The coat darkens toward its edge; the inside of the ears and a lighter belly take the accent.
  float rim = smoothstep(-0.3, 0.0, dn);
  vec3 coat = mix(c0, c1, 0.12 + 0.6 * rim);
  float inEar = max(1.0 - smoothstep(-0.03, 0.0, hareEar(p - vec2(0.0, 0.0), vec2(0.1, 0.4), tilt1, 0.5, 0.034)),
                    1.0 - smoothstep(-0.03, 0.0, hareEar(p, vec2(0.2, 0.42), tilt2, 0.52, 0.036)));
  coat = mix(coat, c2, inEar * 0.8);
  float belly = 1.0 - smoothstep(0.0, 0.05, hareEllR(p, vec2(0.16, -0.22), vec2(0.13, 0.3), -0.1));
  coat = mix(coat, mix(c0, c2, 0.45), belly * 0.85);
  coat = inked(coat, dn);
  vec3 edge = mix(c1, c0, 0.45);
  vec3 rgb = mix(edge, coat, step(max(line_a, bloom), body_a));
  return vec4(rgb, cover);
}`,
});
