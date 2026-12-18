import { defineShape } from '../core/define.ts';

/** Side view, with the wrist at x = .32. The long folds terminate at the sewn hem. */
export const giSleeve = defineShape({
  name: 'gi-sleeve',
  about: 'A bunched cotton sleeve pulled tight behind a closed fist, with a double stitched cuff.',
  params: { slack: 0.5, opening: 1, bend: 0.1 },
  glsl: `float giBox(vec2 q, vec2 halfSize, float r) {
  vec2 d = abs(q) - halfSize + r;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float f = clamp((x + 0.96) / 1.28, 0.0, 1.0);
  float y = uv.y - p_bend * f * f;
  float wave = sin(12.0 * f + 2.2 * p_slack) * (1.0 - f);
  float v = (y + p_slack * (0.13 * sin(4.5 * f) + 0.07 * wave)) / p_opening;
  float hem = x - 0.305 + 0.085 * v + 0.065 * v * v;
  float top = 0.49 - 0.16 * f + 0.065 * wave + 0.055 * smoothstep(0.76, 0.98, f);
  float bottom = 0.64 - 0.25 * f + 0.07 * wave + 0.15 * smoothstep(0.71, 1.0, f);
  float cloth = max(max(v - top, -bottom - v), max(hem, -0.94 - x + 0.11 * v * v));
  float fold = v + 0.11 + 0.13 * f - 0.075 * wave;
  float ridge = v - 0.26 + 0.13 * f + 0.045 * wave;
  vec3 dye = mix(c1, c0, smoothstep(-0.035, 0.014, fold));
  dye = mix(dye, c1, fillw(abs(ridge) - 0.12 * (1.0 - f), 0.2));
  dye = mix(dye, c1, fillw(abs(fold - 0.13 - 0.14 * f) - 0.065 * f, 0.15));
  dye = mix(dye, c2, fillw(abs(v - top + 0.085) - 0.045 * (1.0 - f), 0.2));
  float rim = fillw(abs(hem + 0.159) - 0.11, 0.2);
  dye = mix(dye, mix(c1, c0, 0.16), rim);
  dye = mix(dye, c2, max(stroke(hem + 0.231, 0.036), stroke(hem + 0.142, 0.024)));
  float mouth = length(vec2((hem + 0.012) * 4.6, (v + 0.07) * 1.15)) - 0.49;
  dye = mix(dye, c1 * 0.6, fillw(mouth, 0.18));
  float sleeve = min(cloth, mouth);
  vec2 q = vec2(x, y);
  float hand = giBox(q - vec2(0.525, 0.018), vec2(0.24, 0.175), 0.055);
  hand = min(hand, giBox(q - vec2(0.716, 0.045), vec2(0.199, 0.245), 0.065));
  float fingers = 1.0;
  for (int i = 0; i < 4; i++) {
    float j = float(i);
    fingers = min(fingers, giBox(q - vec2(0.85 - 0.009 * j * j, 0.236 - 0.127 * j), vec2(0.114, 0.073), 0.048));
  }
  vec2 t = q - vec2(0.658, -0.12);
  float thumb = giBox(vec2(0.91*t.x - 0.414*t.y, 0.414*t.x + 0.91*t.y), vec2(0.163, 0.087), 0.064);
  float fist = min(min(hand, fingers), thumb);
  vec3 skin = mix(c1, c2, smoothstep(-0.125, -0.08, y - 0.23 * (x - 0.6)));
  skin = mix(skin, c1, stroke(fingers, 0.024) * smoothstep(0.77, 0.87, x));
  skin = mix(skin, c2, fillw(thumb, 0.15));
  skin = mix(skin, c1, stroke(thumb, 0.024));
  float d = min(sleeve, fist);
  vec3 rgb = mix(dye, skin, fillw(fist, 0.2));
  return vec4(inked(rgb, d), fillw(d, 0.35));
}`,
});
