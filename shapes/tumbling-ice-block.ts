import { defineShape } from '../core/define.ts';

/** Two upright faces and a cap. The near corner travels as the block rolls. */
export const iceBlock = defineShape({
  name: 'tumbling-ice-block',
  about: 'A bevelled block with slanting reflections and a fork that splits its front face.',
  params: { corner: 0.16, split: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float side = step(p_corner, x);
  float span = 0.72 - mix(-p_corner, p_corner, side);
  float f = abs(x - p_corner) / span;
  float lip = 0.03 + f * mix(0.25, 0.36, side);
  float rearSide = step(-p_corner, x);
  float back = 0.64 - abs(x + p_corner) / (0.72 + mix(-p_corner, p_corner, rearSide)) * mix(0.36, 0.25, rearSide);
  float base = lip - 0.76;
  float d = max(abs(x) - 0.72, max(uv.y - back, base - uv.y));
  d = max(d, abs(x) - 0.67 + max(base - uv.y, uv.y - back));
  float h = (uv.y - base) / 0.76;
  vec3 body = mix(c0, c1, 0.18 + 0.62 * side);
  body = mix(c1, body, smoothstep(-0.3, 0.8, h));
  float cut = h - 0.72 * f;
  body = mix(body, c0, 0.42 * step(cut, -0.16));
  float stripe = abs(x - 0.49 * uv.y + 0.23 - p_corner * 0.4);
  body = mix(body, c2, 0.58 * fillw(stripe - 0.074, 0.09));
  body = mix(body, c2, 0.36 * fillw(abs(stripe - 0.15) - 0.016, 0.04));
  vec3 cap = mix(c0, c2, 0.56 + 0.23 * step(x - uv.y, -0.45));
  vec3 col = mix(body, cap, step(lip, uv.y));
  float ridge = min(abs(lip - uv.y), max(abs(x - p_corner), uv.y - lip));
  col = mix(col, c2, 0.85 * fillw(ridge - 0.022, 0.06));
  col = mix(col, mix(c0, c2, 0.72), 0.82 * smoothstep(-0.085, -0.055, d));
  float fork = abs(x + 0.12 + 0.38 * uv.y - 0.14 * abs(fract(2.8 * uv.y) * 2.0 - 1.0));
  float tine = max(abs(uv.y + 0.22 + 0.54 * x), -x);
  float crack = max(min(fork, tine), 0.63 - 1.5 * p_split - uv.y);
  col = mix(col, c2, fillw(crack - 0.046, 0.06));
  col = mix(col, c1, fillw(crack - 0.019, 0.03));
  return vec4(inked(col, d), fill(d));
}`,
});

export const iceFlake = defineShape({
  name: 'tumbling-ice-flake',
  about: 'An asymmetric shard split by a polished ridge.',
  params: { width: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / p_width;
  float y = uv.y;
  float d = max(max(-x - 0.8 + 0.83 * y, x - 0.64 + 0.51 * y),
                max(-y - 0.65 - 0.36 * x, x - 0.86 - 0.94 * y));
  float ridge = x - 0.28 * y + 0.13;
  vec3 face = mix(c0, c1, step(0.0, ridge));
  face = mix(face, c2, 0.72 * fillw(abs(ridge) - 0.085, 0.12));
  face = mix(face, c2, 0.52 * step(y, -0.35 + 0.34 * x));
  return vec4(inked(face, d), fillw(d, 0.52));
}`,
});
