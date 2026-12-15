// Custom shape for summon.griffin-dive-feather-gust: a sleek tucked-wing stoop chevron that sweeps open into arched crescent eagle wings on pull-out.
import { defineShape } from '../core/define.ts';

export const stoopWing = defineShape({
  name: 'stoop-wing',
  about: 'A swept crescent raptor wing silhouette pointing along +x: tight aerodynamic stoop chevron at spread 0, broad arched eagle wings at spread 1. c0 wings, c1 bright leading edge, c2 swept wingtips.',
  params: { spread: 0.4, sweep: 0.7, bloom: 0.8 },
  glsl: `float segD(vec2 p, vec2 a, vec2 b, float r0, float r1) {
  vec2 ba = b - a;
  float h = clamp(dot(p - a, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(p - a - ba * h) - mix(r0, r1, h);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  float sp = clamp(p_spread, 0.0, 1.0);
  float sw = clamp(p_sweep, 0.2, 1.2);
  vec2 q = vec2(uv.x, abs(uv.y));

  // Keep the silhouette and its soft halo comfortably inside [-0.75..0.75] so the quad border never clips it.
  vec2 p0 = vec2(mix(0.52, 0.40, sp), 0.0);
  vec2 p1 = vec2(mix(0.20, 0.24, sp), mix(0.07, 0.20, sp));
  vec2 p2 = vec2(mix(-0.08, 0.03, sp), mix(0.13, 0.41, sp));
  vec2 p3 = vec2(mix(-0.32, -0.17 - 0.13 * sw, sp), mix(0.17, 0.59, sp));
  vec2 p4 = vec2(mix(-0.52, -0.35 - 0.19 * sw, sp), mix(0.19, 0.71, sp));

  float d = segD(q, p0, p1, 0.038, 0.115);
  d = smin(d, segD(q, p1, p2, 0.115, 0.098), 0.045);
  d = smin(d, segD(q, p2, p3, 0.098, 0.064), 0.04);
  d = smin(d, segD(q, p3, p4, 0.064, 0.019), 0.03);

  // Swept trailing pinion feather tucked behind the mid-wing arch.
  vec2 fRoot = mix(p1, p2, 0.62);
  vec2 fTip = vec2(mix(-0.39, -0.40 - 0.14 * sw, sp), mix(0.09, 0.42, sp));
  d = smin(d, segD(q, fRoot, fTip, 0.072, 0.019), 0.04);

  // Compact tapered torso & tail behind the shoulders so the crest reads as one graceful diving raptor.
  d = smin(d, segD(q, vec2(0.16, 0.0), vec2(-0.30, 0.0), 0.11, 0.032), 0.05);

  float a = max(fillw(d, 0.22), EDGE * 0.45 * p_bloom * halo(max(d, 0.0), 0.12));

  // Colour zones: c1 bright leading edge & beak, c0 main wing body, c2 swept pinion tips.
  float spanMax = mix(0.19, 0.71, sp);
  float tipZone = smoothstep(spanMax * 0.34, spanMax * 0.9, q.y);
  float leadZone = smoothstep(-0.18, 0.36, uv.x) * smoothstep(spanMax * 0.58, 0.0, q.y * 0.72);
  vec3 col = mix(c0, c2, tipZone);
  col = mix(col, c1, leadZone * 0.88);
  return vec4(inked(col, d), a);
}`,
});
