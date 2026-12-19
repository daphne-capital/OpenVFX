import { defineShape } from '../core/define.ts';

/** The line is tied through the little ring above the stem. Clip in world-up
 * coordinates so that the surface stays level as the float leans. */
export const fishingFloat = defineShape({
  name: 'fishing-float',
  about: 'A lacquered fishing bobber with a curved belt, stem and eye above the water.',
  params: { lean: 0, water: -0.2 },
  glsl: `vec4 shape(vec2 uv) {
  uv *= 1.18;
  float c = cos(p_lean), s = sin(p_lean);
  vec2 q = vec2(c*uv.x + s*uv.y, c*uv.y - s*uv.x);
  vec2 ball = q * vec2(1.0, 0.91);
  float body = length(ball) - 0.48;
  float stem = length(q - vec2(0.0, clamp(q.y, 0.44, 0.76))) - 0.067;
  float eye = abs(length(q - vec2(0.0, 0.86)) - 0.089) - max(0.032, PIXEL * 0.54);
  float surface = p_water + 0.055 * uv.x * uv.x;
  float d = max(surface - uv.y, min(body, min(stem, eye)));
  float belt = q.y - 0.58 * q.x * q.x;
  vec3 paint = mix(c1, c0, smoothstep(-0.02, 0.02, belt));
  paint = mix(paint, c2, fillw(abs(belt - 0.01) - 0.082, 0.12));
  float shade = smoothstep(0.24, 0.56, length(ball - vec2(-0.11, 0.13)));
  paint = mix(paint, c1, 0.42 * shade);
  float glint = length((q - vec2(-0.19, 0.29)) * vec2(1.35, 0.87)) - 0.084;
  paint = mix(paint, c2, fillw(glint, 0.08));
  vec3 fitting = mix(c1, c2, fillw(abs(q.y - 0.63) - 0.046, 0.1));
  fitting = mix(fitting, c0, smoothstep(0.72, 0.77, q.y));
  paint = mix(paint, fitting, smoothstep(0.49, 0.53, q.y));
  return vec4(inked(paint, d * 1.8), fillw(d, 0.32));
}`,
});
