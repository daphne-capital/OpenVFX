import { defineShape } from '../core/define.ts';

export const duskPearl = defineShape({
  name: 'dusk-pearl',
  about: 'Round light with a cool rim and a pool of colour that drains from the bottom up.',
  params: { light: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.67;
  float r = length(q);
  float z = sqrt(max(0.0, 1.0 - dot(q, q)));
  float key = dot(vec3(q, z), vec3(-0.42, 0.53, 0.72));
  float pool = smoothstep(0.04, 0.88, key + p_light - 0.98);
  float rim = smoothstep(0.67, 0.98, r) * (0.65 - 0.32 * q.y);
  if (EDGE < 0.2) {
    pool = floor(pool * 3.0 + 0.5) / 3.0;
    rim = step(0.48, rim);
  }
  vec3 rgb = mix(mix(c1, c0, pool), c2, clamp(rim, 0.0, 1.0));
  float spec = length(q - vec2(-0.34, 0.39)) - 0.25 * p_light;
  rgb = mix(rgb, c2, p_light * fillw(spec, 0.23));
  float d = length(uv) - 0.67;
  return vec4(inked(rgb * (0.42 + 0.58 * p_light), d), fillw(d, 0.55));
}`,
});
