import { defineShape } from '../core/define.ts';

export const activeHit = defineShape({
  name: 'active-hit-band',
  about: 'Inset capsule under the latest hit, with bright end caps and a recessed centre.',
  params: { ratio: 2.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(p_ratio, 1.0);
  float d = length(vec2(max(0.0, q.x - p_ratio + 1.0), q.y)) - 0.92;
  float cap = smoothstep(p_ratio - 0.66, p_ratio - 0.43, q.x);
  vec3 face = mix(c0 * 0.37, c0, cap);
  return vec4(inked(face, d * 2.0), fillw(d, 0.32));
}`,
});

/** The tip stays at the origin as the rounded top makes room for the next hit. */
export const hitBalloon = defineShape({
  name: 'hit-balloon',
  about: 'A plump speech balloon with an offset tapered tail and a bevel along the lip.',
  params: { halfSpan: 1.2, height: 2, tail: 0.44, lean: 0.3, rim: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float w = p_halfSpan;
  float h = p_height * 0.5;
  float r = min(w * 0.49, h * 0.83);
  vec2 q = uv * vec2(w + 0.09, h + p_tail * 0.5 + 0.09);
  q.y += h + p_tail * 0.5;
  vec2 box = abs(q - vec2(0.0, h + p_tail)) - vec2(w - r, h - r);
  float body = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - r;
  float slope = p_lean / p_tail;
  float flare = 0.235 * w / p_tail;
  float left = (slope - flare) * q.y - q.x;
  float right = q.x - (slope + flare) * q.y;
  float tip = max(left / length(vec2(1.0, slope - flare)), right / length(vec2(1.0, slope + flare)));
  float d = min(body, max(tip, q.y - p_tail - 0.15));
  float high = clamp((q.y - p_tail) / p_height, 0.0, 1.0);
  vec3 face = c0 * (0.29 + 0.27 * high);
  vec3 rim = mix(c1, c2, smoothstep(0.45, 0.95, high - q.x * 0.17));
  vec3 paint = mix(face, rim, fillw(-d - p_rim, 0.14));
  return vec4(inked(paint, d), fillw(d, 0.25));
}`,
});
