import { defineShape } from '../core/define.ts';

// All three quads share a pivot. The free end follows a travelling fold while
// the narrow shoulder stays inside the hitch, including during release.
export const fabricLabel = defineShape({
  name: 'knotted-fabric-label',
  about: 'A woven tag with a gathered shoulder, side seams and a worn cut edge.',
  params: { angle: 0, reach: 1, breadth: 0.15, bend: 0.1, phase: 0, wear: 0.08, span: 1.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * p_span;
  vec2 axis = vec2(sin(p_angle), -cos(p_angle));
  float y = dot(q, axis);
  float t = clamp(y / p_reach, 0., 1.);
  float wave = p_phase - t * 5.6;
  float drift = p_bend * t * (sin(wave) * 0.57 + 0.43 * sin(p_phase));
  float x = dot(q, vec2(-axis.y, axis.x)) - drift;
  float w = p_breadth * (0.27 + 0.73 * smoothstep(0.02, 0.32, t));
  w *= 0.94 + 0.06 * cos(wave * 2.);
  float across = x / w;
  float edge = abs(x) - w;
  float tuft = max(0., 1. - 8. * abs(fract(3.5 * across + 0.2) - 0.5));
  float hem = p_reach + p_wear * (0.23 * sin(across * 7.) + 0.12 * sin(across * 17.) + tuft * 0.85);
  float d = max(edge, max(-y, y - hem));
  float fold = smoothstep(-0.6, 0.85, sin(wave + across * 0.85));
  vec3 cloth = mix(c1, c0, 0.67 + 0.33 * fold) * (0.76 + 0.24 * fold);
  cloth *= 0.74 + 0.26 * smoothstep(0.12, 0.38, t);
  float selvedge = abs(abs(across) - 0.79) * w;
  float stitch = max(selvedge - 0.008, abs(fract(y * 17.) - 0.5) * 0.059 - 0.018);
  float stripe = abs(t - 0.88) * p_reach - 0.019;
  float lozenge = abs(abs(across) * 0.75 + abs(t - 0.56) * 3.3 - 0.4) * w - 0.013;
  float trim = min(stripe, min(max(stitch, 0.27 - t), lozenge));
  cloth = mix(cloth, c2, fillw(trim, 0.03));
  return vec4(inked(cloth, d * 3.0), fillw(d, 0.15));
}`,
});

export const twistedLine = defineShape({
  name: 'knotted-tag-line',
  about: 'Two strands of twisted cord dipping into a loaded hitch.',
  params: { gauge: 0.04, sag: 0.23 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_sag * x * x - 0.07 * x;
  float d = max(abs(y) - p_gauge, abs(x) - 0.92);
  float twist = sin((x + y * 0.72) * 84.);
  vec3 yarn = mix(c1, c0, smoothstep(-0.85, -0.18, twist));
  yarn = mix(yarn, c2, smoothstep(0.2, 0.84, y / p_gauge) * 0.64);
  return vec4(inked(yarn, d * 4.5), fillw(d, 0.08));
}`,
});

export const wovenHitch = defineShape({
  name: 'knotted-tag-hitch',
  about: 'Opposed loops tuck under one another on alternating sides of a rope knot.',
  params: { radius: 0.25, gauge: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / p_radius;
  vec2 a = vec2(q.x * 0.85 + q.y * 0.53 + 0.24, q.y * 0.85 - q.x * 0.53);
  vec2 b = vec2(q.x * 0.85 - q.y * 0.53 - 0.24, q.y * 0.85 + q.x * 0.53);
  float da = (length(a * vec2(1., 0.68)) - 0.49) * p_radius;
  float db = (length(b * vec2(1., 0.68)) - 0.49) * p_radius;
  float top = mix(step(abs(db), p_gauge), 1. - step(abs(da), p_gauge), step(0., q.y));
  float h = mix(da, db, top) / p_gauge;
  float d = min(abs(da), abs(db)) - p_gauge;
  vec3 rope = mix(c0, c1, top);
  rope = mix(rope, c2, 0.75 * (1. - smoothstep(0.05, 0.42, abs(h + 0.26))));
  vec2 loopPos = mix(a, b, top);
  float turn = atan(loopPos.y * 0.68, loopPos.x + 0.0001);
  float twist = sin(13. * turn + h * 2.6);
  rope *= (0.77 + 0.23 * smoothstep(-0.95, 0.05, twist)) * (1. - 0.6 * smoothstep(0.42, 0.96, abs(h)));
  return vec4(inked(rope, d * 4.), fillw(d, 0.11));
}`,
});
