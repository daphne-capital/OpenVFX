import { defineShape } from '../core/define.ts';

export const wetPebble = defineShape({
  name: 'wet-pebble',
  about: 'A water-worn slate chip with a broken pale vein and a moving wet glint.',
  params: { spin: 0, sink: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv;
  p.y += p.x * (0.10 + 0.07 * sin(p_spin));
  float hull = max(length(p * vec2(0.94, 1.15)) - 0.82,
                   max(abs(p.y + 0.07) - 0.63, abs(p.x + 0.34 * p.y) - 0.80));
  float d = max(hull, p_sink - uv.y - 0.84);
  float seam = p.x + 0.35 * p.y + 0.16 * sin(4.0 * p.y + p_spin) + 0.2;
  float bevel = smoothstep(0.04, 0.14, p.y - 0.23 * abs(p.x));
  vec3 slate = mix(c0 * 0.44, c0, 0.26 + 0.74 * bevel);
  slate = mix(slate, c1, 0.53 * fillw(abs(seam) - 0.047, 0.08));
  vec2 glint = p - vec2(-0.18 + 0.24 * cos(p_spin), 0.43);
  slate = mix(slate, c2, fillw(length(glint * vec2(0.46, 1.0)) - 0.13, 0.14));
  return vec4(inked(slate, d), fillw(d, 0.28));
}`,
});

export const skipWake = defineShape({
  name: 'skip-wake',
  about: 'A spreading water ridge separating into curved strips of reflected light.',
  params: { width: 0.09, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.0001);
  float wave = sin(5.0 * a + p_phase + U * 2.0);
  float crest = 0.63 + 0.012 * wave + 0.007 * sin(a * 9.0 - p_phase);
  float edge = r - crest;
  float stripe = 0.58 + 0.24 * wave + 0.18 * sin(a * 3.0 + p_phase);
  float band = max(min(PIXEL * 1.15, 0.4), p_width * (0.83 + 0.46 * stripe));
  float d = max(abs(edge) - band * 0.5, (smoothstep(0.42, 1.0, U) - stripe) * 0.42);
  vec3 water = mix(c0, c1, smoothstep(-0.4, 0.18, edge / max(band, 0.001)));
  water = mix(water, c2, smoothstep(0.72, 0.9, stripe));
  float coverage = max(fillw(d, 0.1), EDGE * 0.48 * halo(max(d, 0.0), 0.11));
  return vec4(inked(water, d * 3.0), coverage * (1.0 - smoothstep(0.87, 0.97, r)));
}`,
});
