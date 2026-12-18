import { defineShape } from '../core/define.ts';

export const heldSpectator = defineShape({
  name: 'held-spectator',
  about: 'A waist-up spectator with independently bent arms, cuffed sleeves and a striped jersey.',
  params: { left: 0.7, right: 0.5, lean: 0, reach: 1, build: 1, trim: 0, reveal: 1 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 1.38 * (1.0 - p_reveal));
  vec2 neck = vec2(p_lean, 0.0);
  vec2 face = q - neck - vec2(p_lean * 0.42, 0.222);
  float head = length(face * vec2(1.0, 0.89)) - 0.152 * p_build;
  float body = limb(q, vec2(0.0, -0.43), neck - vec2(0.0, 0.118)) - 0.202 * p_build;
  body = max(body, -q.y - 0.50);
  float d = min(body, min(head, limb(q, neck, neck + vec2(0.0, 0.16)) - 0.075));
  float stripe = abs(q.y + 0.29 + p_trim * q.x * 0.42) - 0.046;
  vec3 cloth = mix(c0, c1, fillw(stripe, 0.06));
  vec3 rgb = mix(cloth, c2, smoothstep(-0.02, 0.025, q.y));
  for (int i = 0; i < 2; i++) {
    float side = i == 0 ? -1.0 : 1.0;
    float lift = i == 0 ? p_left : p_right;
    vec2 shoulder = neck + vec2(side * 0.135, -0.105);
    vec2 elbow = shoulder + vec2(side * (0.19 + 0.08 * sin(lift * 3.14)), (lift - 0.46) * 0.51 * p_reach);
    float turn = 3.1 * lift - 1.42;
    vec2 hand = elbow + p_reach * vec2(side * 0.11 * cos(turn), 0.34 * sin(turn));
    float sleeve = limb(q, shoulder, elbow) - 0.084 * p_build;
    float wrist = limb(q, elbow, hand) - 0.055 * p_build;
    float fist = length(q - hand) - 0.101 * p_build;
    float arm = min(wrist, fist);
    rgb = mix(rgb, c2, fillw(arm, 0.09));
    rgb = mix(rgb, c0, fillw(sleeve, 0.09));
    d = min(d, min(sleeve, arm));
  }
  d = max(d, -uv.y - 0.50);
  return vec4(inked(rgb, d * 3.0), fillw(d, 0.115));
}`,
});

export const suspendedBeat = defineShape({
  name: 'suspended-beat',
  about: 'A pair of pause strokes bracketed by two opposing ticks of a clock.',
  params: { lock: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float bar = length(vec2(q.x - 0.195, max(0.0, q.y - 0.33))) - 0.104;
  float tick = abs(q.x - (0.55 + 0.21 * (1.0 - p_lock))) + q.y * 0.64 - 0.117;
  float d = min(bar, tick);
  return vec4(inked(mix(c0, c1, step(tick, bar)), d * 1.9), fillw(d, 0.17));
}`,
});
