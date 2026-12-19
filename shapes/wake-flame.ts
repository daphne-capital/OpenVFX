import { defineShape } from '../core/define.ts';

/** The blunt end leads; two folds trail back along the edges of the hot centre. */
export const wakeFlame = defineShape({
  name: 'wake-flame',
  about: 'A swept flame with a round nose and a flickering split tail.',
  params: { sway: 0.46, speed: 2.7, width: 0.46 },
  glsl: `vec4 shape(vec2 uv) {
  float phase = T * p_speed * 6.283185 + PLAY * 6.283185;
  float h = clamp((uv.y + 0.69) / 1.41, 0.0, 1.0);
  float bend = p_sway * h * (0.27 * sin(7.0 * h - phase) + 0.09 * sin(15.0 * h - phase * 1.5));
  float x = (uv.x - bend) / p_width;
  float ripple = sin(11.0 * h - phase + 2.5 * x);
  float nose = length(vec2(uv.x - bend, (uv.y + 0.28) * 0.93)) - p_width * 0.84;
  float fin = abs(x + 0.19 * h * ripple) - (1.0 - h) * (1.02 + 0.18 * ripple);
  float fork = abs(x - 0.58 + 0.29 * h) - 0.31 * (1.0 - h);
  float tails = max(min(fin * p_width, max(fork * p_width, uv.y - 0.43)), max(-0.33 - uv.y, uv.y - 0.72));
  float d = min(nose, tails);
  float heat = -d + 0.065 * ripple - h * 0.17;
  vec3 rgb = mix(c2, c1, smoothstep(-0.07, 0.08, heat));
  rgb = mix(rgb, c0, smoothstep(0.11, 0.23, heat));
  return vec4(inked(rgb, d), fillw(d, 0.42));
}`,
});
