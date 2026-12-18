import { defineShape } from '../core/define.ts';

export const duskSky = defineShape({
  name: 'dusk-dial-sky',
  about: 'A sinking sun lights a graded sky and a narrow path on the water.',
  params: { sun: 0.25, height: 0.2, offset: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float rim = length(uv) - 0.83;
  vec2 sun = uv - vec2(p_offset, p_height);
  float d = length(sun) - p_sun;
  float sky = 1.0 - smoothstep(-0.17, 0.76, uv.y);
  vec3 col = mix(c1 * 0.76, c0, sky);
  col = mix(col, c2, 0.42 * halo(max(0.0, d), 0.25));
  col = mix(col, mix(c1, c0, 0.42), fillw(d - 0.012, 0.08));
  col = mix(col, mix(c0, max(c0, c2), 0.4 + 0.6 * smoothstep(-p_sun, p_sun, sun.y)), fillw(d, 0.09));
  float sea = -0.14 - uv.y;
  float lightPath = 1.0 - smoothstep(0.0, p_sun + 0.05, abs(sun.x + 0.047 * sin(48.0 * uv.y + p_phase)));
  float wave = 0.5 + 0.5 * cos(uv.y * 78.0 + p_phase);
  vec3 water = mix(c1 * (0.92 + 0.07 * wave), c0, 0.45 * exp(-5.0 * max(0.0, sea)));
  water = mix(water, c2, lightPath * smoothstep(0.3, 0.9, wave) * 0.8 * (1.0 - smoothstep(0.0, 0.56, sea)));
  col = mix(col, water, fillw(-sea, 0.08));
  return vec4(inked(col, rim), fillw(rim, 0.22));
}`,
});

export const duskMist = defineShape({
  name: 'dusk-dial-mist',
  about: 'Tapered veils cross the sun at different speeds above two banks of distant hills.',
  params: { drift: 0, depth: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float veil = 1.0;
  for (int i = 0; i < 4; i++) {
    float n = float(i);
    float side = 1.0 - 2.0 * mod(n, 2.0);
    float t = x * side - 0.32 + p_drift * (0.5 + 0.13 * n);
    float h = -0.06 + 0.132 * n + 0.018 * sin(t * 6.5 + n + p_phase);
    float w = (0.033 + 0.013 * sin(t * 9.0 + n)) * p_depth;
    veil = min(veil, abs(y - h) - w * (1.0 - smoothstep(0.15, 0.68, abs(t))) + max(abs(t) - 0.68, 0.0));
  }
  float hills = -0.22 + abs(x) * 0.35 + 0.044 * sin(10.0 * x + p_phase) + 0.018 * sin(27.0 * x);
  float ridge = max(y - hills, -0.15 - y);
  float haze = fillw(veil, 0.09) + EDGE * 0.42 * halo(max(veil, 0.0), 0.053);
  float land = fillw(ridge, 0.09);
  vec3 col = mix(mix(c0, c2, 0.32), c1 * 0.34, land);
  return vec4(col, min(fillw(length(uv) - 0.81, 0.1), max(land, min(1.0, haze))));
}`,
});

export const duskScale = defineShape({
  name: 'dusk-dial-scale',
  about: 'An enamel bezel with a graduated arc and longer marks at each quarter.',
  params: { divisions: 6, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.x, uv.y + 0.00001);
  float stepSize = 2.28 / (2.0 * p_divisions);
  float index = floor(a / stepSize + 0.5);
  float major = 1.0 - step(0.5, mod(abs(index), p_divisions));
  float along = abs(a - index * stepSize) * r;
  float mark = max(along - (0.017 + 0.02 * major) * p_weight, abs(r - 0.86 + 0.033 * major) - 0.05 - 0.033 * major);
  mark = max(mark, abs(a) - 2.32);
  float rail = abs(r - 0.928) - 0.026 * p_weight;
  float base = abs(r - 0.867) - 0.092;
  float edge = min(rail, mark);
  vec3 metal = mix(c0, c2, 0.32 + 0.29 * cos(2.0 * a + 1.2));
  vec3 col = mix(c1 * 0.27, metal, fillw(edge, 0.048));
  return vec4(inked(col, base * 3.5), fillw(base, 0.08));
}`,
});

export const duskPointer = defineShape({
  name: 'dusk-dial-pointer',
  about: 'A tapered two-facet hand with a counterweight and a round pivot.',
  params: { reach: 0.74 },
  glsl: `vec4 shape(vec2 uv) {
  uv.y *= 0.2;
  float shaft = max(abs(uv.y) - 0.057 * (1.0 - uv.x / p_reach), max(uv.x - p_reach, -0.19 - uv.x));
  float hub = length(uv) - 0.105;
  float d = min(shaft, hub);
  vec3 hand = mix(c0, c2, step(0.0, uv.y));
  vec3 col = mix(hand, c1 * 0.32, fillw(hub, 0.07));
  col = mix(col, c2, fillw(hub + 0.05, 0.055));
  return vec4(mix(c1 * 0.18, col, fillw(d, 0.04)), fillw(d - 0.022, 0.055));
}`,
});
