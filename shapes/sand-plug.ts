import { defineShape } from '../core/define.ts';

/** A bed of grains in a tapered throat. The centre drains first, leaving two shoulders. */
export const sandPlug = defineShape({
  name: 'sand-plug',
  about: 'A stratified sand bank with a rough crest and a draining central channel.',
  params: { level: 0.7, drain: 0, grain: 0.05, tilt: 0, neck: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y + 0.84);
  float x = abs(q.x);
  float slope = 0.94 * x;
  float crest = p_level - slope * 0.52 + p_tilt * q.x - 0.32 * pow(x, 5.0);
  float hollow = p_drain * (1.58 + 0.84 * exp(-12.0 * x * x) - 0.75 * x);
  float strata = q.y + slope * 0.3 - p_tilt * q.x + hollow;
  vec2 sand = vec2(q.x, strata) / p_grain + 23.0 * PLAY;
  sand.x += 0.5 * mod(floor(sand.y), 2.0);
  float id = hash21(floor(sand));
  float grit = p_grain * (id - 0.5);
  float bottom = max(-q.y, (x - p_neck) * 1.14 - q.y);
  float d = max(bottom, q.y - crest + hollow) + grit;
  float seam = sin(17.0 * strata + 2.3 * sin(q.x * 5.0 + PLAY * 4.0));
  float surface = smoothstep(-0.14, -0.025, q.y - crest + hollow);
  float light = 0.48 + 0.17 * seam - 0.26 * q.x + 0.32 * surface;
  vec3 body = mix(c1, c0, clamp(light + 0.55 * (id - 0.5), 0.0, 1.0));
  float fleck = length(fract(sand) - vec2(0.4, 0.55)) - 0.35;
  vec3 pebble = mix(c1, c2, step(0.38, id));
  body = mix(body, pebble, fillw(fleck * p_grain, p_grain) * (0.4 + 0.6 * id));
  return vec4(inked(body, d), fillw(d, 0.13));
}`,
});
