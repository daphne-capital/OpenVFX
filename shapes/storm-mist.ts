import { defineShape } from '../core/define.ts';

/** A shallow bank seen from the side. The rolling noise travels a closed orbit. */
export const stormMist = defineShape({
  name: 'storm-mist',
  about: 'Wind-combed mist with ragged crests and two pockets of light under the vapour.',
  params: { phase: 0, drift: 1, curls: 4, density: 1, west: 0, east: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = U * 6.2831853 + p_phase;
  vec2 orbit = vec2(sin(a), cos(a)) * p_drift;
  vec2 q = vec2(uv.x * p_curls, uv.y * 1.75) + vec2(p_phase, PLAY * 11.0);
  float roll = vnoise(q + orbit * vec2(0.86, 0.48));
  float wisp = vnoise(q * vec2(2.1, 3.4) - orbit + roll * 1.45);
  float grain = vnoise(4.1 * q + vec2(wisp, roll) * 2.4 + orbit.yx);
  float cloud = 0.54 * roll + 0.31 * wisp + 0.15 * grain;
  float edge = 1.0 - smoothstep(0.55, 0.98, abs(uv.x));
  float crest = (0.14 + 0.76 * roll + 0.31 * (wisp - 0.5)) * edge;
  float base = 0.055 * sin(uv.x * 11.0 + a) + 0.075 * (grain - 0.5);
  float d = abs(uv.y + 0.30 - crest * 0.37 - base) - crest * 0.65;
  d = max(d + 0.08 * (0.5 - grain), abs(uv.x) - 0.93);
  float light = p_west * exp(-8.0 * (uv.x + 0.29) * (uv.x + 0.29))
              + p_east * exp(-9.0 * (uv.x - 0.29) * (uv.x - 0.29));
  float ridge = smoothstep(0.29, 0.76, cloud + 0.26 * uv.y);
  vec3 col = mix(c0, c1, ridge);
  col = mix(col, c2, clamp(light * (0.49 + cloud), 0.0, 1.0));
  if (EDGE < 0.2) {
    float cut = d + 0.18 * (1.0 - p_density) + 0.12 * (0.5 - cloud);
    return vec4(inked(col, cut * 1.8), fill(cut));
  }
  float vapour = (1.0 - smoothstep(-0.37, 0.21, d)) * edge;
  return vec4(col, clamp(vapour * (0.20 + 0.83 * cloud + light * 0.22) * p_density, 0.0, 1.0));
}`,
});
