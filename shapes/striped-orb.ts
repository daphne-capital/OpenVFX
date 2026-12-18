import { defineShape } from '../core/define.ts';

/** The depth term bends each band over the front of the ball, not across its silhouette. */
export const stripedOrb = defineShape({
  name: 'striped-orb',
  about: 'A polished orb with rolling bands and a narrow reflected rim.',
  params: { bands: 3, tilt: 0.5, roll: 0, shade: 0.08, widthRatio: 0.44 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.9;
  float radius = length(q);
  float z = sqrt(max(0.0, 1.0 - dot(q,q)));
  float latitude = dot(q, vec2(-sin(p_tilt), cos(p_tilt))) + 0.32 * z;
  float stripe = abs(fract(0.5 * latitude * p_bands + p_roll) - 0.5) - 0.5 * p_widthRatio;
  float mask = fillw(1.8 * stripe / p_bands, 0.13);
  float key = clamp(dot(q,vec2(-0.38,0.52)) + 0.74*z, 0.0, 1.0);
  vec3 paint = mix(c0, c1 * p_shade, mask) * (0.46 + 0.62 * key);
  float rim = smoothstep(0.80,0.98,radius) * (0.45 + 0.34 * q.x);
  vec2 spot = q - vec2(-0.32,0.45);
  float glint = fillw(length(vec2(spot.x + 0.5*spot.y,1.6*spot.y)) - 0.19, 0.12);
  vec3 gloss = mix(paint, c2, max(glint,rim));
  float d = length(uv) - 0.9;
  return vec4(inked(gloss,d), fillw(d,0.3));
}`,
});
