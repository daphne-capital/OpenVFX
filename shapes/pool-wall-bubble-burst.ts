import { defineShape } from '../core/define.ts';

/** A clear film with a rolled lower lip and a pair of window reflections. */
export const poolAirLens = defineShape({
  name: 'pool-air-lens',
  about: 'A wobbling air pocket with a clear centre and two reflected lights.',
  params: { roll: 0, film: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.11 * uv.y, uv.x * uv.x - 0.24) * p_roll;
  float r = length(q);
  float width = p_film * (1.26 - 0.32 * q.y) + 0.035;
  float shell = abs(r - 0.75) - 0.5 * width;
  float crescent = max(abs(r - 0.49) - 0.115, length(q - vec2(-0.32,0.39)) - 0.26);
  float pin = length(q - vec2(0.1,0.49)) - 0.09;
  float light = min(crescent, pin);
  float bounce = max(abs(r - 0.64) - 0.045, length(q - vec2(0.35,-0.52)) - 0.31);
  float d = min(shell, min(light, bounce));
  vec3 film = mix(c1, c0, smoothstep(-0.65, 0.52, q.y - 0.48*q.x));
  float reflected = max(fillw(light,0.12), fillw(bounce,0.08));
  film = mix(film, c2, max(reflected, 0.38*smoothstep(0.18, 0.76, q.y)));
  float body = fillw(r - 0.71, 0.32) * EDGE * 0.24;
  return vec4(inked(film, 2.1*d), max(body,fillw(d,0.19)));
}`,
});
