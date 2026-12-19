import { defineShape } from '../core/define.ts';

/** A sleeping face lit from one side. The same ragged edge cuts through every feature. */
export const fadingVisage = defineShape({
  name: 'fading-visage',
  about: 'A tapered face with closed eyelids that crumbles from the chin to the brow.',
  params: { erosion: 0, grain: 9, salt: 0, relief: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = abs(uv.x);
  float jaw = smoothstep(0.12, 0.88, -y);
  float side = 0.66 - 0.225 * jaw;
  float rim = (length(vec2(x / side, (y - 0.02) / 0.89)) - 1.0) * 0.68;
  vec2 samplePos = uv * p_grain + vec2(p_salt, 3.7);
  float ash = 0.64 * vnoise(samplePos) + 0.36 * vnoise(samplePos * 2.8);
  float boundary = 2.95 * p_erosion - 1.48 - y + 0.22 * uv.x + 0.83 * (ash - 0.5);
  float cut = max(rim, boundary);

  // Soft planes across the cheekbone, narrow chin and one side of the nose.
  float cheek = x + 0.31 * y - 0.35 + 0.115 * cos(7.0 * y);
  float light = 0.68 - 0.48 * uv.x - 0.32 * smoothstep(-0.07, 0.07, cheek);
  light += 0.17 * smoothstep(0.08, 0.56, y);
  float bridge = 0.048 + 0.095 * smoothstep(0.14, 0.25, -y);
  float nose = max(x - bridge, abs(y + 0.07) - 0.19);
  light += fillw(nose, 0.13) * (0.24 - 0.68 * smoothstep(-0.02, 0.02, uv.x));
  vec3 paint = mix(c1, c0, clamp(light, 0.0, 1.0));

  // Curved lashes and arched brows taper into the temples.
  float eyeX = (x - 0.288) / 0.193;
  float arch = eyeX * eyeX;
  float lid = max(abs(y + 0.035 - 0.068 * arch - 0.017 * eyeX) - 0.029 * (1.13 - 0.56 * arch), x - 0.49);
  lid = max(lid, 0.091 - x);
  float brow = max(abs(y - 0.226 + 0.064 * arch - 0.03 * eyeX) - 0.038 + 0.022 * arch, abs(x - 0.288) - 0.212);
  float mouth = max(abs(y + 0.448 - 0.52 * x * x) - 0.025 + 0.52 * x * x, x - 0.2);
  float nostril = length(vec2(x - 0.087, (y + 0.267) * 1.65)) - 0.031;
  float features = min(min(lid, brow), min(mouth, nostril));
  paint = mix(paint, c1 * 0.28, fillw(features, 0.08));
  float gem = 0.95 * x + 0.5 * abs(y - 0.435) - 0.079;
  float lip = max(abs(y + 0.508) - 0.017, x - 0.083);
  float lash = max(abs(y - 0.024 - 0.062 * arch - 0.017 * eyeX) - 0.016, abs(x - 0.288) - 0.143);
  float shine = min(min(gem, lip), lash);
  float edge = min(-boundary - 0.085, -rim - 0.063 * p_relief);
  paint = mix(paint, c2, fillw(min(shine, edge), 0.09));
  return vec4(inked(paint, cut * 1.65), fillw(cut, 0.21));
}`,
});
