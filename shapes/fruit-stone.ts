import { defineShape } from '../core/index.ts';

// A pointed, furrowed endocarp. Both cut edges use the same fracture in pit space.
export const fruitStone = defineShape({
  name: 'fruit-stone',
  about: 'Two fluted pit valves with a toothed split, or the smooth kernel inside.',
  params: { kernel: 0, opening: 0, tilt: 0, breadth: 0.65, shrink: 1, grain: 1 },
  glsl: `float fracture(float y) {
    float t = 2.55 * y + 0.14 + 0.09 * sin(7.0 * y + PLAY);
    return (0.055 * (abs(fract(t) - 0.5) * 4.0 - 1.0) + 0.034 * sin(8.0 * y + PLAY * 4.0)) * (1.0 - y * y);
  }
  vec4 shape(vec2 uv) {
    if (p_kernel > 0.5) {
      vec2 k = uv / vec2(0.58 - 0.14 * uv.y, 0.89);
      k.x += 0.16 * k.y * k.y;
      float d = length(k) - 0.94;
      float line = abs(k.x + 0.23 - 0.13 * k.y * k.y);
      vec3 flesh = mix(c1, c0, 1.0 - smoothstep(0.50, 0.90, length(k + vec2(0.19, -0.12))));
      flesh = mix(flesh, c2, fillw(line - 0.065 + 0.13 * k.y * k.y, 0.08));
      return vec4(inked(flesh, d), fillw(d, 0.4));
    }
    vec2 pt = uv * 1.92;
    float h = pt.y / 0.88;
    float seam = fracture(h);
    float side = pt.x < seam ? -1.0 : 1.0;
    vec2 q = vec2(side * pt.x - p_opening, pt.y + 0.16 * p_opening);
    float a = p_tilt * (1.0 + 0.12 * side);
    float pivot = 0.46 * p_breadth;
    q.x -= pivot;
    q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q / max(0.001, p_shrink);
    q.x += pivot;
    float y = q.y / 0.88;
    float halfWidth = p_breadth * (1.0 - 0.24 * y - 0.18 * y * y);
    float cut = side * fracture(clamp(y, -1.0, 1.0)) - q.x;
    float x = q.x / max(0.14, halfWidth);
    float ridge = length(vec2(x, y));
    float phase = 25.0 * ridge + 2.3 * sin(5.0 * y + side) + side * 1.3;
    float lines = sin(phase + 0.7 * sin(13.0 * y));
    float dents = sin(16.0 * y + 7.0 * x + 4.0 * side + PLAY * 5.0);
    float hull = (ridge - 1.0) * 0.62 + 0.016 * dents;
    float d = max(hull, cut);
    float grain = smoothstep(-0.4, 0.35, lines + 0.55 * dents);
    float face = clamp(0.53 + 0.20 * y - 0.15 * side + 0.41 * p_grain * (grain - 0.5), 0.0, 1.0);
    vec3 shell = mix(c1, c0, face);
    float rim = fillw(-cut - 0.095, 0.09);
    float flutes = smoothstep(0.78, 0.96, lines) * smoothstep(-0.1, 0.6, dents);
    shell = mix(shell, c2, max(rim, flutes * 0.65));
    return vec4(inked(shell, d), fillw(d, 0.28));
  }`,
});
