import { defineShape } from '../core/define.ts';

/** Local x follows the thread. Each little barrel has a pressed lip around its bore. */
export const clayBead = defineShape({
  name: 'clay-bead',
  about: 'Hand-rolled clay with a recessed threading hole, contrasting slip bands and fired speckles.',
  params: { bore: 0.19, band: 0.1, grain: 0.5, lightX: 0, lightY: 1, side: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_side, 1.0);
  vec2 clay = q + vec2(7.0, 3.0) * SEED;
  float fleck = vnoise(clay * 17.0);
  float dent = vnoise(clay * 3.5) - 0.5;
  vec2 a = abs(q);
  float d = pow(pow(a.x, 2.65) + pow(a.y, 2.65), 1.0 / 2.65) - 0.88 + 0.045 * dent;
  float light = dot(uv, vec2(p_lightX, p_lightY));
  float stripe = abs(q.x + 0.21 + 0.13 * q.y * q.y + 0.035 * dent);
  vec3 clayTone = mix(c0, c2, 0.11 * (1.0 - p_side));
  float sash = fillw(stripe - (0.14 + p_band), 0.24);
  float trim = fillw(abs(stripe - (0.23 + p_band)) - 0.029, 0.06);
  vec3 slip = mix(clayTone, c1, max(sash, trim));
  float diffuse = clamp(0.73 + light * 0.39 - 0.17 * dot(q,q), 0.34, 1.0);
  vec3 paint = mix(slip * diffuse, c2, 0.30 * smoothstep(0.15, 0.83, light));
  paint *= 1.0 + p_grain * (0.13 * dent - 0.32 * smoothstep(0.74, 0.92, fleck));
  vec2 port = vec2((q.x - 0.61 + 0.14 * q.y * q.y) * 1.43, q.y);
  float lip = length(port) - p_bore;
  paint = mix(paint, mix(c0, c2, 0.29), fillw(lip - 0.049, 0.15));
  paint = mix(paint, c0 * 0.16, fillw(lip, 0.12));
  float thread = max(abs(q.y) - p_bore * 0.38, 0.60 - q.x);
  paint = mix(paint, c2, fillw(thread, 0.08));
  return vec4(inked(paint, d), fillw(d, 0.45));
}`,
});
