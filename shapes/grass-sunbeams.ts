import { defineShape } from '../core/define.ts';

/** A gap between leaves projects a wide shaft and a sliver through an adjacent gap. */
export const meadowShaft = defineShape({
  name: 'meadow-shaft',
  about: 'A slanting shaft with a split edge, a soft crown and a bright foot.',
  params: { lean: 0.52, width: 0.18, opening: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = uv.y * 0.5 + 0.5;
  float x = uv.x + uv.y * p_lean;
  float tip = smoothstep(0.0, 0.11, h) * (1.0 - smoothstep(0.65, 1.0, h));
  float w = p_width * (1.08 - 0.43 * h) * p_opening;
  float profile = EDGE < 0.2 ? tip : 1.0;
  float mainD = abs(x) - w * profile * 0.69;
  float sideD = abs(x - w * 1.1) - w * 0.16 * profile;
  float d = min(mainD, sideD);
  float strength = fillw(d, 0.11);
  if (EDGE > 0.2) {
    strength = (0.54 * strength + 0.32 * halo(max(d, 0.0), w * 0.75 + 0.001))
             * tip * (1.0 - h * 0.57) * p_opening;
  }
  vec3 ray = mix(c0, c1, smoothstep(0.2, 0.94, h));
  ray = mix(ray, c2, 0.83 * (1.0 - smoothstep(0.11, 0.42, h)));
  return vec4(ray, strength);
}`,
});
