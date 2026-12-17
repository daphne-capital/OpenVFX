import { defineShape } from '../core/define.ts';

export const meadowLight = defineShape({
  name: 'meadow-light',
  about: 'A pool of light with a hot centre and a tint that cools from the edge inward.',
  params: { cool: 0, focus: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float cooling = smoothstep(0.08, 1.0, p_cool * (0.98 + 0.6 * r));
  vec3 hue = mix(c0, c1, cooling);
  float d = r - p_focus;
  float hot = fillw(d, p_focus);
  if (EDGE < 0.2) {
    float rays = pow(abs(sin(atan(uv.y, uv.x + 0.0001) * 6.0)), 5.0);
    float rim = r - 0.48 - 0.22 * rays;
    vec3 rgb = hue * (0.72 + 0.28 * fill(r - 0.36));
    return vec4(inked(mix(rgb, c2, hot), rim), fill(rim));
  }
  float haze = pow(max(0.0, 1.0 - r), 1.9);
  return vec4(mix(hue, c2, hot * 0.92), max(haze, hot));
}`,
});
