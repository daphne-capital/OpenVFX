import { defineShape } from '../core/define.ts';

/** A rolling parcel of smoke. Its texture follows the parcel across loop boundaries. */
export const shearPuff = defineShape({
  name: 'shear-puff',
  about: 'Wind rolls one scalloped edge into the next and tears holes in the thinning smoke.',
  params: { roll: 0, salt: 0, ash: 0, fray: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = rot2(p_roll) * uv;
  vec2 drift = vec2(p_salt, PLAY * 13.0 - p_roll * 0.32);
  float grain = fbm(p * 3.6 + drift);
  float lobes = vnoise(p * 2.7 + drift * 0.73 + grain * 0.52);
  float rim = length(uv) - 0.64 + (0.5 - lobes) * 0.42 + (0.5 - grain) * 0.29;
  float d = max(rim, p_fray - grain - 0.16 * lobes);
  float light = 0.47 + dot(uv, vec2(-0.29, 0.48)) + (grain - 0.5) * 0.86 + (lobes - 0.5) * 0.32;
  float feather = 0.035 + EDGE * 0.32;
  vec3 tint = mix(c1, c0, smoothstep(0.35 - feather, 0.35 + feather, light));
  tint = mix(tint, c2, smoothstep(0.68 - feather, 0.68 + feather, light));
  float grey = tint.r * 0.24 + tint.g * 0.63 + tint.b * 0.13;
  tint = mix(tint, vec3(grey), p_ash) * (0.62 + 0.38 * clamp(light, 0.0, 1.0));
  return vec4(inked(tint, d), fill(d));
}`,
});
