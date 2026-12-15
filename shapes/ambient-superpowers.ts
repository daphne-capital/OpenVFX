// Shapes for speed effects: the faint outline of a runner mid-stride, left behind as an afterimage.
import { defineShape } from '../core/define.ts';

/**
 * The outline of a running figure facing +x, mid-stride. stride swings the legs and arms (-1 to 1, 0 is standing),
 * line is the outline's width and body how much of the inside is filled by a faint wash in soft themes.
 * c0 is the outline, c1 the wash.
 */
export const strideGhost = defineShape({
  name: 'stride-ghost',
  about: 'A running figure drawn as an outline, facing +x. stride swings its legs and arms; line is the outline width; body a faint wash inside. c0 outline, c1 wash.',
  params: { stride: 0.6, line: 0.05, body: 0.35, lean: 0.25 },
  glsl: `float seg(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
vec4 shape(vec2 uv) {
  float s = p_stride;
  vec2 hip = vec2(-0.05, -0.05);
  vec2 sh = hip + vec2(0.1 + p_lean * 0.5, 0.52);
  vec2 head = sh + vec2(0.1 + p_lean * 0.3, 0.2);
  float d = length(uv - head) - 0.15;
  d = min(d, seg(uv, hip, sh, 0.13));
  vec2 kf = hip + vec2(0.34 * s + 0.05, -0.32);
  vec2 ff = hip + vec2(0.18 * s - 0.05, -0.68 + 0.1 * max(-s, 0.0));
  vec2 kb = hip + vec2(-0.3 * s - 0.05, -0.3);
  vec2 fb = hip + vec2(-0.62 * s - 0.1, -0.55 + 0.22 * abs(s));
  d = min(d, seg(uv, hip, kf, 0.09));
  d = min(d, seg(uv, kf, ff, 0.08));
  d = min(d, seg(uv, hip, kb, 0.09));
  d = min(d, seg(uv, kb, fb, 0.08));
  vec2 ef = sh + vec2(0.18 * s - 0.02, -0.26);
  vec2 hf = sh + vec2(0.42 * s + 0.1, -0.04);
  vec2 eb = sh + vec2(-0.18 * s - 0.05, -0.2);
  vec2 hb = sh + vec2(-0.4 * s - 0.1, -0.02);
  d = min(d, seg(uv, sh, ef, 0.06));
  d = min(d, seg(uv, ef, hf, 0.055));
  d = min(d, seg(uv, sh, eb, 0.06));
  d = min(d, seg(uv, eb, hb, 0.055));
  float line = stroke(d, max(p_line, 0.012));
  float wash = EDGE * p_body * fill(d);
  return vec4(mix(c1, c0, line), max(line, wash));
}`,
});
