import { defineShape } from '../core/define.ts';

// Local x increases from the break towards the wall fitting on either half.
export const shelfPlank = defineShape({
  name: 'shelf-plank',
  about: 'A torn shelf end with a bevel, grain, a knot and a triangular wall brace.',
  params: { side: 1, split: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = p_side * uv.x;
    float y = uv.y;
    float tooth = abs(fract((y + 0.16) * 6.5) - 0.5) * 2.0;
    float cut = -0.8 + p_split * (0.24 * tooth - 0.075 + 0.05 * sin(y * 45.0));
    float edge = 0.88 - 0.33 * max(0.0, y - 0.16);
    float board = max(max(cut - x, x - edge), max(-0.14 - y, y - 0.44));
    float post = max(abs(x - 0.58) - 0.078, abs(y + 0.46) - 0.40);
    float strut = max(abs(y + 1.18 * x + 0.026) - 0.087, abs(x - 0.32) - 0.248);
    float brace = min(post, strut);
    float d = min(board, brace);
    float knot = length(vec2((x - 0.27 * p_side) * 0.53, y - 0.015));
    float wave = y + 0.018 * sin(10.0 * x + p_side) + 0.084 * exp(-11.0 * knot);
    float grain = smoothstep(0.56, 0.98, sin(68.0 * wave + 1.3 * sin(4.0 * x)));
    vec3 wood = mix(c0, c1, 0.46 * grain + 0.42 * (1.0 - smoothstep(0.024, 0.055, knot)));
    wood = mix(wood, c1, 1.0 - smoothstep(-0.12, -0.069, y));
    wood = mix(wood, mix(c0, c2, 0.66 + 0.23 * grain), smoothstep(0.15, 0.17, y));
    wood = mix(wood, c2, 1.0 - smoothstep(0.012, 0.047, abs(y - 0.16)));
    wood = mix(wood, c2, p_split * (1.0 - smoothstep(0.006, 0.078, x - cut)));
    float pin = length(vec2((x - 0.58) * 1.5, y + 0.67));
    vec3 fitting = mix(c1, c2, 1.0 - smoothstep(0.028, 0.055, pin));
    return vec4(inked(mix(wood, fitting, smoothstep(-0.02, 0.01, board)), d), fillw(d, 0.24));
  }`,
});
