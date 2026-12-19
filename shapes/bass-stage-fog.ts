import { defineShape } from '../core/define.ts';

/** The fog rolls back into itself just behind the advancing lip. */
export const fogRoll = defineShape({
  name: 'bass-fog-roll',
  about: 'A low bank of stage fog with a lit, overturning front and a trailing skirt.',
  params: { side: 1, age: 0, turn: 1, grain: 1, seed: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side, uv.y) * 1.12;
  vec2 pivot = vec2(0.26, 0.12);
  vec2 ray = q - pivot;
  float r = length(ray);
  float twist = p_turn * (1.0 - smoothstep(0.0, 0.78, r));
  vec2 roll = rot2(twist) * ray + pivot;
  vec2 samplePos = roll * vec2(3.3, 2.3) + vec2(p_seed - 0.65 * p_age, p_seed * 0.33 - p_age);
  float fringe = fbm(q * vec2(4.4, 2.8) + vec2(p_seed * 0.53 - p_age, -p_age * 0.7)) - 0.48;
  float cloud = mix(fbm(samplePos) - 0.48, fringe, 0.38);
  float eddy = vnoise(samplePos * 2.3 + vec2(1.7, 0.6)) - 0.5;
  float body = length((q - vec2(0.21, 0.07)) * vec2(1.14, 1.02)) - 0.6;
  float skirt = length((q + vec2(0.17, 0.23)) * vec2(0.7, 1.42)) - 0.48;
  float shoulder = length((q + vec2(0.28, -0.08)) * vec2(1.05, 1.1)) - 0.4;
  float d = min(min(body, skirt), shoulder) - p_grain * (0.32 * cloud + 0.37 * fringe + 0.12 * eddy);
  d = max(d, -q.y - 0.56 - 0.12 * cloud);
  d = max(d, (max(abs(q.x), abs(q.y)) - 0.96) * 3.5);
  float fold = 0.45 + 0.58 * q.y + 0.87 * cloud + 0.27 * eddy + 0.15 * sin(roll.y * 9.0 + cloud * 4.0);
  float soft = 0.045 + EDGE * 0.24;
  vec3 col = mix(c2, c1, smoothstep(0.31 - soft, 0.31 + soft, fold));
  col = mix(col, c0, smoothstep(0.7 - soft, 0.7 + soft, fold));
  float mist = smoothstep(-0.18, 0.36, -d + cloud * 0.45) * (1.0 - smoothstep(0.81, 1.03, max(abs(q.x), abs(q.y))));
  return vec4(inked(col, d), mix(fillw(d, 0.85), mist, EDGE));
}`,
});
