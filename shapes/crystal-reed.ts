import { defineShape } from '../core/define.ts';

export const crystalReed = defineShape({
  name: 'crystal-reed',
  about: 'A narrow prismatic stalk with a pointed crown and a bright zigzag break.',
  params: { split: 0, joint: 0.4, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y * 0.5 + 0.5;
  float x = uv.x;
  float seam = p_joint + 0.065 * x - 0.11 * abs(x + 0.14);
  float side = abs(x) - (0.53 + y * 0.29);
  float tip = y - 0.98 + 0.20 * abs(x + 0.12);
  float d = max(side, max(tip, 0.02 - y) * 2.0);
  float cut = y - seam;
  float gap = p_split * 0.8;
  d = max(d, min(cut + 0.04 * gap, gap - cut) * 2.0 - 0.12 * (1.0 - smoothstep(0.0, 0.08, p_split)));
  float ridge = x + 0.24 - y * 0.36;
  vec3 col = mix(c1, c0, step(0.0, ridge));
  col = mix(col, c2, step(0.39, x) * 0.8);
  col = mix(col, c2, step(0.72 + 0.10 * abs(ridge), y));
  col = mix(col, c0, step(0.83, y) * step(0.0, ridge));
  float line = 1.0 - smoothstep(0.02, 0.06, abs(ridge));
  float cutLight = 1.0 - smoothstep(0.008, 0.034, abs(cut));
  float sweep = 1.0 - smoothstep(0.012, 0.073, abs(y - p_gleam + 0.055 * x));
  col = mix(col, c2, max(line * 0.75, max(cutLight, sweep)));
  return vec4(inked(col, d), fillw(d, 0.1));
}`,
});
